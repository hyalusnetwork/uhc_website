const fs = require('node:fs');
const {currentName,currentNames}=require('./current-player-names.cjs');
const raw = JSON.parse(fs.readFileSync('../workbook-extracted.json', 'utf8').replace(/^\uFEFF/, ''));
const survivorHearts = currentNames(require('./references/survivor-hearts.json'));
const confirmedSettings = require('./references/season-settings.json');
const modernReports=fs.readdirSync('.').filter(name=>/^season-\d+-report\.json$/.test(name)).map(name=>currentNames(JSON.parse(fs.readFileSync(name,'utf8'))));
const rows = s => raw[s - 1].rows.slice(1).map(r => Object.fromEntries(r.cells.map(c => [c.cell.replace(/\d/g, ''), currentName(c.value)]))).filter(r => r.A);
const namedRows = s => {
  if(!raw[s-1])return [];
  const headings=Object.fromEntries(raw[s-1].rows[0].cells.map(c=>[c.cell.replace(/\d/g,''),c.value]));
  return rows(s).map(row=>Object.fromEntries(Object.entries(row).map(([column,value])=>[headings[column],value])));
};
const teamJoins=namedRows(5).map(r=>({season:Number(r.Season),name:r.Player,color:r['Team Joined'],seconds:r.Time==null?null:Math.round(Number(r.Time)*86400)}));
const first = new Map();
const metricLabels=['Diamond Ore','Gold Ore','Potions Drank','Golden Apples','Enchant. Apples','Ender Pearls'];
const players = namedRows(1).filter(r=>r['Player Name']).map(row => {
  const [A,B,C,D,E,F,G,H,I,J]=['Season','Player Name','Death Type','Death Message','Death Result','Death Time','Team Color','Team Name','First Damage/Ironman','Mole For'].map(key=>row[key]);
  const r={A,B,C,D,E,F,G,H,I,J};
  const metrics=metricLabels.map(key=>row[key]==null||String(row[key]).trim()===''?null:Number(row[key]));
  if(metrics.some(v=>v!==null&&(!Number.isInteger(v)||v<0)))throw Error('Invalid activity counts: '+A+' '+B);
  const season = Number(r.A);
  // Season 30: the Jokers' self-inflicted TNT death is PVE, not a Team Kill.
  if(season===30&&r.B===currentName('Lukeyvonswaggel')&&r.C==='Team Kill'&&r.E===r.B){
    r.C='PVE';r.D='blew up';r.E='TNT';
  }
  if (!first.has(r.B)) first.set(r.B, season);
  return {season, metrics, name:r.B, type:r.C, death:r.D, result:r.E, seconds:r.F == null ? null : Math.round(Number(r.F)*86400), color:r.G, team:r.H, achievement:r.I, moleFor:r.J||null, debut:first.get(r.B)===season};
});
const crowns = rows(3);
const seasons = namedRows(2).map(r => {
  const id = Number(r.Season), roster=players.filter(p=>p.season===id);
  if(new Set(roster.map(p=>p.name)).size!==roster.length)throw Error('Duplicate player identity in season '+id);
  const c = crowns.find(c=>Number(c.A.replace('Season ',''))===id);
  const crown = c ? {name:c.C || c.B, method:c.D, previous:c.B, acquired:!!c.C} : null;
  const mode=r.Gamemode,hasRoamers=Number(r['Roamer(s)']||0)>0,joins=new Map();
  for(const event of teamJoins.filter(e=>e.season===id)){
    const player=roster.find(p=>p.name.toLowerCase()===String(event.name).toLowerCase());
    if(!player||player.color!==event.color||event.seconds==null||!Number.isFinite(event.seconds)||event.seconds<0)throw Error(`Invalid team-joining event: S${id} ${event.name}`);
    if(mode!=='Find Your Team'&&!hasRoamers)throw Error(`Team join without Find Your Team or roamer flag: S${id}`);
    if(player.seconds!=null&&event.seconds>player.seconds)throw Error(`Team join after recorded exit: S${id} ${player.name}`);
    player.joinedAt=event.seconds;player.roamer=mode!=='Find Your Team'&&hasRoamers;
    const key=JSON.stringify([event.color,event.seconds]);
    if(!joins.has(key))joins.set(key,{color:event.color,team:player.team||event.color,seconds:event.seconds,names:[],kind:player.roamer?'roamer':'join'});
    if(!joins.get(key).names.includes(player.name))joins.get(key).names.push(player.name);
  }
  const events=[...joins.values()].sort((a,b)=>a.seconds-b.seconds);
  const formed=new Set();for(const event of events){if(mode==='Find Your Team'&&!formed.has(event.color)&&event.names.length>1)event.kind='formed';formed.add(event.color);}
  const version=r.Version;
  const recordedSeconds=r['Match Time']==null?null:Math.round(Number(r['Match Time'])*86400);
  const winnerColor=r['Winning Team']||null;
  if(winnerColor&&!roster.some(player=>player.color===winnerColor))throw Error('Recorded winner is absent from S'+id);
  if(recordedSeconds!=null&&(!Number.isFinite(recordedSeconds)||recordedSeconds<Math.max(0,...roster.map(p=>p.seconds||0))))throw Error('Invalid recorded match time for S'+id);
  const report=modernReports.find(report=>report.season===id);
  if(report)for(const player of roster){const detail=report.players[player.name];if(!detail)throw Error('Missing modern report player: '+player.name);if(detail.finalHearts!=null&&!player.type&&!player.death)player.finalHearts=detail.finalHearts;if(detail.roamer)player.roamer=true;}
  return {id,date:new Date(Date.UTC(1899,11,30)+Number(r.Date)*86400000).toISOString().slice(0,10),teamSize:Number(r['Team Size']),mode,hasRoamers,dragon:Number(r['Ender Dragon'])===1,version:id===22&&String(version)==='1.1'?'1.10':version,seconds:recordedSeconds??Math.max(0,...roster.map(p=>p.seconds||0)),players:roster,crown,teamJoins:events,...(winnerColor?{winnerColor,victoryReason:r['Victory Reason']||'Recorded victory',recordedEnd:true}:{}),...(report?{notes:report.notes||['Results stop at the recorded dragon victory. Later play is excluded.','Nonzero mining totals for players alive at victory are unavailable. Team names were not recorded.']}:{} )};
});
for(const report of modernReports){
 if(!report.bossDeaths?.length)continue;
 const season=seasons.find(season=>season.id===report.season);
 if(!season||new Set(report.bossDeaths.map(event=>event.id)).size!==report.bossDeaths.length)throw Error('Invalid boss death events for S'+report.season);
 for(const event of report.bossDeaths){
  if(!event.id||!event.name||!Number.isInteger(event.seconds)||event.seconds<0||event.seconds>season.seconds||!season.players.some(player=>player.name===event.killer))throw Error('Invalid boss death event for S'+report.season);
 }
 season.bossDeaths=report.bossDeaths;
}
for(const season of seasons){
 Object.assign(season,confirmedSettings[season.id]||{});
 const replayFile=`references/season-${season.id}-replay.json`;
 if(!fs.existsSync(replayFile))continue;
 const replay=currentNames(JSON.parse(fs.readFileSync(replayFile,'utf8')));
 if(replay.healing!=='logged')continue;
 // The table's half-heart display rounds up; trivia needs the exact logged health.
 const health=new Map(season.players.map(player=>[player.name,20]));
 for(const event of replay.events)if(event.t<=replay.end&&['damage','heal'].includes(event.kind)&&health.has(event.name))health.set(event.name,event.after);
 for(const player of season.players)if(!player.type&&!player.death)player.finalHealth=health.get(player.name);
}
if(teamJoins.some(e=>!seasons.some(s=>s.id===e.season)))throw Error('Team-joining event references an unknown season');
if(!seasons.length||new Set(seasons.map(s=>s.id)).size!==seasons.length||players.some(p=>!seasons.some(s=>s.id===p.season))) throw Error('Source reconciliation failed: missing or duplicate season metadata');
for (const [id, heartsByPlayer] of Object.entries(survivorHearts)) {
  const season = seasons.find(season => season.id === Number(id));
  if (!season) throw Error(`Survivor hearts reference an unknown season: S${id}`);
  for (const [name, hearts] of Object.entries(heartsByPlayer)) {
    const player = season.players.find(player => player.name === name);
    if (!player || player.type || player.death || !(hearts > 0) || !Number.isInteger(hearts * 2)) {
      throw Error(`Invalid survivor hearts: S${id} ${name} (${hearts})`);
    }
    player.finalHearts = hearts;
  }
}
fs.writeFileSync('dist/data.js', 'window.UHC_DATA = '+JSON.stringify(seasons)+';\n');
console.log(`Imported ${seasons.length} seasons and ${players.length} participant records.`);
console.log(`Imported ${teamJoins.length} player joins in ${seasons.reduce((n,s)=>n+s.teamJoins.length,0)} team events; ${seasons.filter(s=>s.hasRoamers).length} seasons with roamers.`);
if(fs.existsSync('../bios-extracted.json')) require('./prepare-profiles.cjs');
