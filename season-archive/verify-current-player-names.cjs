const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {people,names}=require('./current-player-names.cjs'),window={};
for(const file of ['data','profiles','stats-data','rankings-data','player-rankings-data','trivia-data','season-replay-data','profile-photos-data','faces'])vm.runInNewContext(fs.readFileSync('dist/'+file+'.js','utf8'),{window});
const roster=new Set(window.UHC_DATA.flatMap(s=>s.players.map(p=>p.name)));
assert.deepEqual(new Set(Object.values(people).map(([current])=>current)),roster,'Each player needs one permanent ID');
assert.equal(window.UHC_DATA.reduce((n,s)=>n+s.players.length,0),578);
assert.equal(window.UHC_PROFILES.deathCount,477);assert.equal(window.UHC_PROFILES.profiles.length,41);
for(const [old,current] of Object.entries(names)){
 assert.equal(window.UHC_PROFILES.identities[old.toLowerCase()],current);
 const p=window.UHC_PROFILES.profiles.find(p=>p.name===current);if(p)assert(p.aliases.includes(old));
 assert(window.UHC_PROFILES.formerNames[current].includes(old));
 assert(!window.UHC_PROFILES.profiles.some(p=>p.name===old));
 if(window.UHC_FACES[old])assert.equal(window.UHC_FACES[current],window.UHC_FACES[old]);
 assert(window.UHC_FACES[current]&&window.UHC_FACES[current]!==window.UHC_FACES._default);
}
const faces=['THEEXV','Uncomfy_','Arboly','AdaTheLynn','Wegsway','Dholepack','skarnerlover69','toastiertooth88','LightningMaster9','HunterB4ll'];
const manifest=JSON.parse(fs.readFileSync('face-manifest.json','utf8'));
for(const name of faces){
 const expected='data:image/webp;base64,'+fs.readFileSync('dist/faces/'+manifest.mapping[name]).toString('base64');
 assert.equal(window.UHC_FACES[name],expected);assert.notEqual(expected,window.UHC_FACES._default);
 assert(fs.existsSync('references/player-faces/'+name+'.png'));
}
function scan(value,path){
 if(path.endsWith('.aliases')||path.endsWith('.formerNames'))return;
 if(typeof value==='string')assert(!/\b(?:Frunckle101|Lukeyvonswaggle|pontoonman|Toastfish)\b/i.test(value),path+': '+value);
 else if(Array.isArray(value))value.forEach((v,i)=>scan(v,path+'.'+i));
 else if(value&&typeof value==='object')for(const [key,v] of Object.entries(value))scan(v,path+'.'+key);
}
for(const [key,value] of Object.entries(window))if(key!=='UHC_FACES')scan(value,key);
for(const id of [37,38,39]){
 const roster=new Set(window.UHC_DATA.find(s=>s.id===id).players.map(p=>p.name));
 for(const e of window.UHC_REPLAYS[id].events)assert(roster.has(e.name)||e.name==='ender-dragon',id+': '+e.name);
}
const skarner=window.UHC_PROFILES.profiles.find(p=>p.name==='skarnerlover69');
assert.deepEqual(Array.from(skarner.history,h=>h.season),[35,38,39]);
assert(window.UHC_DATA.find(s=>s.id===30).players.find(p=>p.name==='Lukeyvonswaggel').type==='PVE');
console.log('Passed ten supplied faces, current/former lookups, sitewide display names, replay rosters, combined history and unchanged player/death totals.');
