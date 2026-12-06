const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const window={};
for(const file of ['data.js','profiles.js','stats-data.js','rankings-data.js','player-rankings-data.js'])vm.runInNewContext(fs.readFileSync('dist/'+file,'utf8'),{window});
const report=JSON.parse(fs.readFileSync('season-38-report.json','utf8'));
const season=window.UHC_DATA.find(s=>s.id===38),profiles=window.UHC_PROFILES;
assert.equal(season.players.length,24);
assert.equal(season.bossDeaths.length,1);
assert.equal(season.bossDeaths[0].name,'Ender Dragon');assert.equal(season.bossDeaths[0].killer,'Nickitar');assert.equal(season.bossDeaths[0].seconds,3553);
assert.equal(season.date,'2026-12-04');assert.equal(season.seconds,3553);
assert.equal(season.winnerColor,'Turquoise');assert.equal(season.victoryReason,'Ender Dragon defeated');
assert.equal(season.players.filter(p=>p.type).length,2);
assert.deepEqual(Array.from(season.players.filter(p=>p.type),p=>p.name).sort(),['Caenum_','LightningMaster9']);
assert(season.players.every(p=>!p.seconds||p.seconds<=season.seconds));
assert.equal(season.players.find(p=>p.name==='Pontoonman31').achievement,'First Damage');
const ironmen=['ButterDuckys','Enzo_','Happy_Guy555','toastiertooth88'];
assert.deepEqual(Array.from(season.players.filter(p=>p.achievement==='Ironman'),p=>p.name).sort(),ironmen.slice().sort());
for(const name of ironmen){
 const player=profiles.profiles.find(p=>p.name===(profiles.identities[name.toLowerCase()]||name));
 if(!player){assert(window.UHC_STATS.tables.find(t=>t.id==='ironmen').rows.some(row=>row[0]===name&&row[1]>0));continue;}
 assert(player.history.find(game=>game.season===38).iron);
 assert(player.trophies.some(t=>t.key==='ironman'&&t.events.some(event=>event.season===38)));
 assert(!player.trophies.some(t=>t.key==='perfect-ironman'&&t.events.some(event=>event.season===38)));
}
assert.equal(season.crown.name,'ButterDuckys');assert.equal(season.crown.acquired,false);
assert(season.players.filter(p=>p.color==='Purple').every(p=>p.team==='Brookings Gang'));
const winner=profiles.winnerSources.find(s=>s.season===38);
assert.deepEqual(Array.from(winner.teams),['color:Turquoise']);assert.match(winner.method,/Recorded result/);
const wins=window.UHC_STATS.tables.find(t=>t.id==='winners').rows.filter(r=>r[0]===38);
assert.equal(wins.length,1);assert.equal(wins[0][1],'Turquoise');
for(const person of profiles.profiles){
 if(person.name==='coleam')assert(person.trophies.some(t=>t.key==='major-miner'&&t.events.some(event=>event.season===38)));
 const game=person.history.find(g=>g.season===38);if(!game)continue;
 const source=season.players.find(p=>p.name===game.recordedName);
 assert.equal(game.win,source.color==='Turquoise');assert.equal(game.kills,0);assert.equal(game.teamKills,0);
 const detail=report.players[game.recordedName];
 for(const part of ['red','yellow'])for(const [field,value] of Object.entries(detail.damage[part])){
  assert(Math.abs(game.damage[part][field]-value)<1e-8);
 }
 assert.equal(source.finalHearts??null,detail.finalHearts);
}
assert.equal(profiles.identities.pontoonman31,'Pontoonman31');
assert.equal(profiles.identities.pontoonman,'Pontoonman31');
assert.equal(profiles.identities.toastfish,'ButterToastfish');
assert.equal(profiles.identities.lukeyvonswaggel,'Lukeyvonswaggel');assert.equal(profiles.identities.lukeyvonswaggle,'Lukeyvonswaggel');
assert(window.UHC_PLAYER_RANKINGS.seasonGrades.seasons.includes(37));
assert(window.UHC_PLAYER_RANKINGS.seasonGrades.seasons.includes(38));
const modern=window.UHC_PLAYER_RANKINGS.combinedGrades.modes.modern;
assert.equal(modern.players.find(p=>p.name==='Nickitar').results.endCrystals.total,7);
assert.equal(modern.players.find(p=>p.name==='Nickitar').results.blazeKills.total,2);
assert.equal(modern.players.find(p=>p.name==='Dholepack').results.blazeKills.total,5);
assert.equal(season.players.find(p=>p.name==='Arboly').metrics[0],38);
assert.equal(season.players.find(p=>p.name==='LightningMaster9').metrics[1],6);
// A recorded dragon winner must override survivors from several teams.
const {buildProfiles}=require('./profile-engine.cjs');
const raw=JSON.parse(fs.readFileSync('../workbook-extracted.json','utf8').replace(/^\uFEFF/,''));
const endAwards=raw[3].rows.slice(1).map(row=>Object.fromEntries(row.cells.map(cell=>[cell.cell.replace(/\d/g,''),cell.value]))).filter(row=>Number(row.A)===38&&row.B==='The End?');
assert.deepEqual(endAwards.map(row=>row.C).sort(),['Caenum_','Nickitar','OyGod','Uncomfy_']);
const endProfiles=buildProfiles([season],[],endAwards.map(row=>({season:38,stat:row.B,name:row.C})));
for(const name of ['Caenum_','Nickitar','OyGod','Uncomfy_']){
 assert(endProfiles.allPlayers.find(player=>player.name===name).trophies.some(t=>t.key==='the-end'&&t.events.filter(event=>event.season===38).length===1));
 const published=profiles.profiles.find(player=>player.name===name);
 if(published)assert(published.trophies.some(t=>t.key==='the-end'&&t.events.some(event=>event.season===38)));
}
const fixture={id:100,teamSize:2,players:[{name:'A',color:'Red'},{name:'B',color:'Blue'}],winnerColor:'Blue',victoryReason:'Ender Dragon defeated'};
const result=buildProfiles([fixture],[],[]);
assert.equal(result.allPlayers.find(p=>p.name==='A').history[0].win,false);
assert.equal(result.allPlayers.find(p=>p.name==='B').history[0].win,true);
assert.throws(()=>buildProfiles([{...fixture,winnerColor:'Missing'}],[],[]),/absent/);
const perfect=buildProfiles([fixture],[],[{season:100,stat:'Perfect Ironman',name:'A'},{season:100,stat:'Perfect Ironman',name:'B'}]);
assert(!perfect.allPlayers.find(p=>p.name==='A').trophies.some(t=>t.key==='perfect-ironman'));
assert(perfect.allPlayers.find(p=>p.name==='B').trophies.some(t=>t.key==='perfect-ironman'));
for(const player of profiles.profiles)for(const event of player.trophies.find(t=>t.key==='perfect-ironman')?.events||[])assert(player.history.find(game=>game.season===event.season).win);
console.log('Passed S38 victory cutoff, deaths, survivors, Crown, First Damage, aliases, objective counts, unknown mining, damage reconciliation, and explicit winner precedence.');
