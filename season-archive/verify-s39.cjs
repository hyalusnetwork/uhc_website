const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const window={};for(const file of ['data.js','profiles.js','stats-data.js','rankings-data.js','player-rankings-data.js','faces.js'])vm.runInNewContext(fs.readFileSync('dist/'+file,'utf8'),{window});
const season=window.UHC_DATA.find(s=>s.id===39),profiles=window.UHC_PROFILES;
const report=JSON.parse(fs.readFileSync('season-39-report.json','utf8'));
assert.equal(season.date,'2026-12-04');assert.equal(window.UHC_DATA.find(s=>s.id===38).date,season.date);
assert.equal(season.players.length,21);assert.equal(season.seconds,6465);assert.equal(season.winnerColor,'Red');
assert.equal(season.hasRoamers,true);assert.equal(season.dragon,false);
assert.equal(season.players.filter(p=>p.type==='PVP').length,15);
assert.equal(season.players.filter(p=>p.type==='PVE').length,2);
assert.equal(season.players.filter(p=>p.type==='Disconnect').length,1);
assert.equal(season.players.filter(p=>!p.type).length,3);
const ada=season.players.find(p=>p.name==='AdaTheLynn');assert.equal(ada.type,'Disconnect');assert.equal(ada.seconds,null);
const wolf=season.players.find(p=>p.name==='wolf401ofCA');assert.equal(wolf.roamer,true);assert.equal(wolf.color,null);assert.equal(wolf.joinedAt,undefined);
const last=season.players.find(p=>p.name==='Uncomfy_');assert.equal(last.result,'Nickitar');assert.equal(last.seconds,season.seconds);
assert.equal(season.players.find(p=>p.name==='Arboly').achievement,'First Damage');
assert.equal(season.players.find(p=>p.name==='Caenum_').achievement,'Ironman');
assert.equal(season.crown.name,'Nickitar');assert.equal(season.crown.previous,'ButterDuckys');
assert.equal(profiles.identities.toastfish,'ButterToastfish');assert.equal(profiles.identities.buttertoastfish,'ButterToastfish');
assert.equal(profiles.identities.pontoonman,'Pontoonman31');assert.equal(profiles.identities.pontoonman31,'Pontoonman31');
assert(!profiles.profiles.some(p=>p.name==='Toastfish'||p.name==='pontoonman'));
const toast=profiles.profiles.find(p=>p.name==='ButterToastfish');assert(toast.history.some(h=>h.season===38));assert(toast.history.some(h=>h.season<38));
assert(window.UHC_FACES.ButterToastfish);assert(window.UHC_FACES.Pontoonman31);
assert.equal(window.UHC_FACES.ButterToastfish,window.UHC_FACES.Toastfish);assert.equal(window.UHC_FACES.Pontoonman31,window.UHC_FACES.pontoonman);
for(const person of profiles.profiles){
 const game=person.history.find(h=>h.season===39);if(!game)continue;
 const record=season.players.find(p=>p.name===game.recordedName);
 assert.equal(game.win,record.color==='Red');
 if(record.name==='Nickitar')assert.equal(game.kills,7);
 if(record.type)assert.equal(record.finalHearts,undefined);else assert(record.finalHearts>0);
 if(person.name==='coleam')assert(person.trophies.some(t=>t.key==='major-miner'&&t.events.some(e=>e.season===39)));
}
for(const part of ['red','yellow']){
 const sum=field=>Object.values(report.players).reduce((n,p)=>n+p.damage[part][field],0);
 assert(Math.abs(sum('dealt')-sum('taken'))<1e-8);assert(Math.abs(sum('friendlyDealt')-sum('friendlyTaken'))<1e-8);
 for(const player of Object.values(report.players))for(const field of Object.keys(player.damage[part]))assert(Math.abs(player.damage[part][field]-player.damage.breakdown[field].reduce((n,e)=>n+e[part],0))<1e-8);
}
assert(Number.isInteger(report.players.Nickitar.metrics[0]));assert(report.players.Caenum_.metrics[0]===0);
assert(report.players.coleam.damage.breakdown.pvpEnvironment.some(entry=>entry.name==='Fire Damage'&&entry.sources.includes('lava')&&entry.red>0));
assert(!report.players.coleam.damage.breakdown.pve.some(entry=>entry.sources.includes('lava')));
assert(window.UHC_PLAYER_RANKINGS.seasonGrades.seasons.includes(39));
assert.deepEqual(Array.from(profiles.winnerSources.find(s=>s.season===39).teams),['color:Red']);
console.log('Passed S39 official end, results, roamer, disconnect, awards, aliases across S38/history, faces, damage conservation, missing mining and Modern ranking inclusion.');
