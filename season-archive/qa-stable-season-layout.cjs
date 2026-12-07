const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
let pages;for(let i=0;i<40;i++){try{pages=await fetch('http://127.0.0.1:9240/json').then(r=>r.json());break}catch{await new Promise(r=>setTimeout(r,250))}}
const page=pages.find(p=>p.url.includes('UHC.html')),ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}));let id=0;const pending=new Map();ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
const send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id,timer=setTimeout(()=>reject(Error(method+' timeout')),20000);pending.set(n,m=>{clearTimeout(timer);m.error?reject(Error(method+": "+m.error.message)):resolve(m.result)});ws.send(JSON.stringify({id:n,method,params}))});
const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression:'(()=>eval('+JSON.stringify(expression)+'))()',returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};











await send('Page.enable');await send('Page.navigate',{url:'file:///E:/Games/Minecraft/UHC/Website/UHC.html#season-38'});await new Promise(r=>setTimeout(r,500));await send('Page.reload',{ignoreCache:true});await new Promise(r=>setTimeout(r,600));
for(const width of [1440,1256,390]){
 await send('Emulation.setDeviceMetricsOverride',{width,height:1050,deviceScaleFactor:1,mobile:width<500});
 const results=await evaluate(`(()=>{
 const baseline=e=>{const span=document.createElement('span');span.style.cssText='display:inline-block;width:0;height:0;vertical-align:baseline';e.append(span);const y=span.getBoundingClientRect().top;span.remove();return y};
 return [37,38,39].map(id=>{
 const c=document.getElementById('season-'+id),head=c.querySelector('.season-top'),num=c.querySelector('.season-number strong'),faces=c.querySelector('.season-header-roster>.faces'),panel=c.querySelector('.season-replay-controls'),wrap=c.querySelector('.table-wrap');
 const before={height:head.getBoundingClientRect().height,number:num.getBoundingClientRect().top-head.getBoundingClientRect().top};
 c.querySelector('.season-animation-launch').click();
 const slider=c.querySelector('[data-replay-seek]');slider.value=slider.max;slider.dispatchEvent(new Event('input',{bubbles:true}));
 const during={height:head.getBoundingClientRect().height,number:num.getBoundingClientRect().top-head.getBoundingClientRect().top};
 const result={id,before,during,baselineDelta:Math.abs(baseline(c.querySelector('.season-date-line h3'))-baseline(c.querySelector('.time-box strong'))),overflowY:getComputedStyle(wrap).overflowY,tableHeight:wrap.clientHeight,scrollHeight:wrap.scrollHeight,lastRowClipped:c.querySelector('tbody tr:last-child').getBoundingClientRect().bottom>wrap.getBoundingClientRect().bottom+1,headsHidden:!faces.checkVisibility({visibilityProperty:true}),controlsVisible:panel.checkVisibility({visibilityProperty:true})};
 c.querySelector('.season-animation-launch').click();result.restored=faces.checkVisibility({visibilityProperty:true})&&!panel.checkVisibility({visibilityProperty:true});return result;
 });})()`);
 for(const r of results){assert(Math.abs(r.before.height-r.during.height)<.1);assert(Math.abs(r.before.number-r.during.number)<.1);if(width>800)assert(r.baselineDelta<.6);assert.equal(r.overflowY,'hidden');assert(!r.lastRowClipped);assert(r.headsHidden&&r.controlsVisible&&r.restored)}
 console.log(JSON.stringify({width,results}));
}
ws.close();
})().catch(e=>{console.error(e);process.exitCode=1});
