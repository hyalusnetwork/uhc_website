const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {buildProfiles}=require('./profile-engine.cjs'),window={};
for(const file of ['data.js','profiles.js'])vm.runInNewContext(fs.readFileSync('dist/'+file,'utf8'),{window});
const profiles=window.UHC_PROFILES;
for(const [alias,name] of [['ben_and_zach','Pecus'],['Cade777','Caenum_']]){
 assert.equal(profiles.identities[alias.toLowerCase()],name);
 assert(profiles.profiles.find(p=>p.name===name).aliases.includes(alias));
 assert(!profiles.profiles.some(p=>p.name===alias));
}
const videos=JSON.parse(fs.readFileSync('season-videos.json','utf8'));
for(const [id,ids] of [[34,['OqGu6mWWG3o']],[35,['kOcVhRfE0ns']],[37,['G_JpKjQvtr4','axhwvSgWBeU','Q8xXGh8CMxU']]]){
 assert.equal(new Set(videos[id].map(v=>v.id)).size,videos[id].length);
 for(const video of ids)assert(videos[id].some(v=>v.id===video));
}
for(const s of window.UHC_DATA)assert.equal(s.netherEnabled,[13,37,39].includes(s.id)?false:undefined);
const allPlayers=buildProfiles(window.UHC_DATA,[],[]).allPlayers;
for(const name of ['Caenum_','Nickitar','OyGod','Uncomfy_']){
 const t=allPlayers.find(p=>p.name===name).trophies.find(t=>t.key==='free-the-end');
 assert.equal(t.label,'Dragonslayer');assert.equal(t.icon,'dragon-head');assert.equal(t.events.filter(e=>e.season===38).length,1);
 const published=profiles.profiles.find(p=>p.name===name);
 if(published)assert(published.trophies.some(t=>t.label==='Dragonslayer'&&t.events.some(e=>e.season===38)));
}
for(const name of ['ButterDuckys','Enzo_','Happy_Guy555','toastiertooth88'])assert(allPlayers.find(p=>p.name===name).trivia.some(t=>t==='Season 38: Survived with full health, but did not win.'));
assert(!profiles.profiles.find(p=>p.name==='ButterToastfish').trivia.some(t=>t.startsWith('Season 38: Survived with full health')),'Rounded-up hearts are insufficient');
const fixture={id:100,teamSize:2,winnerColor:'Red',dragon:true,bossDeaths:[{id:'ender-dragon',killer:'Killer'}],players:[
 {name:'Killer',color:'Red',finalHealth:20},{name:'DeadAlly',color:'Red',type:'PVE',death:'fell',seconds:5},
 {name:'HealthyLoser',color:'Blue',finalHealth:20},{name:'RoundedLoser',color:'Blue',finalHealth:19.9,finalHearts:10},
 {name:'UnknownHealth',color:'Green'},{name:'Quit',color:'Green',type:'Disconnect',finalHealth:20}]};
const built=buildProfiles([fixture],[],[{season:100,name:'Killer',stat:'Free the End'}]).allPlayers;
for(const name of ['Killer','DeadAlly'])assert.equal(built.find(p=>p.name===name).trophies.find(t=>t.key==='free-the-end').count,1);
assert(built.find(p=>p.name==='HealthyLoser').trivia.some(t=>t.includes('Survived with full health')));
for(const name of ['Killer','RoundedLoser','UnknownHealth','Quit'])assert(!built.find(p=>p.name===name).trivia.some(t=>t.includes('Survived with full health')));
assert(!buildProfiles([{...fixture,bossDeaths:[],winnerColor:undefined}],[],[]).allPlayers.some(p=>p.trivia.some(t=>t.includes('Survived with full health'))));
console.log('Passed aliases, five videos, confirmed Nether settings, team Dragonslayer credit and exact-health losing-survivor trivia.');
