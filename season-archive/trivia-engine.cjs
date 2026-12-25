const {isRecordedDeath}=require('./death-types.cjs');
function buildTrivia(seasons,data,stats,references){
 const players=data.allPlayers,identity=n=>data.identities[String(n||'').toLowerCase()]||n;
 const normalize=text=>String(text).replace(/\barecue\b/gi,'Happy_Guy555');
 const records=[],facts=[];
 const source={type:'ledger',label:'Current match records'};
 const addRecord=(id,title,category,value,unit,holders,detail,scope='All time',icon='diamond-sword',origin=source)=>records.push({id,title,category,value,unit,holders,detail,scope,icon,source:origin});
 const addFact=(id,title,category,text,instances=[],extra={})=>facts.push({id,title,category,text,instances,source,...extra});
 const top=(id,title,category,values,unit,detail,scope,icon)=>{const max=Math.max(0,...values.map(v=>v.value));if(max>0)addRecord(id,title,category,max,unit,values.filter(v=>v.value===max).map(({value,...v})=>v),detail,scope,icon)};
 const seasonOf=id=>seasons.find(s=>s.id===id);
 const deaths=s=>s.players.filter(p=>isRecordedDeath(p.type)&&p.seconds!=null);
 const ordered=s=>deaths(s).sort((a,b)=>a.seconds-b.seconds);
 const seasonKillers=seasons.map(s=>({season:s.id,killers:players.flatMap(p=>{const h=p.history.find(h=>h.season===s.id);return h?.kills>0?[{name:p.name,kills:h.kills}]:[]})}));
 const mostDistinctKillers=Math.max(0,...seasonKillers.map(s=>s.killers.length));
 if(mostDistinctKillers){const holders=seasonKillers.filter(s=>s.killers.length===mostDistinctKillers);addFact('most-distinct-pvp-killers','Highest number of players with a PVP kill','combat','',holders.flatMap(s=>s.killers.map(p=>({name:p.name,season:s.season,details:p.kills+' PVP kill'+(p.kills===1?'':'s')}))),{icon:'diamond-sword'});}
 const metrics=[['kills','Most PVP kills','combat','kills','PVP kills exclude Team Kills.','diamond-sword'],['wins','Most wins','victory','wins','Every winning teammate receives a win, including those who died.','apple'],['ironmen','Most Ironmen','ironman','Ironmen','Explicitly recorded Ironman awards.','armor'],['games','Most appearances','participation','games','Aliases are combined into one player identity.','helmet'],['killStreak','Longest kill streak','combat','kills','PVP kills across games played without a recorded death; deaths and other exits reset the streak.','sword'],['teamKills','Most Team Kills','combat','Team Kills','Only deaths explicitly classified Team Kill credit this record.','tnt']];
 metrics.forEach(([key,title,category,unit,detail,icon])=>top(key,title,category,players.map(p=>({name:p.name,value:p[key]})),unit,detail,'All time',icon));
 const trophyMetrics=[['first-blood','Most First Bloods','combat','seasons','golden-sword'],['final-boss','Most Times as Final Boss','combat','seasons','creeper'],['team-wipe','Most team wipes','combat','teams','tnt'],['crown','Most crown acquisitions','crown','acquisitions','crown']];
 trophyMetrics.forEach(([key,title,category,unit,icon])=>top(key,title,category,players.map(p=>({name:p.name,value:p.trophies.find(t=>t.key===key)?.count||0})),unit,'Uses current trophy definitions. Retaining the crown is not a new acquisition.','All time',icon));
 const combatCause=(p,regex)=>seasons.reduce((n,s)=>n+s.players.filter(v=>v.type==='PVP'&&identity(v.result)===p.name&&regex.test(v.death||'')).length,0);
 top('ranged','Most Ranged Kills','combat',players.map(p=>({name:p.name,value:p.history.reduce((n,h)=>n+h.ranged,0)})),'kills','PVP death messages recorded as “shot by”.','All time','bow');
 top('fall','Most fall-damage kills','combat',players.map(p=>({name:p.name,value:combatCause(p,/fell|hit the ground/i)})),'kills','PVP deaths attributed to this player whose messages contain “fell” or “hit the ground”.','All time','sword');
 top('fire','Most fire-damage kills','combat',players.map(p=>({name:p.name,value:combatCause(p,/burnt|burned|burned to|burnt to|went up in flames|swim in lava/i)})),'kills','Attributed PVP deaths with burn, flame, or lava messages. Firework shots are not counted as fire damage.','All time','lightning');
 top('season-kills','Most kills in a match','combat',players.flatMap(p=>p.history.map(h=>({name:p.name,season:h.season,value:h.kills}))), 'kills','Every tied player and match is included.','Single season','diamond-sword');
 top('season-ranged','Most Ranged Kills in a match','combat',players.flatMap(p=>p.history.map(h=>({name:p.name,season:h.season,value:h.ranged}))), 'kills','Recorded PVP shots, excluding Team Kills.','Single season','bow');
 top('season-team-kills','Most Team Kills in a match','combat',players.flatMap(p=>p.history.map(h=>({name:p.name,season:h.season,value:h.teamKills}))), 'Team Kills','Explicit Team Kill deaths in one match.','Single season','tnt');
 top('iron-field','Most players beaten for Ironman','ironman',players.flatMap(p=>p.history.filter(h=>h.iron).map(h=>({name:p.name,season:h.season,value:h.participants-1}))), 'players','All other participants in that season.','Single season','armor');
 const statTable=id=>stats.tables.find(t=>t.id===id).rows;
 const firstDeath=statTable('first-death'),firstBlood=statTable('first-blood').filter(row=>row[3]!=null);
 const parseTime=t=>t.split(':').reduce((n,x)=>n*60+Number(x),0);
 for(const [id,label,rows,timeColumn,nameColumn,category] of [['first-death','First Death',firstDeath,2,1,'survival'],['first-blood','First Blood',firstBlood,3,2,'combat']]){
  for(const [direction,prefix] of [['min','Fastest'],['max','Latest']]){const times=rows.map(r=>parseTime(r[timeColumn])),extreme=Math[direction](...times);addRecord(`${direction}-${id}`,`${prefix} ${label}`,category,extreme,'time',rows.filter(r=>parseTime(r[timeColumn])===extreme).flatMap(r=>(Array.isArray(r[nameColumn])?r[nameColumn]:[r[nameColumn]]).map(name=>({name,season:r[0]}))),'Elapsed time from the beginning of the match.','Single season',id==='first-blood'?'golden-sword':'creeper');}
 }
 addSeasonRecords(seasons,players,identity,references.timing,addRecord,addFact);
 top('most-pvp','Most PVP deaths in a season','combat',seasons.map(s=>({season:s.id,value:s.players.filter(p=>p.type==='PVP').length})),'deaths','Recorded PVP deaths, excluding Team Kills.','Season record','diamond-sword');
 top('most-pve','Most PVE deaths in a season','survival',seasons.map(s=>({season:s.id,value:s.players.filter(p=>p.type==='PVE').length})),'deaths','Recorded PVE deaths.','Season record','creeper');
 const pveTable=statTable('pve');top('pve-source','Deadliest PVE cause','survival',pveTable.map(([name,value])=>({name,value,entity:true})),'deaths','Grouped by Death Result for deaths classified PVE.','All time','creeper');
 const mobSeason=[];for(const s of seasons){const map={};s.players.filter(p=>p.type==='PVE').forEach(p=>map[p.result||'Not recorded']=(map[p.result||'Not recorded']||0)+1);Object.entries(map).forEach(([name,value])=>mobSeason.push({name,value,season:s.id,entity:true}));}
 top('pve-season','Most kills by one PVE cause in a match','survival',mobSeason,'deaths','A single recorded environment or mob cause in one season.','Single season','creeper');
 top('favorite-pair','Most repeated killer–victim pairing','combat',statTable('victims').map(([name,victim,value])=>({name,victim,value})),'kills','PVP kills by the same killer against the same victim.','All time','sword');
 const finalKillers={};statTable('final-boss').forEach(row=>finalKillers[row[3]]=(finalKillers[row[3]]||0)+1);
 top('final-killer','Most Final Boss kills','combat',Object.entries(finalKillers).map(([name,value])=>({name,value})),'kills','Credited killer of the final timed PVP victim.','All time','sword');
 top('first-damage','Most first-damage appearances','ironman',players.map(p=>({name:p.name,value:seasons.filter(s=>s.players.some(r=>identity(r.name)===p.name&&r.achievement==='First Damage')).length})),'seasons','First Damage markers explicitly recorded in the workbook.','All time','armor');
 top('first-deaths','Most First Deaths','survival',players.map(p=>({name:p.name,value:p.history.filter(h=>h.diedFirst).length})),'deaths','Earliest timed PVP/PVE/Team Kill death in the match; ties share the record.','All time','creeper');
 const streaks=(p,predicate)=>{let run=[],runs=[];for(const h of p.history){if(predicate(h))run.push(h.season);else if(run.length){runs.push(run);run=[]}}if(run.length)runs.push(run);return runs};
 top('winning-streak','Longest winning streak','victory',players.flatMap(p=>streaks(p,h=>h.win).map(ids=>({name:p.name,seasons:ids,value:ids.length}))), 'games','Consecutive games played; skipped seasons do not break the streak.','All time','apple');
 top('iron-streak','Longest Ironman streak','ironman',players.map(p=>({name:p.name,seasons:p.ironStreak,value:p.ironStreak.length})),'seasons','Consecutive scheduled seasons, using explicit Ironman awards.','All time','armor');
 top('win-drought','Longest win drought','victory',players.flatMap(p=>streaks(p,h=>!h.win).map(ids=>({name:p.name,seasons:ids,value:ids.length}))), 'games','Consecutive appearances without a team victory; includes players who have not won yet.','All time','helmet');
 top('wait-win','Most games before a first victory','victory',players.filter(p=>p.wins).map(p=>({name:p.name,season:p.history.find(h=>h.win).season,value:p.history.findIndex(h=>h.win)+1})),'games','Appearance number on which the first win happened, including that winning game.','All time','apple');
 const pairs=filter=>players.flatMap(p=>p.history.filter(h=>filter(h,p)).map(h=>({name:p.name,season:h.season})));
 const feat=(id,title,category,description,instances,icon)=>{if(instances.length)addFact(id,title,category,description,instances,{icon})};
 // Archive-wide records and uncommon feats from the Player Bios.
 const bio=data.highlights;
 top('attendance-streak','Most consecutive appearances','participation',bio.attendance,'seasons','Every scheduled season in the streak counts. Missing a season ends the run.','All time','ranking-clock');
 top('kill-seasons','Consecutive seasons with a PVP kill','combat',bio.consecutiveKills,'seasons','At least one PVP kill in each season. Skipping a season breaks the streak.','All time','sword');
 top('before-pve','Most games before a first PVE death','survival',bio.beforePve,'games','Counts appearances before the first recorded PVE death. The linked season is when the player died to PVE.','All time','creeper');
 top('match-trophies','Most trophies in a match','milestones',bio.trophies,'trophies','Counts individual trophy awards in one match, including repeat awards of the same trophy.','Single season','tier-gold');
 top('match-wipes','Most team wipes in a match','combat',bio.teamWipes,'teams',data.definitions.teamWipe,'Single season','tnt');
 if(bio.longestArrow.length){
  const [{value}]=bio.longestArrow;
  addRecord('longest-arrow','Longest recorded arrow hit','combat',value,'blocks',bio.longestArrow.map(({value,...shot})=>shot),
   'Only arrow hits with a recorded launch and a known or estimated distance are eligible. Distances are rounded to the nearest block.','All time','drawn-bow',
   {type:'shots',label:'Player Bios · Long Shot records'});
 }
 feat('multi-kill-majority','Multiple kills in most games','combat','At least two PVP kills in more than half of the player’s appearances, with a minimum of five games.',bio.multiKillMajority,'diamond-sword');
 feat('first-and-last','First Blood and Final Boss','combat','These players scored the first PVP kill and became the final PVP victim in the same match.',bio.firstAndLast,'golden-sword');
 feat('debut-ironman','Ironman on debut','ironman','Earned Ironman in the first match they played.',pairs((h,p)=>h===p.history[0]&&h.iron),'armor');
 feat('debut-survival','Survived the first two games','participation','Finished both of their first two appearances alive. The list includes the full opening run of games survived.',bio.debutSurvivors,'hardcore-heart-full');
 feat('repeat-three-peats','Multiple three-peats','victory','Won at least three games in a row on two or more separate occasions. A longer run counts once. Skipped seasons do not break a streak.',bio.repeatThreePeats,'golden-apple');
 const encounters=events=>events.filter(Boolean).map(({killer,victim,season})=>({name:killer,victim,season}));
 feat('roamer-kill','A Roamer killed before joining','combat','The Roamer had yet to join a team when the PVP kill occurred.',encounters(bio.unteamedRoamerKills),'bow');
 feat('first-spear','The first spear kill','milestones','The earliest recorded PVP kill with a spear.',encounters([bio.firstSpear]),'iron-spear');
 feat('first-wolf','The first wolf kill','milestones','The first recorded PVP kill by a tamed wolf, credited to its owner.',encounters([bio.firstPet]),'wolf-face');
 feat('iron-victory','Ironman and victory','ironman','',pairs(h=>h.iron&&h.win),'armor');
 addFact('stolen-valor','Stolen Valor','ironman','Instances where a player damages his teammate to take Ironman for himself. In Season 27, Enzo_ damaged Lukeyvonswaggle to claim Ironman.',[{name:'Enzo_',victim:'Lukeyvonswaggle',season:27}],{icon:'armor',source:{type:'user',label:'User-confirmed trivia'}});
 feat('triple','A kill, Ironman, and a win','ironman','These player-season combinations brought combat and damage avoidance together.',pairs(h=>h.iron&&h.win&&h.kills>0),'armor');
 feat('grand','The Grand Slam','crown','Win, get at least one PVP kill, earn Ironman, and acquire or retain the crown in the same match.',pairs((h,p)=>p.trophies.some(t=>t.key==='grand-slam'&&t.events.some(e=>e.season===h.season))),'crown');
 feat('iron-pve','Ironman, then a PVE death','ironman','',pairs(h=>h.iron&&h.type==='PVE'),'armor');
 feat('damage-win','First damage and still won','victory','',pairs((h,p)=>seasonOf(h.season).players.some(r=>identity(r.name)===p.name&&r.achievement==='First Damage')&&h.win),'apple');
 feat('first-win','First death, but still a winner','victory','Winning teammates count even after death.',pairs(h=>h.diedFirst&&h.win),'apple');
 feat('tk-win','Team Kills and a team victory','victory','',pairs(h=>h.teamKills>0&&h.win).map(x=>({...x,details:players.find(p=>p.name===x.name).history.find(h=>h.season===x.season).teamKills+' Team Kills'})),'tnt');
 feat('debut-win','A surviving debut victory','participation','Players who won their first recorded match and finished without a death or exit.',players.filter(p=>p.history[0].win&&!p.history[0].death&&!p.history[0].type).map(p=>({name:p.name,season:p.history[0].season})),'apple');
 feat('debut-multi','Multiple kills on debut','participation','At least two PVP kills in a first recorded appearance.',players.filter(p=>p.history[0].kills>=2).map(p=>({name:p.name,season:p.history[0].season,details:p.history[0].kills+' kills'})),'diamond-sword');
 feat('all-dead-wins','All victories earned after death','victory','',players.filter(p=>p.wins&&p.history.filter(h=>h.win).every(h=>isRecordedDeath(h.type))).map(p=>({name:p.name,details:p.wins+' wins'})),'apple');
 const runnerStreak=players.filter(p=>p.runnerUpStreak.length>=2).map(p=>({name:p.name,seasons:p.runnerUpStreak}));
 feat('last-first','From first death to a win','victory','The player died first, then won the next game they played and finished it alive. Skipped seasons do not count.',bio.firstDeathToWin,'apple');
 feat('runner-win','From runner-up to victory','victory','The player was the Final Boss, then won the next game they played and finished it alive. Skipped seasons do not count.',bio.finalBossToWin,'apple');
 feat('win-runner','From victory to runner-up','victory','The player finished a winning match alive, then was the Final Boss in the next game they played. Skipped seasons do not count.',bio.winToFinalBoss,'creeper');
 feat('win-first','From a win to first death','victory','The player finished a winning match alive, then died first in the next game they played. Skipped seasons do not count.',bio.winFirst,'creeper');
 feat('runner-streak','Consecutive Final Boss appearances','combat','',runnerStreak,'creeper');
 const zeroPve=seasons.filter(s=>!s.players.some(p=>p.type==='PVE')).map(s=>({season:s.id}));
 feat('zero-pve','No PVE deaths','survival','',zeroPve,'creeper');
 feat('pve-over-pvp','More PVE than PVP deaths','survival','',seasons.filter(s=>s.players.filter(p=>p.type==='PVE').length>s.players.filter(p=>p.type==='PVP').length).map(s=>({season:s.id})),'creeper');
 feat('last-pve','The last death was PVE','survival','The final timed death in these matches was caused by the environment. This is separate from the PVP-only Final Boss award.',seasons.flatMap(s=>{const ds=ordered(s);return ds.length?ds.filter(p=>p.seconds===ds.at(-1).seconds&&p.type==='PVE').map(p=>({name:identity(p.name),season:s.id,details:p.death})):[]}),'creeper');
 const mutual=[];for(const s of seasons){for(const a of s.players.filter(p=>['PVP','Team Kill'].includes(p.type))){const b=s.players.find(p=>identity(p.name)===identity(a.result));if(b&&identity(b.result)===identity(a.name)&&['PVP','Team Kill'].includes(b.type)&&identity(a.name).localeCompare(identity(b.name))<0)mutual.push({name:identity(a.name),other:identity(b.name),season:s.id});}}
 feat('mutual','Killed each other in one match','combat','',mutual,'sword');
 const specialLabels=[['perfect-ironman','Perfect Ironman','ironman','No damage taken for the entire match.','armor'],['overpowered','Enchanted Golden Apples','milestones','Recorded Overpowered achievements, including repeated apple events.','enchanted-apple'],['rocket-science','Rocket Science','milestones','Used fireworks with a crossbow. These advancement entries are explicitly recorded in the workbook.','rocket-science'],['the-end','The End?','milestones','Entered the End during a match. Explicit advancement records only.','ender-eye'],['lightning','Struck by lightning','milestones','Lightning encounters explicitly recorded in the match workbook.','lightning']];
 specialLabels.find(s=>s[0]==='overpowered')[1]='Overpowered';
 specialLabels.find(s=>s[0]==='overpowered')[3]='Eating an Enchanted Golden Apple grants Overpowered in the UHC data pack. These are the explicitly recorded apple events, including repeated entries.';
 top('overpowered-record','Most Overpowered advancements','milestones',players.map(p=>({name:p.name,value:p.trophies.find(t=>t.key==='overpowered')?.count||0})),'apple events','Eating an Enchanted Golden Apple grants Overpowered. Only explicit workbook entries count; repeated rows count as recorded events.','All time','enchanted-apple');
 specialLabels.forEach(([key,title,category,text,icon])=>feat(key,title,category,text,players.flatMap(p=>(p.trophies.find(t=>t.key===key)?.events||[]).map(e=>({name:p.name,season:e.season}))),icon));
 const allDeaths=seasons.flatMap(s=>ordered(s).map(p=>({name:identity(p.name),season:s.id,details:p.death})));
 addFact('death-milestones','Death milestones','milestones',`${allDeaths.length} PVP, PVE, and Team Kill deaths in the current ledger. Milestones use season order, then recorded death time; ties keep workbook order.`,allDeaths.map((event,i)=>({...event,number:i+1})).filter(e=>e.number===1||e.number%25===0));
 const firstPvp=seasons.flatMap(s=>ordered(s).filter(p=>p.type==='PVP').map(p=>({name:identity(p.result),victim:identity(p.name),season:s.id}))).slice(0,1);
 feat('first-pvp','The first PVP kill','milestones','The first recorded PVP killer and victim.',firstPvp,'sword');
 const firstRanged=seasons.flatMap(s=>ordered(s).filter(p=>p.type==='PVP'&&/shot by/i.test(p.death)).map(p=>({name:identity(p.result),victim:identity(p.name),season:s.id}))).slice(0,1);
 feat('first-shot','The first ranged PVP kill','milestones','The earliest recorded “shot by” PVP death.',firstRanged,'bow');
 feat('retained-crown','A crown kept through a match','crown','The crown holder played, survived, and retained the crown without a recorded transfer.',seasons.filter(s=>s.crown&&!s.crown.acquired&&s.players.some(p=>identity(p.name)===identity(s.crown.name)&&!p.death&&!p.type)).map(s=>({name:identity(s.crown.name),season:s.id})),'crown');
 feat('absent-crown','The crown waited at home','crown','No crown transfer was recorded while the holder sat out the season.',seasons.filter(s=>s.crown&&!s.crown.acquired&&!s.players.some(p=>identity(p.name)===identity(s.crown.name))).map(s=>({name:identity(s.crown.name),season:s.id})),'crown');
 addFact('community','How the community grew','participation',`${players.length} combined player identities across ${seasons.length} matches. ${(seasons.reduce((n,s)=>n+s.players.length,0)/seasons.length).toFixed(1)} participants per match on average.`,seasons.map(s=>({season:s.id,details:players.filter(p=>p.history[0].season===s.id).length+' debuts · '+s.players.length+' participants'})));
 const paragraphs=references.document;
 const pearlNote=paragraphs.findIndex(p=>/only players to use an ender pearl in a fight/i.test(p));
 const pearlFirst=paragraphs[pearlNote+2]?.match(/^(\S+) was the first player to do this in Season (\d+)/i);
 if(pearlNote>=0&&pearlFirst){
  const name=identity(pearlFirst[1]),season=Number(pearlFirst[2]);
  const player=players.find(p=>p.name===name);
  if(/first player to use an ender ?pearl in a fight/i.test(player?.historicalTrivia)&&player.history.some(h=>h.season===season)){
   addFact('first-combat-pearl','First Ender Pearl in combat','stories',`${name} was the first player to use an Ender Pearl in a fight, in Season ${season}.`,
    [{name,season}],{icon:'ender-pearl',source:{type:'document',label:'Historical document note',locator:`Player Bios (${name}) · UHC Trivia, paragraphs ${pearlNote+1}–${pearlNote+3}`}});
  }
 }
 const stories=[{index:208,title:'Half a heart for half an hour',seasons:[19],names:['Happy_Guy555'],icon:'armor'},{index:192,title:'A horse in the early days',seasons:[4],names:['Happy_Guy555'],icon:'helmet'},{index:17,title:'Three kills without damage',seasons:[31],names:['Enzo_'],icon:'diamond-sword'},{index:18,title:'Two kills without damage',seasons:[11],names:['monkeykilling'],icon:'sword'},{index:26,title:'Where the final battles happened',seasons:[],names:[],icon:'helmet'},{index:55,title:'A cat never tamed',seasons:[],names:[],icon:'helmet'},{index:174,title:'Wither Skeleton skull hunters',seasons:[],names:['coleam','Karova'],icon:'creeper'},{index:167,title:'The first Nether advancement',seasons:[4],names:['Enzo_'],icon:'lightning'},{index:172,title:'Return to Sender',seasons:[11],names:['Happy_Guy555'],icon:'bow'},{index:186,title:'Sniper Duel',seasons:[17],names:['Happy_Guy555'],icon:'bow'}];
 const storyPatterns={17:/^Enzo_ killed 3/,18:/^monkeykilling killed 2/,26:/final battle.*Overworld/i,55:/cat has never been tamed/i};
 stories.forEach(story=>{if(storyPatterns[story.index])story.index=paragraphs.findIndex(p=>storyPatterns[story.index].test(p));const text=paragraphs[story.index];if(!text)return;addFact('story-'+story.index,story.title,'stories',normalize(text),story.names.map(name=>({name,seasons:story.seasons})),{icon:story.icon,source:{type:'document',label:'Historical document note',locator:'UHC Trivia · paragraph '+(story.index+1)}})});
 const locationFact=facts.find(f=>f.title==='Where the final battles happened');
 if(locationFact){locationFact.title='Last deaths outside the Overworld';locationFact.text='Only twice has the last death in a season occurred outside the Overworld: Season 33 and Season 36.';locationFact.instances=[{name:'Happy_Guy555',season:33,details:'was slain by Enderman'},{name:'Enzo_',season:36,details:'was slain by Karova'}];locationFact.source={type:'user',label:'User-confirmed location trivia'};}
 // Previews and expanded lists share the same order. Group undated entries
 // last and alphabetize each group by player name, ignoring capitalization.
 const names=new Intl.Collator('en',{sensitivity:'base'});
 const start=i=>i.seasons?.[0]??i.season??Infinity;
 const end=i=>i.seasons?.at(-1)??start(i);
 const bySeasonAndName=(a,b)=>start(a)-start(b)||names.compare(a.name??'',b.name??'')||end(a)-end(b)||0;
 for(const record of records)record.holders=[...record.holders].sort(bySeasonAndName);
 for(const fact of facts)fact.instances=[...fact.instances].sort(bySeasonAndName);
 // Preserve reference tables for readers who want the original, dated wording.
 const referenceRows=references.workbook.rows.map(row=>({row:row.row,cells:row.cells.map(c=>({...c,value:normalize(c.value)}))}));
 return {records,facts,categories:[{id:'all',label:'All topics'},{id:'combat',label:'Combat'},{id:'ironman',label:'Ironman'},{id:'victory',label:'Wins & teams'},{id:'survival',label:'PVE & survival'},{id:'participation',label:'Participation'},{id:'crown',label:'The Crown'},{id:'milestones',label:'Milestones'},{id:'seasons',label:'Seasons'},{id:'stories',label:'Document stories'}],referenceRows,legacyRecords:references.legacy.map(row=>row.map(normalize)),counts:{seasons:seasons.length,players:players.length,deaths:allDeaths.length},sourceNotes:'Records and trivia use match data for all players, including those with fewer than five games. Selected feats share the Player Bios calculations. Arrow distances come from the Long Shot records. Historical document stories are preserved as reported and are not treated as new ledger measurements. The old site and UHC Records sheet inform the record categories; their historical totals are available separately below.'};
}
function addSeasonRecords(seasons,players,identity,timing,addRecord,addFact){
 const matches=[...seasons].sort((a,b)=>a.id-b.id);
 // Zero is a valid minimum when two matches took place on the same day.
 function record(id,title,rows,unit,detail,icon,extreme=Math.max,scope='Season record'){
  if(!rows.length)return;
  const value=extreme(...rows.map(r=>r.value));
  const holders=rows.filter(r=>r.value===value).map(({value,...holder})=>holder);
  addRecord(id,title,'seasons',value,unit,holders,detail,scope,icon);
 }
 const attendance=matches.map(s=>({season:s.id,value:s.players.length}));
 const debuts=matches.map(s=>({season:s.id,value:players.filter(p=>p.history[0].season===s.id).length}));
 const survivors=matches.map(s=>({season:s.id,value:s.players.filter(p=>!p.type&&!p.death).length,details:`Out of ${s.players.length} participants`}));
 record('most-players','Most participants in a match',attendance,'players','Counts everyone on the match roster, including solo players and Roamers.','helmet');
 record('fewest-players','Fewest participants in a match',attendance,'players','Counts everyone on the match roster, including solo players and Roamers.','helmet',Math.min);
 record('most-debuts','Most debutants in a match',debuts,'debutants','A debut is the first appearance of a player across all their confirmed names.','oak-sapling');
 record('most-survivors','Most players alive at the end',survivors,'players','Counts everyone still alive at the official end of the match, including players on other teams.','hardcore-heart-full');

 const durations=matches.map(s=>({season:s.id,value:s.seconds}));
 const durationRule='Match duration uses the recorded end time when available, otherwise the last recorded elimination.';
 record('longest','Longest match',durations,'time',durationRule,'ranking-clock');
 record('shortest','Shortest match',durations,'time',durationRule,'ranking-clock',Math.min);

 const gaps=[],growth=[],returning=[],years=new Map();
 const dateFormat=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
 for(const [index,match] of matches.entries()){
  const year=match.date.slice(0,4);
  if(!years.has(year))years.set(year,[]);
  years.get(year).push(match.id);
  if(!index)continue;
  const prev=matches[index-1],pair=[prev.id,match.id];
  const before=prev.players.length,after=match.players.length;
  const priorRoster=new Set(prev.players.map(p=>identity(p.name)));
  const shared=match.players.filter(p=>priorRoster.has(identity(p.name))).length;
  growth.push({seasons:pair,value:after-before,details:`${before} → ${after} players`});
  returning.push({seasons:pair,value:shared,details:`${shared===after?'All '+after:shared+' of '+after} players in S${match.id} also played in S${prev.id}.`});
  // Compare calendar dates in UTC so daylight saving never changes the day count.
  const from=Date.parse(prev.date),to=Date.parse(match.date);
  if(!Number.isFinite(from)||!Number.isFinite(to)||to<from)throw Error('Invalid match dates for seasons '+pair.join(', '));
  const days=(to-from)/86400000;
  let details=days?`${dateFormat.format(from)} – ${dateFormat.format(to)}`:dateFormat.format(from);
  if(days===0){
   const rest=Date.parse(timing?.[match.id]?.startUtc)-Date.parse(timing?.[prev.id]?.endUtc);
   details+=Number.isFinite(rest)&&rest>=0?` · About ${Math.round(rest/60000)} minutes between games`:' · Break length unknown';
  }
  gaps.push({seasons:pair,value:days,details});
 }
 const gapRule='Counts calendar days between consecutive match dates.';
 record('longest-gap','Longest time between matches',gaps,'days',gapRule,'ranking-clock',Math.max,'Season pair');
 record('shortest-gap','Shortest time between matches',gaps,'days',gapRule+' Same-day matches tie. Where available, server logs show the break between the end of one match and the start of the next.','ranking-clock',Math.min,'Season pair');
 record('most-in-year','Most matches in a calendar year',[...years].map(([year,ids])=>({year,seasons:ids,value:ids.length})),'matches','Each match counts separately, even when two were played on the same day.','book-and-quill',Math.max,'Calendar year');
 record('attendance-growth','Largest increase in attendance',growth,'players','The largest jump in roster size from one match to the next.','emerald',Math.max,'Season pair');
 record('most-returning','Largest roster overlap',returning,'players','Counts players who took part in both consecutive matches, combining confirmed aliases.','iron-chestplate',Math.max,'Season pair');

 const timelines=matches.map(s=>({
  season:s.id,
  events:s.players.filter(p=>['PVP','PVE','Team Kill'].includes(p.type)&&p.seconds!=null)
   .map(p=>({name:identity(p.name),seconds:p.seconds,message:p.death||'Death message unavailable'}))
   .sort((a,b)=>a.seconds-b.seconds||a.name.localeCompare(b.name,'en',{sensitivity:'base'}))
 }));
 // Rolling windows include the first death but exclude the exact end time.
 for(const minutes of [1,5,10]){
  const windows=[];
  for(const {season,events} of timelines){
   for(const start of new Set(events.map(e=>e.seconds))){
    const deaths=events.filter(e=>e.seconds>=start&&e.seconds<start+minutes*60);
    windows.push({season,value:deaths.length,deaths});
   }
  }
  const id=minutes===1?'deadliest-minute':`deadliest-${minutes}-minutes`;
  const title=minutes===1?'Most deaths in 1 minute':`Most deaths in ${minutes} minutes`;
  record(id,title,windows,'deaths',`Counts PVP, PVE and Team Kill deaths in any ${minutes}-minute span. Times are measured from the start of the match.`,'tnt');
 }
 const noDebuts=debuts.filter(r=>!r.value).map(({season})=>({season}));
 if(noDebuts.length)addFact('no-debuts','No first-time players','seasons','Everyone in these matches had played at least once before.',noDebuts,{icon:'helmet'});
 const noPvp=matches.filter(s=>!s.players.some(p=>p.type==='PVP')).map(s=>({season:s.id}));
 if(noPvp.length)addFact('zero-pvp','No PVP deaths','seasons','No player died to an opponent. Environmental deaths and Team Kills are counted separately.',noPvp,{icon:'diamond-sword'});
}
module.exports={buildTrivia};

