const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {buildProfiles}=require('./profile-engine.cjs');
const rounds=[1,4,9,10].map((id,i)=>({id,teamSize:1,players:[
 {name:i===0?'OldName':'Unbroken'},
 {name:'Hopalot202',...(i===2?{type:'PVE',death:'fell',seconds:5}:{})},
 {name:'OneThenDeath',...(i===1?{type:'PVP',death:'was slain',seconds:5}:{})},
 {name:'DiedOnDebut',...(i===0?{type:'PVE',death:'fell',seconds:5}:{})},
 {name:'Disconnect',...(i===1?{type:'Disconnect',death:'disconnected'}:{})}
]}));
const players=buildProfiles(rounds,[{name:'Unbroken',cells:[{value:'Formerly Known As: OldName'}]}],[]).allPlayers;
const notes=name=>players.find(p=>p.name===name).trivia.filter(t=>/^Survived (his|her) first /.test(t));
assert.deepEqual(notes('Unbroken'),['Survived his first 4 games (S1, S4, S9, S10) (the only player to survive his first 4 games).']);
assert.deepEqual(notes('Hopalot202'),['Survived her first 2 games (S1, S4) (one of 2 players to survive their first 2 games).']);
assert.deepEqual(notes('OneThenDeath'),['Survived his first game (S1).']);
assert.deepEqual(notes('DiedOnDebut'),[]);
assert.deepEqual(notes('Disconnect'),['Survived his first game (S1).']);
const window={};vm.runInNewContext(fs.readFileSync('dist/profiles.js','utf8'),{window});
vm.runInNewContext(fs.readFileSync('dist/data.js','utf8'),{window});
const histories=new Map();
for(const season of [...window.UHC_DATA].sort((a,b)=>a.id-b.id))for(const row of season.players){
 const name=window.UHC_PROFILES.identities[row.name.toLowerCase()]||row.name;
 if(!histories.has(name))histories.set(name,[]);histories.get(name).push(row);
}
let count=0;
for(const p of window.UHC_PROFILES.profiles){
 const end=p.history.findIndex(h=>h.type||h.death),run=p.history.slice(0,end<0?p.history.length:end);
 const actual=Array.from(p.trivia.filter(t=>/^Survived (his|her) first /.test(t)));
 const peers=[...histories.values()].filter(history=>history.length>=run.length&&history.slice(0,run.length).every(h=>!h.death&&!h.type)).length;
 const rarity=run.length<2?'':peers===1?` (the only player to survive ${p.pronouns.possessive} first ${run.length} games)`:` (one of ${peers} players to survive their first ${run.length} games)`;
 const expected=run.length?[`Survived ${p.pronouns.possessive} first ${run.length===1?'game':run.length+' games'} (${run.map(h=>'S'+h.season).join(', ')})${rarity}.`]:[];
 assert.deepEqual(actual,expected,p.name);count+=actual.length;
}
assert(window.UHC_PROFILES.profiles.find(p=>p.name==='THEEXV').trivia.includes('Survived his first 2 games (S38, S39) (the only player to survive his first 2 games).'));
assert(fs.readFileSync('../UHC.html','utf8').includes('Survived his first 2 games (S38, S39) (the only player to survive his first 2 games).'));
console.log(`Verified ${count} debut-survival entries, stopped chains, skipped seasons, aliases, pronouns and THEEXV's first two games.`);
