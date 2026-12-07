const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const corrections=JSON.parse(fs.readFileSync('references/real-time-s38-s39.json','utf8'));
const window={};
vm.runInNewContext(fs.readFileSync('dist/data.js','utf8'),{window});
let deaths=0;
for(const id of [38,39]){
 const record=corrections.seasons[id],season=window.UHC_DATA.find(s=>s.id===id);
 const report=JSON.parse(fs.readFileSync(`season-${id}-report.json`,'utf8'));
 const elapsed=timestamp=>Math.round((Date.parse(timestamp)-Date.parse(record.startUtc))/1000);
 assert.equal(season.seconds,elapsed(record.endUtc));
 assert.equal(report.seconds,season.seconds);
 assert.equal(report.gameSeconds,id===38?2091:4922);
 assert.equal(record.startEvidence.kind,'automatic damage logger start immediately after gamestart');
 assert.equal(record.startEvidence.recordingStartServerTick,id===38?53160:21871);
 for(const [name,event] of Object.entries(record.deaths)){
  const person=season.players.find(p=>p.name===name);
  assert.equal(person.seconds,elapsed(event.timestampUtc),`${id}: ${name}`);
  assert.equal(report.players[name].seconds,person.seconds);
  assert.equal(report.players[name].gameSeconds,event.gameSeconds);
  deaths++;
 }
 assert(season.notes.some(note=>note.includes('real elapsed time')));
}
assert.equal(deaths,19);
const s38=window.UHC_DATA.find(s=>s.id===38),s39=window.UHC_DATA.find(s=>s.id===39);
assert.equal(s38.bossDeaths[0].seconds,s38.seconds);
assert.equal(s39.players.find(p=>p.name==='Uncomfy_').seconds,s39.seconds);
assert.equal(s39.players.find(p=>p.name==='AdaTheLynn').seconds,2779);
console.log('Passed 19 real death timestamps, two durations, original game-time retention, Dragon event, last elimination, start coverage and confirmed disconnect.');
