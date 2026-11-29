const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {buildRankingHistory}=require('./ranking-history.cjs');

const seasons=Array.from({length:6},(_,index)=>({id:index+1,teamSize:2,
 players:['A','B'].map(name=>({name,type:null,result:null}))}));
const history=ids=>ids.map(season=>({season,recordedName:'A',kills:0,teamKills:0,iron:false,win:false,type:null,death:null}));
const profiles={identities:{},winnerSources:[],allPlayers:[
 {name:'A',history:history([1,2,3,4,5,6])},
 {name:'B',history:history([1,2,3,4,6]).map(game=>({...game,recordedName:'B'}))}
]};
const snapshots=buildRankingHistory(profiles,seasons,[],{
 6:{nether:true,end:false,players:{A:{blazeKills:20},B:{blazeKills:0}}}
});
assert.equal(snapshots[0].season,5);
assert.equal(snapshots[0].eligible,1);
assert.equal(snapshots[0].players[0].name,'A');
assert.equal(snapshots[0].players[0].games,5);
assert.equal(snapshots[1].eligible,2);
const earlier=buildRankingHistory(profiles,seasons.slice(0,5),[]);
assert.deepEqual(snapshots[0],earlier[0],'Future appearances, peers and objectives must not change earlier results');

const window={};
vm.runInNewContext(fs.readFileSync('dist/player-rankings-data.js','utf8'),{window});
const data=window.UHC_PLAYER_RANKINGS;
assert.equal(data.history[0].season,5);
assert.equal(data.history[0].players.length,2);
assert.equal(data.history.find(snapshot=>snapshot.players.length>=10).season,13);
const last=data.history.at(-1);
const current=data.combinedGrades.modes.all.players.filter(player=>player.games>=5&&player.grades.overall)
 .sort((a,b)=>b.grades.overall.score-a.grades.overall.score||a.name.localeCompare(b.name));
assert.equal(last.eligible,current.length);
assert.equal(last.players.length,current.length);
for(const player of last.players){
 const expected=current.find(record=>record.name===player.name);
 assert.equal(player.score,expected.grades.overall.score);
 assert.equal(player.tier,expected.grades.overall.grade);
 assert.equal(player.games,expected.games);
}
for(const snapshot of data.history){
 for(const player of snapshot.players){
  assert(player.games>=5&&player.games<=snapshot.season);
  assert(player.rank>=1&&player.rank<=snapshot.eligible);
 }
 assert.equal(snapshot.players.length,snapshot.eligible);
}
console.log('Passed historical eligibility, cutoff isolation, future objective isolation, and latest-snapshot agreement.');
