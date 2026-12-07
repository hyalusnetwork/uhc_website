const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const window={};for(const file of ['data.js','profiles.js','stats-data.js'])vm.runInNewContext(fs.readFileSync('dist/'+file,'utf8'),{window});
assert.equal(window.UHC_STATS.tables.find(t=>t.id==='ironman').rows.find(row=>row[0]===38)[2],20);
const profiles=window.UHC_PROFILES,identity=name=>profiles.identities[String(name).toLowerCase()]||name;
for(const [seasonId,total] of [[38,300],[39,393]]){
 const report=JSON.parse(fs.readFileSync('season-'+seasonId+'-report.json','utf8'));
 const season=window.UHC_DATA.find(s=>s.id===seasonId);
 const values=Object.entries(report.players).map(([name,p])=>({name,total:p.metrics[0]+p.metrics[1]+Object.values(p.otherOres).reduce((n,v)=>n+v,0)}));
 assert.equal(Math.max(...values.map(v=>v.total)),total);
 assert.deepEqual(values.filter(v=>v.total===total).map(v=>v.name),['coleam']);
 for(const p of season.players){
  assert(p.metrics.slice(0,2).every(n=>Number.isInteger(n)&&n>=0));
  assert.deepEqual(Array.from(p.metrics.slice(0,2)),report.players[p.name].metrics.slice(0,2));
 }
 const trophy=profiles.profiles.find(p=>p.name==='coleam').trophies.find(t=>t.key==='major-miner');
 assert(trophy.events.some(e=>e.season===seasonId&&e.detail.includes(String(total))));
}
const victims=new Map();
for(const season of window.UHC_DATA)for(const victim of season.players){
 if(victim.type!=='PVP')continue;
 const killer=identity(victim.result),target=identity(victim.name);
 if(killer===target||!season.players.some(p=>identity(p.name)===killer))continue;
 if(!victims.has(killer))victims.set(killer,new Map());
 const counts=victims.get(killer);counts.set(target,(counts.get(target)||0)+1);
}
for(const person of profiles.profiles){
 const counts=victims.get(person.name)||new Map(),max=Math.max(0,...counts.values());
 const expected=[...counts].filter(([,count])=>count===max).map(([name,count])=>({name,count})).sort((a,b)=>a.name.localeCompare(b.name));
 const actual=Array.from(person.topVictims,v=>({name:v.name,count:v.count})).sort((a,b)=>a.name.localeCompare(b.name));
 assert.deepEqual(actual,expected,'Most Frequent PVP Victim: '+person.name);
}
console.log('Passed complete S38/S39 ore counts, Major Miner leaders, and independently reconciled Most Frequent PVP Victim totals and ties for every profile.');
for(const person of profiles.profiles){
 for(const event of person.trophies.find(t=>t.key==='major-miner')?.events||[])assert(!event.detail.includes('recorded'));
 for(const game of person.history){
  const targets=new Set((game.damage?.breakdown?.dealt||[]).filter(e=>e.red+e.yellow>0&&identity(e.name)!==person.name).filter(e=>{
   const season=window.UHC_DATA.find(s=>s.id===game.season),target=season.players.find(p=>identity(p.name)===identity(e.name));
   if(!target)return false;
   return season.teamSize===1||(game.color&&game.color!=='Solo'?game.color!==target.color:game.team==='Not recorded'||game.team!==(target.team||target.color||'Not recorded'));
  }).map(e=>identity(e.name)));
  const note=person.trivia.find(t=>t.startsWith('Season '+game.season+': Dealt PVP damage to '));
  assert.equal(Boolean(note),targets.size>=5,'Distinct enemy damage threshold: '+person.name+' S'+game.season);
  if(note)assert(note.includes('to '+targets.size+' different players.'));
 }
}
const shots=JSON.parse(fs.readFileSync('references/long-shots.json','utf8')).filter(s=>s.projectile!=='Trident');
const longest=Math.max(...shots.map(s=>s.distance));
for(const person of profiles.profiles){
 const notes=person.trivia.filter(t=>t.startsWith('Holds the record for longest hit with an arrow:'));
 const leader=shots.some(s=>identity(s.player)===person.name&&s.distance===longest);
 assert.equal(notes.length,leader?1:0,'Longest arrow record: '+person.name);
 if(leader)assert(notes[0].includes(Math.round(longest)+' blocks'));
}
console.log('Passed mining descriptions, distinct enemy damage trivia, and the all-time arrow record.');
