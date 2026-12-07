const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto'),path=require('node:path');
const before=JSON.parse(fs.readFileSync('../../analysis/damage-fixes-2026-12-06/before.json','utf8'));
const window={addEventListener(){}};
for(const n of ['profiles','stats-data','player-rankings-data','faces','icons','season-replay-data'])vm.runInNewContext(fs.readFileSync('dist/'+n+'.js','utf8'),{window});
const close=(a,b,label)=>assert(Math.abs(a-b)<1e-7,label+': '+a+' vs '+b);
const report=require('./season-39-report.json'),damage=report.players.coleam.damage;
const bio=window.UHC_PROFILES.profiles.find(p=>p.name==='coleam').history.find(h=>h.season===39).damage;
for(const [kind,moved] of [['red',3.41620025],['yellow',0.5006002]]){
 close(before.coleam[kind].pve-damage[kind].pve,moved,'Report transfer '+kind);
 close(damage[kind].pvpEnvironment-before.coleam[kind].pvpEnvironment,moved,'Environmental transfer '+kind);
 close(bio[kind].pve,damage[kind].pve,'Profile '+kind);
 for(const field of ['dealt','taken','friendlyDealt','friendlyTaken'])close(damage[kind][field],before.coleam[kind][field],'Direct combat unchanged');
 close(damage[kind].taken+damage[kind].pve+damage[kind].pvpEnvironment,before.coleam[kind].taken+before.coleam[kind].pve+before.coleam[kind].pvpEnvironment,'Damage conserved');
}
const rank=window.UHC_PLAYER_RANKINGS.seasonGrades.players.find(p=>p.name==='coleam');
close(before.ranking.results.pveDamage.total-rank.results.pveDamage.total,3.41620025,'Ranking reduction');
assert(rank.results.pveDamage.score>=before.ranking.results.pveDamage.score);
const mob=window.UHC_STATS.tables.find(t=>t.id==='mob-damage'),env=window.UHC_STATS.tables.find(t=>t.id==='pvp-environment');
const sum=t=>t.rows.reduce((n,r)=>n+r[1],0);
const kingFall=require('./damage-classifications.json').find(c=>c.id==='s39-kingpippap-combat-fall').pveRedHeartsToMove;
close(sum(before.mob)-sum(mob),3.41620025+kingFall,'Mob Damage reduction');close(sum(env)-sum(before.environment),3.41620025+kingFall,'Environmental total increase');
for(const table of [mob,env])assert.equal(new Set(table.rows.map(r=>r[0].toLowerCase())).size,table.rows.length,'No duplicate source names');
for(const label of ['Stalagmite','Magic']){
 const expected=before.mob.rows.filter(r=>r[0].toLowerCase()===label.toLowerCase()).reduce((n,r)=>n+r[1],0);
 close(mob.rows.find(r=>r[0]===label)[1],expected,label+' merged without changing damage');
}
assert(!env.rows.some(r=>r[0]==='Lava'));assert(!damage.breakdown.pve.some(e=>e.sources.includes('lava')));
const elements={},el=id=>elements[id]??={value:'',innerHTML:'',classList:{add(){},remove(){}}};
const ctx=vm.createContext({window,document:{documentElement:{style:{setProperty(){}}}},matchMedia:()=>({addEventListener(){},removeEventListener(){}}),$:el,escape:String,profileIdentity:String,profileByName:()=>null});
vm.runInContext(fs.readFileSync('dist/stats.js','utf8'),ctx);
for(const [name] of mob.rows){
 const icon=vm.runInContext('pveIcon('+JSON.stringify(name)+')',ctx);
 assert(icon.includes('<img')&&!icon.includes('placeholder')&&!icon.includes('undefined'),name+' real icon');
 const src=icon.match(/src="([^"]+)"/)[1];
 if(!src.startsWith('data:'))assert(fs.existsSync(path.join('dist',src.split('?')[0])),name+' existing reused asset');
}
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const berriesHash=hash(fs.readFileSync('dist/icons/sweet-berries.png'));let copies=0;
function count(dir){for(const f of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,f.name);if(f.isDirectory())count(p);else if(/\.(png|webp|jpg|svg)$/.test(f.name)&&hash(fs.readFileSync(p))===berriesHash)copies++;}}
count('dist');assert.equal(copies,1,'New berries texture stored only once');
const replay=window.UHC_REPLAYS[39].events.filter(e=>e.kind==='damage'&&e.name==='coleam'&&e.source==='minecraft:lava');
assert.equal(replay.length,13);assert(replay.every(e=>e.combat&&e.category==='pvp-environment'));
const {correctModernReport}=require('./modern-damage-corrections.cjs');
const clone=JSON.parse(JSON.stringify(report));assert.deepEqual(correctModernReport(clone),report,'Correction is idempotent');
console.log('Passed: coleam Stats/Bios/Rankings/replay corrections; damage conservation; merged Stalagmite/Magic; real icons for all '+mob.rows.length+' sources; reused assets with one new berries texture.');
console.log('coleam ranking PvE hearts: '+before.ranking.results.pveDamage.total+' -> '+rank.results.pveDamage.total);
