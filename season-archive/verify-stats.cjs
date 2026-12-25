const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {isRecordedDeath}=require('./death-types.cjs');
const window={};
for(const file of ['data','profiles','stats-data','faces'])vm.runInNewContext(fs.readFileSync('dist/'+file+'.js','utf8'),{window});
const {UHC_DATA:seasons,UHC_STATS:stats,UHC_FACES:faces}=window;
const expected=require('./stats-category-reference.json');
for(const group of ['tables','graphs'])assert.deepEqual(Array.from(stats[group],item=>item.title),expected[group]);
const rows=seasons.flatMap(s=>s.players);
const total=id=>stats.tables.find(table=>table.id===id).rows.reduce((sum,row)=>sum+row[1],0);
const graph=id=>stats.graphs.find(g=>g.id===id);
assert.equal(stats.counts.seasons,seasons.length);
assert.equal(total('pvp'),rows.filter(p=>p.type==='PVP').length);
assert.equal(total('pve'),rows.filter(p=>p.type==='PVE').length);
assert.equal(total('ironmen'),rows.filter(p=>p.achievement==='Ironman'&&!/^Disqualif/i.test(p.type)).length);
const outcomes=graph('death-type').data,timeline=graph('timeline').data;
assert.equal(outcomes.length,seasons.length);
assert.equal(timeline.length,seasons.length);
const histogram=graph('death-time').bins;
for(const [i,season] of seasons.entries()){
 const outcome=outcomes[i],point=timeline[i];
 assert.equal(outcome.season,season.id);
 assert.equal(Object.values(outcome.counts).reduce((a,b)=>a+b,0),season.players.length);
 for(const [kind,count] of Object.entries(outcome.counts)){
  assert.equal(count,season.players.filter(p=>(p.type==='Disqualified'?'Disqualification':p.type||'Lived')===kind).length);
 }
 const timed=season.players.filter(p=>isRecordedDeath(p.type)&&p.seconds!=null);
 const actual=histogram.flatMap(bin=>bin.groups.filter(g=>g.season===season.id).flatMap(g=>g.players.map(name=>bin.start+' '+name)));
 assert.deepEqual(Array.from(actual).sort(),Array.from(timed,p=>300*Math.floor(p.seconds/300)+' '+p.name).sort());
 assert.equal(point.season,season.id);
 assert.equal(point.date,season.date);
 assert.equal(point.days,i?Math.round((Date.parse(season.date)-Date.parse(seasons[i-1].date))/86400000):null);
}
for(const id of ['team-size','game-version','day-of-week']){
 assert.equal(graph(id).data.reduce((n,r)=>n+r.count,0),seasons.length);
}
assert(faces.Enzo_!==faces._default&&faces.arecue!==faces._default);
const manifest=require('./face-manifest.json');
assert.equal(manifest.downloads.filter(d=>d.error).length,0);
assert.equal(manifest.downloads.length,110);
console.log('Passed '+stats.tables.length+' tables and '+stats.graphs.length+' graphs, outcomes, histogram and timeline for '+seasons.length+' seasons.');
