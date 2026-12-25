const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');const w={};for(const file of ['data','profiles','stats-data','trivia-data'])vm.runInNewContext(fs.readFileSync(`dist/${file}.js`,'utf8'),{window:w});
const data=w.UHC_TRIVIA,records=data.records,facts=data.facts,record=id=>records.find(r=>r.id===id),fact=id=>facts.find(f=>f.id===id);
assert.equal(data.counts.seasons,w.UHC_DATA.length);
assert.equal(data.counts.deaths,w.UHC_DATA.flatMap(s=>s.players).filter(p=>require('./death-types.cjs').isRecordedDeath(p.type)&&p.seconds!=null).length);
const profiles=w.UHC_PROFILES.profiles;
for(const entry of [...records,...facts]){
 const items=entry.holders||entry.instances;
 const starts=Array.from(items,i=>i.season??i.seasons?.[0]??Infinity);
 assert.deepEqual(starts,[...starts].sort((a,b)=>a-b),entry.id+' should be chronological');
 for(let i=1;i<items.length;i++){
  if(starts[i]!==starts[i-1])continue;
  const previous=items[i-1].name??'',current=items[i].name??'';
  assert(previous.localeCompare(current,'en',{sensitivity:'base'})<=0,entry.id+' should be alphabetical within each season');
 }
}
assert.equal(record('kills').value,Math.max(...profiles.map(p=>p.kills)));assert.equal(record('kills').holders[0].name,'Happy_Guy555');
assert.equal(record('longest').value,Math.max(...w.UHC_DATA.map(s=>s.seconds)));assert.equal(record('shortest').value,Math.min(...w.UHC_DATA.map(s=>s.seconds)));
for(const [id,value,season] of [
 ['most-players',25,30],['fewest-players',6,1],['most-debuts',13,26],
 ['most-survivors',22,38],['deadliest-minute',6,33]
]){
 const r=record(id);
 assert.equal(r.category,'seasons');
 assert.equal(r.value,value);
 assert.deepEqual(Array.from(r.holders,h=>h.season),[season]);
}
const minute=record('deadliest-minute');
const events=minute.holders[0].deaths;
assert.equal(events.length,minute.value);
assert.deepEqual(Array.from(events,e=>[e.seconds,e.name]),[
 [7818,'coleam'],[7849,'iRubarb'],[7859,'ButterDuckys'],
 [7867,'Mastronarde'],[7871,'THE_CORN_GOD'],[7877,'Misrok']
]);
for(const [id,span,count,seasons] of [
 ['deadliest-minute',60,6,[33]],['deadliest-5-minutes',300,9,[30,39]],['deadliest-10-minutes',600,10,[32]]
]){
 const result=record(id);
 assert.equal(result.value,count);
 assert.deepEqual(Array.from(result.holders,h=>h.season),seasons);
 for(const {season,deaths} of result.holders){
  const roster=w.UHC_DATA.find(s=>s.id===season).players;
  assert.equal(deaths.length,count);
  assert(deaths.at(-1).seconds-deaths[0].seconds<span);
  for(const [index,d] of deaths.entries()){
   if(index)assert(d.seconds>=deaths[index-1].seconds);
   const player=roster.find(p=>(w.UHC_PROFILES.identities[p.name.toLowerCase()]||p.name)===d.name);
   assert.equal(d.seconds,player.seconds);
   assert.equal(d.message,player.death);
  }
 }
}
for(const [id,value,pairs] of [
 ['longest-gap',1259,[[35,36]]],['shortest-gap',0,[[24,25],[38,39]]],
 ['attendance-growth',14,[[25,26]]],['most-returning',21,[[38,39]]]
]){
 const r=record(id);
 assert.equal(r.category,'seasons');
 assert.equal(r.value,value);
 assert.deepEqual(Array.from(r.holders,h=>Array.from(h.seasons)),pairs);
}
assert.match(record('shortest-gap').holders[1].details,/33 minutes/);
assert.equal(record('most-in-year').value,11);
assert.equal(record('most-in-year').holders[0].year,'2015');
assert.deepEqual(Array.from(fact('no-debuts').instances,i=>i.season),[10,15,24,25,28,31,39]);
assert.deepEqual(Array.from(fact('zero-pvp').instances,i=>i.season),[38]);
assert.equal(record('season-kills').value,8);assert(record('season-kills').holders.some(h=>h.name==='Crack_Attack'&&h.season===35));
assert.equal(record('season-ranged').value,6);assert.equal(record('iron-field').value,24);
assert(fact('grand').instances.some(h=>h.name==='Enzo_'&&h.season===9));
const milestone=w.UHC_DATA.flatMap(s=>s.players.filter(p=>require('./death-types.cjs').isRecordedDeath(p.type)&&p.seconds!=null).sort((a,b)=>a.seconds-b.seconds))[149]; assert.equal(fact('death-milestones').instances.find(h=>h.number===150).name,w.UHC_PROFILES.identities[milestone.name.toLowerCase()]||milestone.name);
assert.equal(fact('first-pvp').instances[0].name,'Caenum_');assert.equal(fact('first-shot').instances[0].name,'Enzo_');
assert(fact('zero-pve').instances.some(h=>h.season===35));
const docFacts=facts.filter(f=>f.source.type==='document');assert.equal(docFacts.length,10);assert(docFacts.every(f=>f.source.locator.includes('UHC Trivia')));
const holders=id=>Array.from(record(id).holders,h=>h.name).sort();
assert.deepEqual(holders('kill-seasons'),['ButterDuckys','Happy_Guy555']);
assert.deepEqual(holders('before-pve'),['Enzo_','Happy_Guy555']);
assert.deepEqual(holders('match-wipes'),['Karova','coleam']);
assert.equal(record('match-trophies').value,7);
assert.equal(record('match-trophies').holders[0].name,'Karova');
assert.equal(record('attendance-streak').value,30);
assert.equal(record('longest-arrow').value,101);
assert.equal(fact('first-combat-pearl').instances[0].season,9);
assert.equal(fact('first-wolf').instances[0].name,'Pecus');
assert.equal(fact('first-spear').instances[0].season,37);
assert.equal(fact('roamer-kill').instances[0].victim,'wolf401ofCA');
assert.equal(fact('debut-ironman').instances.length,4);
assert.equal(fact('multi-kill-majority').instances[0].name,'Crack_Attack');
assert.equal(fact('debut-survival').instances[0].name,'THEEXV');
assert.equal(fact('first-and-last').instances.length,5);
assert.equal(fact('repeat-three-peats').instances.length,4);
const winsToBoss=fact('win-runner').instances;
assert.equal(winsToBoss.length,7);
assert(winsToBoss.some(i=>i.name==='Caenum_'&&i.seasons.join(',')==='10,12'));
for(const {name,seasons:[win,boss]} of winsToBoss){
 const player=profiles.find(p=>p.name===name);
 const index=player.history.findIndex(h=>h.season===win);
 const game=player.history[index];
 assert(game.win&&!game.death&&!game.type&&player.history[index+1].season===boss);
 assert(player.trophies.find(t=>t.key==='final-boss').events.some(e=>e.season===boss));
 assert(player.trivia.includes(`Won Season ${win} and finished alive, then was the Final Boss in ${player.pronouns.possessive} next game, Season ${boss}.`));
}
const bossWins=fact('runner-win').instances;
assert.equal(bossWins.length,10);
assert(!bossWins.some(i=>i.name==='Axel__'&&i.seasons[0]===10));
assert(bossWins.some(i=>i.name==='Karova'&&i.seasons.join(',')==='11,13'));
for(const {name,seasons:[boss,win]} of bossWins){
 const player=profiles.find(p=>p.name===name);
 const index=player.history.findIndex(h=>h.season===boss);
 const next=player.history[index+1];
 assert(player.history[index].runnerUp&&next.season===win&&next.win&&!next.death&&!next.type);
 assert(player.trivia.includes(`Was the Final Boss in Season ${boss}, then won ${player.pronouns.possessive} next game and finished alive in Season ${win}.`));
}
assert.deepEqual(JSON.parse(JSON.stringify(fact('last-first').instances)),[
 {name:'Axel__',seasons:[4,5]},{name:'k0ntraband',seasons:[17,18]},
 {name:'ButterDuckys',seasons:[31,32]},{name:'Karova',seasons:[33,34]}
]);
for(const player of profiles){
 const expected=fact('last-first').instances.filter(i=>i.name===player.name);
 const notes=player.trivia.filter(t=>t.startsWith('Died first in Season '));
 assert.equal(notes.length,expected.length,player.name);
 for(const {seasons:[first,win]} of expected){
  assert(notes.includes(`Died first in Season ${first}, then won ${player.pronouns.possessive} next game and finished alive in Season ${win}.`));
 }
}
assert.deepEqual(JSON.parse(JSON.stringify(fact('win-first').instances)),[
 {name:'Caenum_',seasons:[1,2]},{name:'Karova',seasons:[31,33]}
]);
for(const {name,seasons:[win,next]} of fact('win-first').instances){
 const player=profiles.find(p=>p.name===name);
 assert(player.trivia.some(note=>note.includes(`Won Season ${win} and finished alive, then died first in his next game, Season ${next}`)));
}
assert(docFacts.find(f=>f.title==='Three kills without damage').text.startsWith('Enzo_ killed 3'));const location=facts.find(f=>f.title==='Last deaths outside the Overworld');assert.equal(location.source.type,'user');assert.deepEqual(JSON.parse(JSON.stringify(location.instances)),[{name:'Happy_Guy555',season:33,details:'was slain by Enderman'},{name:'Enzo_',season:36,details:'was slain by Karova'}]);assert(record('overpowered-record').value>0);assert(facts.some(f=>f.title==='Overpowered'));assert(!facts.some(f=>f.text.includes('always taken place in the Overworld')));
assert(!JSON.stringify(data).toLowerCase().includes('arecue'));assert(data.referenceRows.length>20);assert(data.legacyRecords.length>20);
assert.equal(new Set([...records,...facts].map(r=>r.id)).size,records.length+facts.length);
console.log(`Passed: ${records.length} records, ${facts.length} trivia entries, player bio highlights, tied records, ${docFacts.length} sourced stories and both historical record books.`);
