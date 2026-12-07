const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
let pages;for(let i=0;i<40;i++){try{pages=await fetch('http://127.0.0.1:9240/json').then(r=>r.json());break}catch{await new Promise(r=>setTimeout(r,250))}}
const page=pages.find(p=>p.url.includes('UHC.html')),ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}));let id=0;const pending=new Map();ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}});
const send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id,timer=setTimeout(()=>reject(Error(method+' timeout')),20000);pending.set(n,m=>{clearTimeout(timer);m.error?reject(Error(method+": "+m.error.message)):resolve(m.result)});ws.send(JSON.stringify({id:n,method,params}))});
const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression:'(()=>eval('+JSON.stringify(expression)+'))()',returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};









await send('Page.enable');await send('Page.navigate',{url:'file:///E:/Games/Minecraft/UHC/Website/UHC.html#seasons'});await new Promise(r=>setTimeout(r,500));await send('Page.reload',{ignoreCache:true});await new Promise(r=>setTimeout(r,800));
for(const width of [1440,390]){
 await send('Emulation.setDeviceMetricsOverride',{width,height:1050,deviceScaleFactor:1,mobile:width<500});
 await evaluate("document.documentElement.style.scrollBehavior='auto';document.getElementById('season-1').scrollIntoView({block:'center'})");await new Promise(r=>setTimeout(r,200));
 const result=await evaluate(`(()=>{const card=document.getElementById('season-1');return {width:innerWidth,scroll:document.documentElement.scrollWidth,buttons:card.querySelectorAll('.season-top [data-season-menu]').length,footer:!!card.querySelector('.season-bottom'),metadata:!!card.querySelector('.metadata'),rowHeight:card.querySelector('tbody tr').getBoundingClientRect().height,numberSize:getComputedStyle(card.querySelector('.season-number strong')).fontSize,faceSize:getComputedStyle(card.querySelector('tbody .face')).width}})()`);
 assert.equal(result.buttons,2);assert(!result.footer&&!result.metadata);assert(result.scroll<=result.width);console.log(result);
 await evaluate("document.querySelector('#season-1 [data-season-menu=info]').click()");
 const info=await evaluate("({title:document.querySelector('#season-menu-title').textContent,body:document.querySelector('#season-menu-dialog').textContent,open:document.querySelector('#season-menu-dialog').open})");
 assert(info.open);assert.equal(info.title,'Key Game Info');for(const text of ['Participants','Teams of 2','Normal','v1.8','Crown after this season','Caenum_'])assert(info.body.includes(text));
 await evaluate("document.querySelector('.season-menu-close').click();document.querySelector('#season-1 [data-season-menu=videos]').click()");
 assert(await evaluate("document.querySelector('#season-menu-dialog').open&&document.querySelector('#season-menu-title').textContent==='Watch the season'"));
 await evaluate("document.querySelector('.season-menu-close').click()");
 const shot=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync('compact-header-'+width+'.png',Buffer.from(shot.data,'base64'));
}
await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1050,deviceScaleFactor:1,mobile:false});
const replay=await evaluate(`(()=>{const card=document.getElementById('season-37');card.scrollIntoView();const before=card.querySelector('tbody tr').getBoundingClientRect().height;card.querySelector('.season-animation-launch').click();card.querySelector('[data-replay-action="toggle"]').click();const active=card.querySelector('tbody tr').getBoundingClientRect().height;const open=card.classList.contains('season-replaying');card.querySelector('.season-animation-launch').click();return {before,active,open,closed:!card.classList.contains('season-replaying')}})()`);
assert(replay.open&&replay.closed);assert(Math.abs(replay.before-replay.active)<1);console.log({replay});

const header=await evaluate(`(()=>{const card=document.getElementById('season-37');const y=e=>Math.round(e.getBoundingClientRect().top);return {line:card.querySelector('.season-date-line').textContent,animationInActions:!!card.querySelector('.season-header-actions>.season-animation-launch'),buttonTops:[...card.querySelectorAll('.season-header-actions>button')].map(y),clockInline:card.querySelector('.season-date-line .time-box')!==null}})()`);
assert(header.animationInActions&&header.clockInline);assert(header.buttonTops.every(y=>y===header.buttonTops[0]));console.log(header);
const jump=await evaluate(`(()=>{document.querySelector('#season-index a[data-season="32"]').click();const now=scrollY;return {hash:location.hash,scroll:now,target:document.getElementById('season-32').getBoundingClientRect().top}})()`);
assert.equal(jump.hash,'#season-32');assert(jump.target>=0&&jump.target<200);console.log({jump});
ws.close();
})().catch(e=>{console.error(e);process.exitCode=1});

