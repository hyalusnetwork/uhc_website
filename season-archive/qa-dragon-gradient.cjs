const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
let pages;for(let i=0;i<40;i++){try{pages=await fetch('http://127.0.0.1:9240/json').then(r=>r.json());break}catch{await new Promise(r=>setTimeout(r,250))}}
const page=pages.find(p=>p.url.includes('UHC.html')),ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}));let id=0;const pending=new Map();ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
const send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id,timer=setTimeout(()=>reject(Error(method+' timeout')),20000);pending.set(n,m=>{clearTimeout(timer);m.error?reject(Error(method+": "+m.error.message)):resolve(m.result)});ws.send(JSON.stringify({id:n,method,params}))});
const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression:'(()=>eval('+JSON.stringify(expression)+'))()',returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};











await send('Page.enable');await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1050,deviceScaleFactor:1,mobile:false});await send('Page.navigate',{url:'file:///E:/Games/Minecraft/UHC/Website/UHC.html#season-38'});await new Promise(r=>setTimeout(r,500));await send('Page.reload',{ignoreCache:true});await new Promise(r=>setTimeout(r,600));
const result=await evaluate(`(()=>{const c=document.getElementById('season-38'),row=c.querySelector('.season-boss-row');const read=()=>({row:getComputedStyle(row).animationName,rail:getComputedStyle(row.cells[0]).animationName,railWidth:getComputedStyle(row.cells[0]).backgroundSize,background:getComputedStyle(row).backgroundImage,height:row.getBoundingClientRect().height});const normal=read();c.querySelector('.season-animation-launch').click();c.querySelector('[data-replay-action="toggle"]').click();const replay=read();c.querySelector('.season-animation-launch').click();const purple=document.querySelector('tr[style*="--team:#b294ef"]:not(.season-boss-row)');return {normal,replay,purpleAnimation:getComputedStyle(purple).animationName}})()`);
assert.equal(result.normal.row,'dragon-row-drift');assert.equal(result.normal.rail,'dragon-rail-drift');assert.equal(result.replay.row,'dragon-row-drift');assert.equal(result.replay.rail,'dragon-rail-drift');assert.equal(result.purpleAnimation,'none');console.log(result);
await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});assert.equal(await evaluate("getComputedStyle(document.querySelector('#season-38 .season-boss-row')).animationName"),'none');console.log('Reduced-motion preference respected.');
ws.close();
})().catch(e=>{console.error(e);process.exitCode=1});
