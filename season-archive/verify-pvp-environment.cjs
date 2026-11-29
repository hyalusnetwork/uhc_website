const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const window={};
for(const name of ['profiles','stats-data','player-rankings-data'])vm.runInNewContext(fs.readFileSync('dist/'+name+'.js','utf8'),{window});
const read=path=>JSON.parse(fs.readFileSync(path,'utf8'));
const {applyConfirmations,isPvpEnvironment:environmental,environmentLabel}=require('./damage-classification.cjs');
const originalHits=read('season-37-heart-damage.json');
const {heartHits:hits}=applyConfirmations(originalHits,read('season-37-pve-sources.json'),read('references/season-37-damage-events.json'),read('damage-classifications.json'),37);
const confirmed=hits.filter(h=>h.category==='pvp-environment');
assert.equal(confirmed.length,1);assert.equal(confirmed[0].target,'Nickitar');assert.equal(confirmed[0].recordingElapsedMs,11203072);assert.equal(confirmed[0].red,0.6799998);
const raw=JSON.parse(fs.readFileSync('season-37-damage.json','utf8'));
const nonPlayer=h=>!h.attacker||h.attacker===h.target;
const reportNames={Lukeyvonswaggel:'Lukeyvonswaggle',Pontoonman31:'pontoonman',Pecus__:'Pecus'};
const canonical=name=>{name=reportNames[name]||name;return window.UHC_PROFILES.identities[name.toLowerCase()]||name;};
const close=(a,b,label)=>assert(Math.abs(a-b)<1e-6,label+': '+a+' vs '+b);
const expected=new Map();
for(const h of hits.filter(h=>nonPlayer(h)&&environmental(h))){
 const source=environmentLabel(h.type),key=source+'|'+canonical(h.target);
 const entry=expected.get(key)||{red:0,yellow:0};entry.red+=h.red/2;entry.yellow+=h.yellow/2;expected.set(key,entry);
}
const stats=window.UHC_STATS.tables.find(t=>t.id==='pvp-environment');
assert.equal(stats.title,'PVP Environmental Damage');assert.equal(stats.menuTitle,'PVP Enviro. Damage');
for(const [source,red] of stats.rows){
 const people=stats.breakdown[source];close(red,people.reduce((n,r)=>n+r[1],0),source+' total');
 for(const [name,value] of people){const key=source+'|'+name;close(value,expected.get(key).red,key);close(stats.absorptionBreakdown[source][name],expected.get(key).yellow,key+' absorption');expected.delete(key);}
}
assert.equal(expected.size,0);
assert.deepEqual(Array.from(stats.breakdown.Falling,entry=>entry[0]),['Nickitar']);
close(stats.breakdown.Falling[0][1],0.3399999,'Only confirmed Nickitar fall moved');
for(const name of ['Nickitar','Karova']){
 const originalFall=originalHits.filter(h=>h.target===name&&h.type==='fall').reduce((n,h)=>n+h.red/2,0);
 const pveFalls=window.UHC_STATS.tables.find(t=>t.id==='mob-damage').breakdown.Falling;
 close(pveFalls.find(r=>r[0]===canonical(name))[1],originalFall-(name==='Nickitar'?0.3399999:0),name+' self-inflicted falls retained');
}
assert(!window.UHC_STATS.tables.find(t=>t.id==='mob-damage').rows.some(r=>['Fire','Fire Damage','Ender Pearl'].includes(r[0])));
for(const [name,[dealt,taken,nonPlayerLost]] of Object.entries(raw.players)){
 const id=canonical(name),person=window.UHC_PROFILES.profiles.find(p=>p.name===id);
 const own=hits.filter(h=>h.target===name&&nonPlayer(h));
 const pve=own.filter(h=>!environmental(h)).reduce((n,h)=>n+h.red/2,0);
 const combat=own.filter(environmental).reduce((n,h)=>n+h.red/2,0);
 close(pve+combat,nonPlayerLost/2,id+' original damage reconciliation');
 const rank=window.UHC_PLAYER_RANKINGS.seasonGrades.players.find(p=>p.name===id);
 assert(rank,id+' missing ranking');close(rank.results.pveDamage.total,pve,id+' ranking excludes combat environment');
 if(person){
  const d=person.history.find(h=>h.season===37).damage;
  close(d.red.pve,pve,id+' bio PvE');close(d.red.pvpEnvironment,combat,id+' bio PvP environment');
  close(d.red.dealt+d.yellow.dealt,dealt/2,id+' direct PvP dealt unchanged');
  close(d.red.taken+d.yellow.taken,taken/2,id+' direct PvP taken unchanged');
  assert(!d.breakdown.pve.some(e=>e.sources.some(type=>environmental({type}))));
 }
}
const els={},el=id=>els[id]??={innerHTML:'',value:'',classList:{add(){},remove(){}}};
const ctx=vm.createContext({window,$:el,escape:String,profileIdentity:canonical,profileByName:()=>null});
for(const name of ['faces','icons','stats'])vm.runInContext(fs.readFileSync('dist/'+name+'.js','utf8'),ctx);
assert(vm.runInContext("statsEntries('all-time').some(t=>t.id==='pvp-environment')",ctx));
assert(!vm.runInContext("statsEntries('season').some(t=>t.id==='pvp-environment')",ctx));
vm.runInContext("statsMode='all-time';statsTab='pvp-environment';statsTable()",ctx);
assert(el('stats-content').innerHTML.includes('PVP Environmental Damage'));
assert(el('stats-content').innerHTML.includes('Fire Damage'));assert(el('stats-content').innerHTML.includes('Ender Pearl'));
console.log('Passed: new All-Time view, every source/player total, absorption, profile separation, original damage reconciliation, and combat-environment exclusion from every Modern ranking.');
