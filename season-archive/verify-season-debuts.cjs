const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const window={};for(const file of ['data.js','profiles.js'])vm.runInNewContext(fs.readFileSync('dist/'+file,'utf8'),{window});
const identity=name=>window.UHC_PROFILES.identities[name.toLowerCase()]||name;
for(const [current,former,first] of [['ButterToastfish','Toastfish',26],['Pontoonman31','pontoonman',5]]){
 assert.equal(identity(former),current);
 const old=window.UHC_DATA.find(s=>s.id===first).players.find(p=>identity(p.name)===current);
 assert.equal(old.name,current);
 assert(old.debut,current+' must retain the original debut');
 for(const season of window.UHC_DATA)for(const player of season.players){
  if(identity(player.name)===current)assert.equal(player.debut,season.id===first,current+' S'+season.id);
 }
 assert.equal(window.UHC_DATA.find(s=>s.id===38).players.find(p=>p.name===current).debut,false);
}
const earliest=new Map();
for(const season of window.UHC_DATA)for(const player of season.players){
 const key=identity(player.name);assert.equal(player.name,key);earliest.set(key,Math.min(earliest.get(key)??Infinity,season.id));
}
for(const season of window.UHC_DATA)for(const player of season.players)assert.equal(player.debut,earliest.get(identity(player.name))===season.id);
console.log('Passed alias-aware Seasons debut badges: ButterToastfish S26, Pontoonman31 S5, neither S38, and all recorded identities.');
