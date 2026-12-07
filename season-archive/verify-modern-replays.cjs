const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const window={addEventListener(){}};
for(const file of ['data.js','season-replay-data.js'])vm.runInNewContext(fs.readFileSync('dist/'+file,'utf8'),{window});
const seasons=window.UHC_DATA,replays=window.UHC_REPLAYS;
vm.runInNewContext(fs.readFileSync('dist/season-replay.js','utf8'),{
 window,seasons,document:{getElementById(){return null},addEventListener(){}},
 matchMedia:()=>({matches:false}),MutationObserver:class{observe(){}},
 escape:s=>s,seasonWinningSurvivor:()=>false
});
const {snapshot,bossbar}=window.UHC_REPLAY_API;
assert.equal(replays[37].events.length,488);assert.equal(snapshot(37,2).get('Pecus').health,20);
assert.equal([...snapshot(37,replays[37].end).values()].filter(p=>p.dead).length,16);
const timing=JSON.parse(fs.readFileSync('references/real-time-s38-s39.json','utf8'));
let expiryObserved=0;
for(const id of [38,39]){
 const data=replays[id],s=seasons.find(s=>s.id===id),record=timing.seasons[id];
 assert.equal(data.clock,'wall');assert.equal(data.healing,'logged');assert.equal(data.startUtc.replace('.000000',''),record.startUtc);
 assert(Math.abs(data.end-(Date.parse(record.endUtc)-Date.parse(record.startUtc))/1000)<.002);
 assert.equal(Math.round(data.end),s.seconds);
 assert.equal(data.events.filter(e=>e.kind==='heal').length,id===38?48:289);
 assert.equal(data.events.filter(e=>e.kind==='absorption').length,id===38?12:77);
 assert(data.events.every((e,i)=>e.t>=0&&e.t<=data.end&&(!i||e.t>=data.events[i-1].t)));
 for(const [name,event] of Object.entries(record.deaths)){
  const state=snapshot(id,data.end).get(name);assert(state.dead);assert.equal(Math.round(state.time),event.seconds);
 }
 for(const e of data.events.filter(e=>e.kind==='heal'))assert.equal(snapshot(id,e.t).get(e.name).health,e.after);
 for(const e of data.events.filter(e=>e.kind==='absorption-expire')){
  const before=snapshot(id,e.t-.00001).get(e.name),after=snapshot(id,e.t).get(e.name);
  if(before.abs>0&&before.absToken===e.token&&!before.dead){assert.equal(after.abs,0);assert.equal(after.health,before.health);expiryObserved++;}
 }
 for(const state of snapshot(id,data.end).values()){assert(state.health>=0);assert(state.abs>=0);}
 assert([...snapshot(id,0).values()].every(p=>p.health===20||p.health===400));
 assert.equal([...snapshot(id,data.end).values()].filter(p=>!p.dead).length,id===38?22:3);
}
assert(expiryObserved>0);
assert.equal(snapshot(38,0).get('ender-dragon').health,400);
const hit=replays[38].events.find(e=>e.name==='ender-dragon');assert.equal(snapshot(38,hit.t).get('ender-dragon').health,hit.after);
const dragon=snapshot(38,replays[38].end).get('ender-dragon');assert(dragon.dead);assert.equal(dragon.health,0);
assert(bossbar(replays[38].bosses[0],snapshot(38,0).get('ender-dragon')).includes('200 / 200 hearts'));
assert(bossbar(replays[38].bosses[0],dragon).includes('was slain by Nickitar'));
const ada=snapshot(39,replays[39].end).get('AdaTheLynn');assert(ada.dead&&!ada.unknownTime);assert.equal(ada.time,2779);assert(!snapshot(39,2778.999).get('AdaTheLynn').dead);assert(snapshot(39,2779).get('AdaTheLynn').dead);
// A refreshed apple survives the prior apple's expiry, then expires on its own.
seasons.push({id:100,players:[{name:'A'}]});replays[100]={end:200,healing:'logged',events:[
 {t:0,kind:'absorption',name:'A',amount:4,token:'a'},
 {t:60,kind:'absorption',name:'A',amount:4,token:'b'},
 {t:120,kind:'absorption-expire',name:'A',token:'a'},
 {t:180,kind:'absorption-expire',name:'A',token:'b'}]};
assert.equal(snapshot(100,121).get('A').abs,4);assert.equal(snapshot(100,180).get('A').abs,0);
console.log('Passed S37 regression, modern wall clocks, 337 heals, absorption expiry/refresh, official cutoffs, confirmed disconnect and 200-heart Dragon.');
