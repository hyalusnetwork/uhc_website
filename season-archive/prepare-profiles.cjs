const fs=require('node:fs'),vm=require('node:vm');
const {currentName,currentNames}=require('./current-player-names.cjs');
const {buildProfiles}=require('./profile-engine.cjs');
const {sourceName}=require('./damage-source-names.cjs');
const {correctModernReport}=require('./modern-damage-corrections.cjs');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''));
const window={};vm.runInNewContext(fs.readFileSync('dist/data.js','utf8'),{window});
const raw=read('../workbook-extracted.json');
const specials=raw[3].rows.slice(1).map(r=>Object.fromEntries(r.cells.map(c=>[c.cell.replace(/\d/g,''),c.value]))).filter(r=>r.A&&r.B&&r.C).map(r=>({season:Number(r.A),stat:r.B,name:r.C}));
const bios=read('../bios-extracted.json');
for(const bio of bios){
 bio.name=currentName(bio.name);
 for(const cell of bio.cells)if(!String(cell.value).startsWith('Formerly Known As:'))cell.value=currentName(cell.value);
}
bios.push({
 name:'ButterDuckys',
 cells:[{value:'Formerly Known As: ButterWarriorYT'}]
});
bios.push({name:'Wheellerr',cells:[{value:'Formerly Known As: Wheelin_n_Dealin'}]});
const misrok=bios.find(b=>b.name==='Misrok');
if(misrok){
 const cell=misrok.cells.find(c=>String(c.value).startsWith('Formerly Known As:'));
 if(!cell)misrok.cells.push({value:'Formerly Known As: FaithInChrist'});
 else if(!/\bFaithInChrist\b/i.test(cell.value))cell.value+=', FaithInChrist';
}else bios.push({name:'Misrok',cells:[{value:'Formerly Known As: FaithInChrist'}]});
const crackAttack=bios.find(b=>b.name==='Crack_Attack');
if(!crackAttack)throw Error('Missing Crack_Attack bio');
const crackAliases=crackAttack.cells.find(c=>String(c.value).startsWith('Formerly Known As:'));
if(!crackAliases)crackAttack.cells.push({value:'Formerly Known As: AbsorptionV'});
else if(!/\bAbsorptionV\b/i.test(crackAliases.value))crackAliases.value+=', AbsorptionV';
const tulltull=bios.find(b=>b.name.toLowerCase()==='tulltull')||{name:'tulltull',cells:[]};
if(!bios.includes(tulltull))bios.push(tulltull);
const tulltullAliases=tulltull.cells.find(c=>String(c.value).startsWith('Formerly Known As:'));
if(!tulltullAliases)tulltull.cells.push({value:'Formerly Known As: Nocturn2'});
else if(!/\bNocturn2\b/i.test(tulltullAliases.value))tulltullAliases.value+=', Nocturn2';
// Confirmed former names share one history, including awards and debut seasons.
for(const [canonical,alias] of [['Pontoonman31','pontoonman'],['ButterToastfish','Toastfish'],['Lukeyvonswaggel','Lukeyvonswaggle'],['Pecus','ben_and_zach'],['Caenum_','Cade777'],['skarnerlover69','Frunckle101']]){
 let bio=bios.find(b=>b.name.toLowerCase()===canonical.toLowerCase());
 if(!bio){bio={name:canonical,cells:[]};bios.push(bio);}
 const cell=bio.cells.find(c=>String(c.value).startsWith('Formerly Known As:'));
 if(!cell)bio.cells.push({value:'Formerly Known As: '+alias});
 else if(!String(cell.value).split(/[,\s]+/).includes(alias))cell.value+=', '+alias;
}
const output=buildProfiles(window.UHC_DATA,bios,specials);
// Season badges use the same confirmed identities as profiles and statistics.
const debutSeasons=new Map(output.allPlayers.map(player=>[player.name,Math.min(...player.history.map(game=>game.season))]));
for(const season of window.UHC_DATA)for(const player of season.players){
 const canonical=output.identities[player.name.toLowerCase()]||player.name;
 player.debut=debutSeasons.get(canonical)===season.id;
}
fs.writeFileSync('dist/data.js','window.UHC_DATA = '+JSON.stringify(window.UHC_DATA)+';\n');
const modernReports=fs.readdirSync('.').filter(name=>/^season-\d+-report\.json$/.test(name)).map(file=>currentNames(correctModernReport(read(file))));
for(const report of modernReports)for(const [name,record] of Object.entries(report.players)){
 const person=output.allPlayers.find(p=>(output.identities[name.toLowerCase()]||name)===p.name);
 const game=person?.history.find(h=>h.season===report.season);
 if(!game)throw Error('Modern report player missing: S'+report.season+' '+name);
 game.damage=record.damage;
 if(record.otherOres)game.otherOres=record.otherOres;
 if(Object.keys(record.potions||{}).length)game.potionBreakdown=record.potions;
}
const damage=read('season-37-damage.json');
const roster=window.UHC_DATA.find(s=>s.id===damage.season).players;
const reportNames={Lukeyvonswaggel:'Lukeyvonswaggle',Pontoonman31:'pontoonman',Pecus__:'Pecus'};
const identity=name=>output.identities[name.toLowerCase()]||name;
// The CSV pairs a diamond row with a gold row for each player.
const oreRows=fs.readFileSync('references/ore-mined.csv','utf8').trim().split(/\r?\n/).map(line=>line.split(','));
const oreSeasons=oreRows[1].slice(2,6).map(value=>Number(value.slice(1)));
const parseOre=value=>{
 if(value==='')return null;
 if(!/^\d+$/.test(value))throw Error('Invalid ore count: '+value);
 return Number(value);
};
for(let i=2;i<oreRows.length&&oreRows[i][0]!=='Total';i+=2){
 const [diamond,gold]=oreRows.slice(i,i+2);
 if(!diamond[0]||!gold||gold[0])throw Error('Invalid ore rows for '+diamond[0]);
 const player=output.allPlayers.find(p=>p.name===identity(diamond[0]));
 if(!player)continue;
 for(const [j,season] of oreSeasons.entries()){
   const game=player.history.find(h=>h.season===season);
   if(!game)continue;
   const counts=[parseOre(diamond[j+2]),parseOre(gold[j+2])];
   if(counts.every(count=>count===null))continue;
   game.metrics??=Array(6).fill(null);
   counts.forEach((count,k)=>{game.metrics[k]??=count;});
 }
}
for(const [name,ores] of Object.entries(read('season-37-other-ores.json'))){
 const person=output.allPlayers.find(p=>p.name===identity(reportNames[name]||name));
 const game=person?.history.find(h=>h.season===37);
 if(!game)throw Error('Ore report player missing: '+name);
 if(Object.values(ores).some(n=>!Number.isInteger(n)||n<0))throw Error('Invalid ore count: '+name);
 game.otherOres=ores;
}
const majorMinerSeasons=[...new Set(output.allPlayers.flatMap(p=>p.history.filter(h=>h.metrics?.slice(0,2).some(n=>n!=null)).map(h=>h.season)))];
for(const season of majorMinerSeasons){
 const report=modernReports.find(report=>report.season===season);
 // A maximum among partial mining records cannot establish the season's leader.
 if(report&&Object.values(report.players).some(record=>record.metrics.slice(0,2).some(value=>value==null)))continue;
 const candidates=output.allPlayers.flatMap(player=>{
   const game=player.history.find(h=>h.season===season);
   if(!game||!game.metrics?.slice(0,2).some(n=>n!=null))return [];
   const total=(game.metrics[0]??0)+(game.metrics[1]??0)+Object.values(game.otherOres||{}).reduce((n,v)=>n+v,0);
   return [{player,total}];
 });
 const most=Math.max(0,...candidates.map(c=>c.total));
 const winners=candidates.filter(c=>c.total===most&&most>0);
 for(const {player,total} of winners){
   let trophy=player.trophies.find(t=>t.key==='major-miner');
   if(!trophy){trophy={key:'major-miner',label:'Major Miner',icon:'diamond-pickaxe',count:0,events:[]};player.trophies.push(trophy);}
   trophy.count++;
   trophy.events.push({season,detail:`Mined ${total} ore blocks—the most in this season${winners.length>1?' (tied)':''}.`});
 }
}
// Confirmed connected PvP shots: {season, player, target, distance} in blocks.
const longShots=read('references/long-shots.json');
for(const season of new Set(longShots.map(r=>r.season))){
 const shots=longShots.filter(r=>r.season===season);
 const roster=window.UHC_DATA.find(s=>s.id===season)?.players||[];
 for(const shot of shots){
  if(!Number.isFinite(shot.distance)||shot.distance<=0||identity(shot.player)===identity(shot.target)||![shot.player,shot.target].every(name=>roster.some(r=>identity(r.name)===identity(name))))throw Error('Invalid Long Shot record');
 }
 const longest=Math.max(...shots.map(r=>r.distance)),leaders=shots.filter(r=>r.distance===longest);
 const names=new Set(leaders.map(r=>identity(r.player)));
 for(const name of names){
  const player=output.allPlayers.find(p=>p.name===name);
  let trophy=player.trophies.find(t=>t.key==='long-shot');
  if(!trophy){trophy={key:'long-shot',label:'Long Shot',icon:'arrow',count:0,events:[]};player.trophies.push(trophy);}
  trophy.count++;
  const details=[...new Set(leaders.filter(r=>identity(r.player)===name).map(shot=>{
   const projectile=shot.projectile==='Trident'?'Trident':'Arrow';
   return `${name} hit ${identity(shot.target)} with ${projectile==='Arrow'?'an':'a'} ${projectile} from ~${Math.round(shot.distance)} blocks away.`;
  }))];
  trophy.events.push({season,detail:details.join(' ')});
 }
}
const arrowShots=longShots.filter(shot=>shot.projectile!=='Trident');
const longestArrow=Math.max(0,...arrowShots.map(shot=>shot.distance));
for(const name of new Set(arrowShots.filter(shot=>shot.distance===longestArrow).map(shot=>identity(shot.player)))){
 const player=output.allPlayers.find(p=>p.name===name);
 const seasons=[...new Set(arrowShots.filter(shot=>identity(shot.player)===name&&shot.distance===longestArrow).map(shot=>shot.season))].sort((a,b)=>a-b);
 player.trivia.push(`Holds the record for longest hit with an arrow: ${Math.round(longestArrow)} blocks (${seasons.map(id=>'S'+id).join(', ')}).`);
}
for(const player of output.allPlayers)player.trophies.sort((a,b)=>b.count-a.count||a.label.localeCompare(b.label));
require('./profile-engine.cjs').refreshTrophyTrivia(output.allPlayers);
const participant=name=>roster.find(p=>identity(p.name)===identity(reportNames[name]||name));
const {isPvpEnvironment,environmentLabel:pvpEnvironmentLabel,applyConfirmations}=require('./damage-classification.cjs');
const {heartHits,pveSources}=applyConfirmations(read('season-37-heart-damage.json'),read('season-37-pve-sources.json'),read('references/season-37-damage-events.json'),read('damage-classifications.json'),damage.season);
const damageByPlayer=new Map();
for(const [name,[dealt,taken,pveHealthLost]] of Object.entries(damage.players)){
 const player=participant(name),regained=damage.healthRegained[name];
 if(!player||!Number.isFinite(regained)||regained<0)throw Error('Invalid damage report for '+name);
 const totals={red:{},yellow:{}},breakdown={};
 const pvp=h=>h.attacker&&h.attacker!==h.target;
 const friendly=(h,other)=>pvp(h)&&!!player.color&&participant(other)?.color===player.color;
 const cols={
   dealt:[h=>pvp(h)&&h.attacker===name,h=>h.target],
   taken:[h=>pvp(h)&&h.target===name,h=>h.attacker],
   pve:[h=>!pvp(h)&&h.target===name&&!isPvpEnvironment(h),h=>h.source&&h.source!==name?h.source:h.type],
   pvpEnvironment:[h=>!pvp(h)&&h.target===name&&isPvpEnvironment(h),h=>pvpEnvironmentLabel(h.type)],
   friendlyDealt:[h=>h.attacker===name&&friendly(h,h.target),h=>h.target],
   friendlyTaken:[h=>h.target===name&&friendly(h,h.attacker),h=>h.attacker]
 };
 for(const [field,[matches,group]] of Object.entries(cols)){
   const entries=new Map();
   totals.red[field]=totals.yellow[field]=0;
   for(const h of heartHits.filter(matches)){
     const red=h.red/2,yellow=h.yellow/2;
     if(red+yellow<=0)continue;
     const label=['pve','pvpEnvironment'].includes(field)?sourceName(group(h),field):identity(participant(group(h))?.name||group(h));
     if(!entries.has(label))entries.set(label,{name:label,red:0,yellow:0,sources:new Set()});
     const entry=entries.get(label);
     entry.red+=red;entry.yellow+=yellow;entry.sources.add(h.type);
     totals.red[field]+=red;totals.yellow[field]+=yellow;
   }
   breakdown[field]=[...entries.values()].sort((a,b)=>(b.red+b.yellow)-(a.red+a.yellow)||a.name.localeCompare(b.name))
     .map(entry=>({...entry,sources:[...entry.sources].sort()}));
 }
 for(const [field,expected] of [['dealt',dealt],['taken',taken],['pve',pveHealthLost]]){
   const actual=totals.red[field]+(field==='pve'?totals.red.pvpEnvironment:totals.yellow[field]);
   if(Math.abs(actual-expected/2)>1e-5)throw Error('Damage split mismatch: '+name+' '+field);
 }
 damageByPlayer.set(identity(player.name),{...totals,breakdown,regained:regained/2,regainedLowerBound:!player.type});
}
for(const p of output.allPlayers){
 const game=p.history.find(h=>h.season===damage.season);
 if(game&&damageByPlayer.has(p.name))game.damage=damageByPlayer.get(p.name);
}
// Optional per-season, per-player totals by potion type (drunk or splashed upon).
// Count distinct enemy recipients, including damage to absorption hearts.
for(const season of window.UHC_DATA){
 const counts=output.allPlayers.flatMap(player=>{
  const game=player.history.find(h=>h.season===season.id);
  if(!game?.damage?.breakdown?.dealt)return [];
  const recipients=new Set(game.damage.breakdown.dealt.filter(entry=>{
   const name=identity(entry.name);
   if(name===player.name||entry.red+entry.yellow<=0)return false;
   const target=output.allPlayers.find(p=>p.name===name)?.history.find(h=>h.season===season.id);
   if(!target)return false;
   const sameTeam=season.teamSize!==1&&(game.color&&game.color!=='Solo'?game.color===target.color:game.team!=='Not recorded'&&game.team===target.team);
   return !sameTeam;
  }).map(entry=>identity(entry.name)));
  return [{player,count:recipients.size}];
 });
 const most=Math.max(0,...counts.map(record=>record.count));
 for(const {player,count} of counts.filter(record=>record.count>=5))player.trivia.push(`Season ${season.id}: Dealt PVP damage to ${count} different players.${count===most?' The most in that season.':''}`);
}
const potionReports=fs.existsSync('potion-breakdowns.json')?read('potion-breakdowns.json'):{};
for(const p of output.allPlayers)for(const game of p.history){
 const total=game.metrics?.[2];
 const report=potionReports[game.season]?.[p.name]??(game.season===37&&total>0?{Regeneration:total}:null);
 if(!report)continue;
 const entries=Object.entries(report);
 if(entries.some(([name,count])=>!name.trim()||!Number.isInteger(count)||count<0))throw Error('Invalid potion breakdown: '+p.name+' S'+game.season);
 const reported=entries.reduce((n,[,count])=>n+count,0);
 if(total!=null&&reported>total)throw Error('Potion breakdown exceeds total: '+p.name+' S'+game.season);
 if(total==null){game.metrics??=Array(6).fill(null);game.metrics[2]=reported;}
 game.potionBreakdown=Object.fromEntries(entries.filter(([,count])=>count>0));
}
const {buildStats}=require('./stats-engine.cjs');
const stats=buildStats(window.UHC_DATA,output);
const causes=new Map(), damageTotals=new Map();
const environment={fall:'Falling',freeze:'Freezing',in_wall:'Suffocation',lava:'Lava',on_fire:'Fire',stalagmite:'Stalagmite'};
for(const event of pveSources){
 const player=participant(event.player);
 if(!player)throw Error('Unknown PvE damage player: '+event.player);
 // Reconcile the full input report, then exclude pearl costs from PvE totals.
 damageTotals.set(event.player,(damageTotals.get(event.player)||0)+event.hearts);
 if(isPvpEnvironment(event))continue;
 const cause=sourceName(event.source==='Environment'?environment[event.type]||event.type:event.source);
 if(!causes.has(cause))causes.set(cause,new Map());
 const people=causes.get(cause);
 people.set(player.name,(people.get(player.name)||0)+event.hearts);
}
for(const [name,[,,healthLost]] of Object.entries(damage.players)){
 if(Math.abs((damageTotals.get(name)||0)-healthLost/2)>1e-6)throw Error('PvE damage total mismatch for '+name);
}
for(const report of modernReports)for(const [name,record] of Object.entries(report.players)){
 for(const entry of record.damage.breakdown.pve){
  if(!causes.has(entry.name))causes.set(entry.name,new Map());
  const people=causes.get(entry.name),canonical=identity(name);
  people.set(canonical,(people.get(canonical)||0)+entry.red);
 }
}
const damageRows=[...causes].map(([cause,people])=>[
 cause,[...people.values()].reduce((total,value)=>total+value,0),
 [...people.keys()]
]).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
stats.tables.splice(stats.tables.findIndex(t=>t.id==='pve')+1,0,{
 id:'mob-damage',title:'Mob Damage',
 note:'Seasons '+[37,...modernReports.map(report=>report.season)].join(', ')+' · Regular hearts lost to mobs and environmental damage. Absorption is excluded.',
 columns:[['Source','entity'],['Hearts lost','number'],['Players','players']],
 rows:damageRows,
 breakdown:Object.fromEntries([...causes].map(([cause,people])=>[cause,[...people].sort((a,b)=>b[1]-a[1])]))
});
const combatEnvironment=new Map();
for(const hit of heartHits){
 if(!isPvpEnvironment(hit)||(hit.attacker&&hit.attacker!==hit.target))continue;
 const source=sourceName(pvpEnvironmentLabel(hit.type),'pvpEnvironment'),name=identity(participant(hit.target)?.name||hit.target);
 if(!combatEnvironment.has(source))combatEnvironment.set(source,new Map());
 const people=combatEnvironment.get(source),entry=people.get(name)||{red:0,yellow:0};
 entry.red+=hit.red/2;entry.yellow+=hit.yellow/2;people.set(name,entry);
}
for(const report of modernReports)for(const [name,record] of Object.entries(report.players)){
 for(const entry of record.damage.breakdown.pvpEnvironment){
  if(!combatEnvironment.has(entry.name))combatEnvironment.set(entry.name,new Map());
  const people=combatEnvironment.get(entry.name),canonical=identity(name),previous=people.get(canonical)||{red:0,yellow:0};
  people.set(canonical,{red:previous.red+entry.red,yellow:previous.yellow+entry.yellow});
 }
}
stats.tables.splice(stats.tables.findIndex(t=>t.id==='mob-damage')+1,0,{
 id:'pvp-environment',title:'PVP Environmental Damage',menuTitle:'PVP Enviro. Damage',
 note:'Seasons '+[37,...modernReports.map(report=>report.season)].join(', ')+' · Combat-related fire and lava, confirmed combat falls, and Ender Pearl damage. Excluded from ranking penalties.',
 columns:[['Source','entity'],['Hearts lost','number'],['Players','players']],
 rows:[...combatEnvironment].map(([cause,people])=>[cause,[...people.values()].reduce((n,v)=>n+v.red,0),[...people.keys()]]).sort((a,b)=>b[1]-a[1]),
 breakdown:Object.fromEntries([...combatEnvironment].map(([cause,people])=>[cause,[...people].map(([name,v])=>[name,v.red]).sort((a,b)=>b[1]-a[1])])),
 absorptionBreakdown:Object.fromEntries([...combatEnvironment].map(([cause,people])=>[cause,Object.fromEntries([...people].map(([name,v])=>[name,v.yellow]))]))
});
fs.writeFileSync('dist/stats-data.js','window.UHC_STATS = '+JSON.stringify(stats)+';\n');
const {buildRankings}=require('./rankings-engine.cjs');
fs.writeFileSync('dist/rankings-data.js','window.UHC_RANKINGS = '+JSON.stringify(buildRankings(window.UHC_DATA,output))+';\n');
const {buildPlayerRankings}=require('./player-rankings-engine.cjs');
const historicalSeasons=window.UHC_DATA.filter(season=>season.id<=36);
const historicalProfiles=buildProfiles(historicalSeasons,bios,specials);
const playerRankings=buildPlayerRankings(historicalProfiles,historicalSeasons);
const {buildSeasonGrades}=require('./season-grades.cjs');
playerRankings.classicGrades=buildSeasonGrades(output,window.UHC_DATA,window.UHC_DATA.filter(s=>s.id<=36).map(s=>s.id),{classic:true,excludeMetrics:['pveDamage','enemyDamage','friendlyDamage','diamondOre','goldOre']});
playerRankings.seasonGrades=buildSeasonGrades(output,window.UHC_DATA,[damage.season,...modernReports.map(report=>report.season)]);
const {buildCombinedRankings}=require('./combined-rankings.cjs');
const objectiveReports={...(fs.existsSync('season-objectives.json')?read('season-objectives.json'):{}),...Object.fromEntries(modernReports.filter(report=>report.objectives).map(report=>[report.season,report.objectives]))};
playerRankings.combinedGrades=buildCombinedRankings(
 playerRankings.classicGrades,playerRankings.seasonGrades,output,
 objectiveReports
);
playerRankings.history=require('./ranking-history.cjs').buildRankingHistory(
 output,window.UHC_DATA,playerRankings.seasonGrades.seasons,objectiveReports
);
fs.writeFileSync('dist/player-rankings-data.js','window.UHC_PLAYER_RANKINGS = '+JSON.stringify(playerRankings)+';\n');
if(fs.existsSync('trivia-document-reference.json')&&fs.existsSync('trivia-records-reference.json')){
 const {buildTrivia}=require('./trivia-engine.cjs');
 fs.writeFileSync('dist/trivia-data.js','window.UHC_TRIVIA = '+JSON.stringify(currentNames(buildTrivia(window.UHC_DATA,output,stats,{document:read('trivia-document-reference.json'),workbook:read('trivia-records-reference.json'),legacy:read('trivia-legacy-records.json')})))+';\n');
}
for(const player of output.allPlayers)player.trivia=player.trivia.map(require('./profile-engine.cjs').formatTriviaNotation);
delete output.allPlayers;
fs.writeFileSync('dist/profiles.js','window.UHC_PROFILES = '+JSON.stringify(output)+';\n');
console.log(`Built ${output.profiles.length} eligible player profiles; ${output.deathCount} recorded deaths.`);
