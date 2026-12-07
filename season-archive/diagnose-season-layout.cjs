const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
let pages;for(let i=0;i<40;i++){try{pages=await fetch('http://127.0.0.1:9240/json').then(r=>r.json());break}catch{await new Promise(r=>setTimeout(r,250))}}
const page=pages.find(p=>p.url.includes('UHC.html')),ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}));let id=0;const pending=new Map();ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
const send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id,timer=setTimeout(()=>reject(Error(method+' timeout')),20000);pending.set(n,m=>{clearTimeout(timer);m.error?reject(Error(method+": "+m.error.message)):resolve(m.result)});ws.send(JSON.stringify({id:n,method,params}))});
const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression:'(()=>eval('+JSON.stringify(expression)+'))()',returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};











await send('Page.enable');await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1050,deviceScaleFactor:1,mobile:false});await send('Page.navigate',{url:'file:///E:/Games/Minecraft/UHC/Website/UHC.html#season-38'});await new Promise(r=>setTimeout(r,500));await send('Page.reload',{ignoreCache:true});await new Promise(r=>setTimeout(r,600));
console.log(JSON.stringify(await evaluate(`(()=>{
 const box=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {top:r.top,height:r.height,width:r.width,client:e.clientHeight,scroll:e.scrollHeight,overflow:s.overflow,font:s.font,alignSelf:s.alignSelf,position:s.position}};
 return [37,38,39].map(id=>{const c=document.getElementById('season-'+id),slot=c.querySelector('.season-header-roster'),number=c.querySelector('.season-number strong'),wrap=c.querySelector('.table-wrap');const before={header:box(c.querySelector('.season-top')),number:box(number),slot:box(slot),table:box(wrap)};c.querySelector('.season-animation-launch').click();const slider=c.querySelector('[data-replay-seek]');slider.value=slider.max;slider.dispatchEvent(new Event('input',{bubbles:true}));return {id,before,after:{header:box(c.querySelector('.season-top')),number:box(number),slot:box(slot),panel:box(c.querySelector('.season-replay-controls')),table:box(wrap),inner:box(wrap.querySelector('table')),caption:box(wrap.querySelector('caption')),date:box(c.querySelector('h3')),clock:box(c.querySelector('.time-box')),digits:box(c.querySelector('.time-box strong')),label:box(c.querySelector('.time-box small'))}}});
})()`),null,2));
ws.close();
})().catch(e=>{console.error(e);process.exitCode=1});

