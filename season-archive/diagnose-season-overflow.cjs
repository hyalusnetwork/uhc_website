const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
let pages;for(let i=0;i<40;i++){try{pages=await fetch('http://127.0.0.1:9240/json').then(r=>r.json());break}catch{await new Promise(r=>setTimeout(r,250))}}
const page=pages.find(p=>p.url.includes('UHC.html')),ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}));let id=0;const pending=new Map();ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
const send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id,timer=setTimeout(()=>reject(Error(method+' timeout')),20000);pending.set(n,m=>{clearTimeout(timer);m.error?reject(Error(method+": "+m.error.message)):resolve(m.result)});ws.send(JSON.stringify({id:n,method,params}))});
const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression:'(()=>eval('+JSON.stringify(expression)+'))()',returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};











await send('Page.enable');await send('Emulation.setDeviceMetricsOverride',{width:1256,height:1050,deviceScaleFactor:1,mobile:false});await send('Page.navigate',{url:'file:///E:/Games/Minecraft/UHC/Website/UHC.html#season-38'});await new Promise(r=>setTimeout(r,500));await send('Page.reload',{ignoreCache:true});await new Promise(r=>setTimeout(r,600));
console.log(JSON.stringify(await evaluate(`(async()=>{
 const c=document.getElementById('season-38');c.querySelector('.season-animation-launch').click();const st=UHC_REPLAY_API.states.get(38),data=UHC_REPLAYS[38],wrap=c.querySelector('.table-wrap');
 const measure=()=>({h:wrap.clientHeight,scroll:wrap.scrollHeight,w:wrap.clientWidth,sw:wrap.scrollWidth,animations:c.getAnimations({subtree:true}).length});
 const out=[{state:'start',...measure()}];
 for(const fatal of data.events.filter(e=>e.fatal)){
  st.time=Math.max(0,fatal.t-.01);st.speed=300;st.playing=false;
  c.querySelector('[data-replay-action="toggle"]').click();
  await new Promise(r=>setTimeout(r,120));out.push({state:fatal.name,...measure()});
  c.querySelector('[data-replay-action="toggle"]').click();
 }
 await new Promise(r=>setTimeout(r,350));out.push({state:'settled',...measure()});return out;
})()`),null,2));ws.close();
})().catch(e=>{console.error(e);process.exitCode=1});
