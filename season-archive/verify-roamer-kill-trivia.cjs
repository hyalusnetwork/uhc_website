const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {buildProfiles}=require('./profile-engine.cjs');
const victim=(name,extra={})=>({name,roamer:true,type:'PVP',death:'was shot by First',result:'First',seconds:50,...extra});
const rounds=[{id:1,teamSize:2,players:[{name:'First'},
 victim('Unteamed'),
 victim('AlreadyJoined',{color:'Blue',team:'Blue',joinedAt:20}),
 victim('JoinSameTime',{color:'Blue',joinedAt:50}),
 victim('UnknownJoin',{color:'Blue'}),
 victim('NotARoamer',{roamer:false}),
 victim('PvE',{type:'PVE'}),
 victim('Self',{result:'Self'}),
 victim('UnknownKiller',{result:'Missing'})]},
 {id:2,teamSize:2,players:[{name:'First'},victim('Another')]},
 {id:3,teamSize:2,players:[{name:'Second'},victim('BeforeJoin',{joinedAt:60,color:'Blue',result:'Second',death:'was slain by Second'})]}];
const notes=player=>player.trivia.filter(t=>t.includes('to kill an un-teamed Roamer'));
const built=buildProfiles(rounds,[],[]).allPlayers;
assert.deepEqual(notes(built.find(p=>p.name==='First')),[
 'One of 2 players to kill an un-teamed Roamer (S1) (Unteamed was shot by First).',
 'One of 2 players to kill an un-teamed Roamer (S2) (Another was shot by First).']);
assert.deepEqual(notes(built.find(p=>p.name==='Second')),['One of 2 players to kill an un-teamed Roamer (S3) (BeforeJoin was slain by Second).']);
const aliasRounds=rounds.slice(0,2).map((s,i)=>({...s,players:s.players.map(p=>({...p,name:p.name==='First'&&i===0?'OldFirst':p.name,result:p.result==='First'&&i===0?'OldFirst':p.result}))}));
const merged=buildProfiles(aliasRounds,[{name:'First',cells:[{value:'Formerly Known As: OldFirst'}]}],[]).allPlayers;
assert.equal(notes(merged.find(p=>p.name==='First')).length,2);assert(notes(merged.find(p=>p.name==='First')).every(t=>t.startsWith('The only player')));
const window={};vm.runInNewContext(fs.readFileSync('dist/profiles.js','utf8'),{window});
const live=Array.from(window.UHC_PROFILES.profiles.flatMap(p=>notes(p).map(note=>({player:p.name,note}))));
assert.deepEqual(live,[{player:'Misrok',note:'The only player to kill an un-teamed Roamer (S39) (wolf401ofCA was shot by Misrok).'}]);
assert(fs.readFileSync('../UHC.html','utf8').includes(live[0].note));
console.log('Passed unique-killer counts, repeated kills, aliases, team-join timing, non-roamer exclusions and Misrok’s S39 entry.');
