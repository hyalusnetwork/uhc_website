const {isRecordedDeath,isAdministrativeDeath}=require('./death-types.cjs');
// Calculations use the match ledger; bios supply explicit aliases and historical prose.
const seasonNumbers = text => {
  const match = String(text).match(/\(([^)]*)\)/); if (!match) return [];
  return [...new Set(match[1].replace(/S/gi,'').split(/[,;+]/).flatMap(part => {
    const m=part.trim().match(/^(\d+)(?:\s*[-–]\s*(\d+))?$/); if(!m)return [];
    const start=Number(m[1]),end=Number(m[2]||m[1]);return end>=start&&end-start<100?Array.from({length:end-start+1},(_,i)=>start+i):[];
  }))];
};
const pvpKillTypes=[
  {cause:'Fire',message:/^(?:was )?(?:burnt|burned|went up in flames|(?:tried to )?swim in lava|walked into (?:a )?fire|discovered the floor was lava)\b/i,icon:'lava-bucket'},
  {cause:'Fall Damage',message:/^(?:fell|hit the ground|was doomed to fall)\b/i,trophyCause:'Fall',icon:'wind-charge'},
  {cause:'Pet',message:/^was slain by (?:a )?wolf(?=\s*\(|\s*$)/i,icon:'wolf-face'},
  {cause:'Melee',message:/^was (?:slain|stabbed|pummeled) by\b/i},
  {cause:'Ranged',message:/^was (?:shot|sniped|impaled) by\b/i},
  {cause:'TNT',message:/\b(?:blew up|blown up|exploded)\b.*\bTNT\b/i}
];
function formatTriviaNotation(text){
  text=text.replace(/\([^()]*\)/g,group=>group.replace(/\bSeasons?\s+(\d[\d\s,–-]*)/g,(_,ids)=>'S'+ids.replace(/,\s*(?=\d)/g,', S')));
  return text.replace(/\(S[\dS,\s–-]+\)(?:[,;]\s*\(S[\dS,\s–-]+\))+/g,groups=>'('+[...groups.matchAll(/\(([^)]+)\)/g)].map(match=>match[1]).join(' | ')+')');
}
function buildProfiles(seasons,bios,specials){
  const names=new Map(),canonical=new Map();
  for(const bio of bios){
    const aliasText=bio.cells.find(c=>String(c.value).startsWith('Formerly Known As:'))?.value||'';
    const aliases=aliasText.replace('Formerly Known As:','').split(/,|\band\b|\n/).map(s=>s.trim()).filter(Boolean);
    const currentName=bio.name;
    const displayText=value=>String(value||'');
    const entry={name:currentName,aliases,description:displayText(bio.cells.find(c=>c.cell==='D19')?.value),historicalTrivia:displayText(bio.cells.find(c=>c.cell==='J3')?.value),documentedWins:seasonNumbers(bio.cells.find(c=>/UHC Victor/.test(c.value))?.value||'')};
    names.set(currentName,entry);for(const n of [bio.name,currentName,...aliases])canonical.set(n.toLowerCase(),currentName);
  }
  for(const [id,[name,...aliases]] of Object.entries(require('./current-player-names.cjs').people)){
    const entry=names.get(name)||{name,aliases:[],description:'',historicalTrivia:'',documentedWins:[]};
    entry.aliases=[...new Set([...aliases,...entry.aliases])].filter(alias=>alias.toLowerCase()!==name.toLowerCase());
    for(const handle of [name,...entry.aliases]){
      const key=handle.toLowerCase();
      if(canonical.has(key)&&canonical.get(key)!==name)throw Error('Conflicting identity for '+handle+' in '+id);
      canonical.set(key,name);
    }
    names.set(name,entry);
  }
  const identity=n=>canonical.get(String(n||'').toLowerCase())||n;
  const players=new Map();
  const ensure=name=>{if(!players.has(name))players.set(name,{name,aliases:names.get(name)?.aliases||[],description:names.get(name)?.description||'',historicalTrivia:names.get(name)?.historicalTrivia||'',history:[],kills:0,pveDeaths:0,pvpDeaths:0,teamKillDeaths:0,administrativeDeaths:0,otherExits:0,teamKills:0,trophies:[],trivia:[],victims:{},killers:{},teammates:{},milestones:[],killStreak:0});return players.get(name)};
  let deathNumber=0;const milestoneList=[],winnerSources=[];
  const inc=(o,k)=>o[k]=(o[k]||0)+1;
  const add=(p,key,label,season,detail,icon)=>{let t=p.trophies.find(t=>t.key===key);if(!t){t={key,label,icon,count:0,events:[]};p.trophies.push(t)}t.count++;t.events.push({season,detail})};
  const teamKey=(s,p)=>s.teamSize===1?`solo:${identity(p.name)}`:p.color&&p.color!=='Solo'?`color:${p.color}`:p.team?`name:${p.team}`:`unassigned:${identity(p.name)}`;
  const activeStreaks=new Map();
  const activeStreakSeasons=new Map();
  for(const s of [...seasons].sort((a,b)=>a.id-b.id)){
    const roster=s.players.map(p=>({...p,id:identity(p.name),key:teamKey(s,p)}));
    if(new Set(roster.map(p=>p.id)).size!==roster.length)throw Error(`Duplicate player identity in S${s.id}`);
    const groups=new Map();for(const p of roster){if(!groups.has(p.key))groups.set(p.key,[]);groups.get(p.key).push(p)};
    const deathEvents=roster.filter(p=>isRecordedDeath(p.type));
    const ordered=[...deathEvents].sort((a,b)=>(a.seconds??Infinity)-(b.seconds??Infinity));
    const pvp=ordered.filter(p=>p.type==='PVP');
    const firstTime=pvp.length?Math.min(...pvp.filter(p=>p.seconds!=null).map(p=>p.seconds)):null;
    const lastTime=pvp.length?Math.max(...pvp.filter(p=>p.seconds!=null).map(p=>p.seconds)):null;
    const survivors=roster.filter(p=>!p.death&&!p.type);
    const survivorTeams=[...new Set(survivors.map(p=>p.key))];
    let winKeys=s.winnerColor?[...new Set(roster.filter(p=>p.color===s.winnerColor).map(p=>p.key))]:survivorTeams.length===1?survivorTeams:[];
    if(s.winnerColor&&!winKeys.length)throw Error('Recorded winner is absent from S'+s.id);
    let winMethod=s.winnerColor?`Recorded result: ${s.victoryReason||'victory'}.`:winKeys.length?'Only one team has players without a recorded death.':'';
    if(!winKeys.length){winKeys=[...new Set(roster.filter(p=>names.get(p.id)?.documentedWins.includes(s.id)).map(p=>p.key))];winMethod=winKeys.length?'Winning team documented in the historical bios.':'Winner not established.';}
    winnerSources.push({season:s.id,teams:winKeys,method:winMethod});
    const killCounts={},killCauses=new Map();
    for(const victim of ordered){
      const p=ensure(victim.id);deathNumber++;
      if(deathNumber%50===0){const milestone={number:deathNumber,season:s.id,name:victim.id,detail:`${victim.death||victim.type} · ${victim.seconds==null?'time not recorded':victim.seconds+' seconds'}`};milestoneList.push(milestone);p.milestones.push(milestone);}
      if(victim.type==='PVE')p.pveDeaths++;else if(victim.type==='PVP')p.pvpDeaths++;else if(victim.type==='Team Kill'){p.teamKillDeaths++;}else if(isAdministrativeDeath(victim.type))p.administrativeDeaths++;
      const killer=identity(victim.result),killerRecord=roster.find(r=>r.id===killer);
      const deathMessage=`${victim.id} ${(victim.death||"died").replace(/^was\s+/i,'')}`;
      if(victim.type==='PVP'&&killerRecord&&killer!==victim.id){
        const kp=ensure(killer);kp.kills++;inc(kp.victims,victim.id);inc(p.killers,killer);inc(killCounts,killer);
        const cause=pvpKillTypes.find(rule=>rule.message.test(victim.death))?.cause;
        if(cause){
          if(!killCauses.has(killer))killCauses.set(killer,{});
          inc(killCauses.get(killer),cause);
        }
        const count=(activeStreaks.get(killer)||0)+1;
        activeStreaks.set(killer,count);
        const ids=activeStreakSeasons.get(killer)||[];
        if(ids.at(-1)!==s.id)ids.push(s.id);
        activeStreakSeasons.set(killer,ids);
        if(count>kp.killStreak){kp.killStreak=count;kp.killStreakRuns=[[...ids]];}
        else if(count===kp.killStreak&&!kp.killStreakRuns.some(run=>JSON.stringify(run)===JSON.stringify(ids)))kp.killStreakRuns.push([...ids]);
        if(victim.seconds!=null&&victim.seconds===firstTime&&!kp.trophies.find(t=>t.key==='first-blood')?.events.some(e=>e.season===s.id))add(kp,'first-blood','First Blood',s.id,deathMessage,'golden-sword');
      }else if(victim.type==='Team Kill'&&killerRecord&&killer!==victim.id)ensure(killer).teamKills++;
      activeStreaks.set(victim.id,0);
      activeStreakSeasons.delete(victim.id);
      if(victim.type==='PVP'&&victim.seconds!=null&&victim.seconds===lastTime)add(p,'final-boss','Final Boss',s.id,deathMessage,'creeper');
    }
    const maxKills=Math.max(0,...Object.values(killCounts));
    for(const r of roster){
      const p=ensure(r.id),win=!/^Disqualif/i.test(r.type||'')&&winKeys.includes(r.key),iron=!/^Disqualif/i.test(r.type||'')&&r.achievement==='Ironman',kills=killCounts[r.id]||0;
      const debut=p.history.length===0;
      if(winKeys.length&&!win&&!r.type&&!r.death&&(r.finalHealth!=null?r.finalHealth===20:r.finalHearts===10))p.trivia.push(`Season ${s.id}: Survived with full health, but did not win.`);
      const peers=(groups.get(r.key)||[]).filter(x=>x.id!==r.id);
      peers.forEach(x=>inc(p.teammates,x.id));
      const ranged=pvp.filter(v=>identity(v.result)===r.id&&/shot by/i.test(v.death)).length;
      const teamKills=ordered.filter(v=>v.type==='Team Kill'&&v.id!==r.id&&identity(v.result)===r.id).length;
      const lastDeathTime=ordered.filter(v=>v.seconds!=null).reduce((max,v)=>Math.max(max,v.seconds),-1);
      if(r.type==='PVE'&&r.seconds!=null&&r.seconds===lastDeathTime)p.trivia.push(`Season ${s.id}: Was the last player to die, but died from a PVE source (${r.death})${ordered.filter(v=>v.seconds===lastDeathTime).length>1?' (tied recorded time)':''}.`);
      if(win&&teamKills){const victims=ordered.filter(v=>v.type==='Team Kill'&&v.id!==r.id&&identity(v.result)===r.id).map(v=>v.id);p.trivia.push(`Season ${s.id}: Killed their teammate${victims.length===1?'':'s'} (${victims.join(', ')}) but still won.`);}
      if(win&&r.type==='Team Kill'&&identity(r.result)!==r.id)p.trivia.push(`Season ${s.id}: Was killed by their teammate ${identity(r.result)} but still earned a win.`);
      if(win&&kills>0&&peers.length>=2&&peers.every(peer=>!killCounts[peer.id]))p.trivia.push(`Season ${s.id}: Was the only player on their ${peers.length+1}-player team to get a PVP kill in a win (${kills} kill${kills===1?'':'s'}).`);
      const firstDeathTime=Math.min(...ordered.filter(v=>v.seconds!=null).map(v=>v.seconds));
      const diedFirst=deathEvents.some(v=>v.id===r.id)&&r.seconds!=null&&r.seconds===firstDeathTime;
      const runnerUp=p.trophies.some(t=>t.key==='final-boss'&&t.events.some(e=>e.season===s.id));
      const crownAtEnd=identity(s.crown?.name)===r.id;
      const crownAcquired=s.crown?.acquired&&crownAtEnd;
      const outlived=r.seconds==null&&!r.death&&!r.type?roster.length-1:deathEvents.filter(v=>v.id!==r.id&&v.seconds!=null&&r.seconds!=null&&v.seconds<r.seconds).length;
      p.history.push({season:s.id,metrics:r.metrics,date:s.date,recordedName:r.name,team:r.team||r.color||'Not recorded',color:r.color,moleFor:r.moleFor||null,joinedAt:r.joinedAt??null,roamer:!!r.roamer,kills,ranged,teamKills,diedFirst,runnerUp,win,winMethod:win?winMethod:'',iron,death:r.death,type:r.type,seconds:r.seconds,outlivedPercent:roster.length>1?Math.round(100*outlived/(roster.length-1)):0,outlivedAvailable:r.seconds!=null||(!r.death&&!r.type),participants:roster.length,crownAcquired});
      if(r.type&&!isRecordedDeath(r.type)){p.otherExits++;activeStreaks.set(r.id,0);activeStreakSeasons.delete(r.id)}
      if(win&&s.crown?.previous&&identity(s.crown.previous)===r.id&&s.crown.name&&!crownAtEnd)p.trivia.push(`Season ${s.id}: Lost the Crown to ${identity(s.crown.name)} but still won with their team.`);
      if(win)add(p,'victor','UHC Victor',s.id,r.team||r.color||'Solo','apple');
      if(iron)add(p,'ironman','Ironman',s.id,roster.filter(member=>member.achievement==='Ironman').length>1?'Shared the Ironman award.':`Last player to take damage out of ${roster.length} players.`,'armor');
      if(crownAcquired)add(p,'crown','Monarch',s.id,s.crown.method,'crown');
      if(maxKills>0&&kills===maxKills)add(p,'top-fragger','Most Kills',s.id,`${kills} PVP kills${Object.values(killCounts).filter(k=>k===maxKills).length>1?' (tied)':''}.`,'diamond-sword');
      if(ranged>=2)add(p,'sharpshooter','Sharpshooter',s.id,`${ranged} Ranged Kills.`,'bow');
      if(debut&&(kills||win||iron||crownAcquired)){
        const feats=[kills?`${kills} PVP kill${kills===1?'':'s'}`:null,win?'Victory':null,iron?'Ironman':null,crownAcquired?'acquired the Crown':null].filter(Boolean);
        add(p,'first-impression','Hot Start',s.id,'Debut achievements: '+feats.join(' · ')+'.','campfire');
      }
      if(win&&iron&&kills&&!crownAtEnd)add(p,'triple-threat','Triple Threat',s.id,'Win + at least one PVP kill + Ironman.','trident');
      if(win&&iron&&kills&&crownAtEnd)add(p,'grand-slam','Grand Slam',s.id,`Win + PVP kill + Ironman + ${crownAcquired?'earned':'retained'} the Crown.`,'diamond-block');
      const causes=killCauses.get(r.id);
      for(const {cause,trophyCause=cause,icon} of pvpKillTypes){
        const count=causes?.[cause]||0;
        if(icon&&count>=2)add(p,`multiple-${trophyCause.toLowerCase()}-kills`,trophyCause.toLowerCase()==='fire'?'Pyromaniac':`Multiple ${trophyCause} PVP Kills`,s.id,trophyCause.toLowerCase()==='fire'?`${count} PVP Kills using Burn Damage in one match.`:`${count} ${trophyCause} PVP kills in one match.`,icon);
      }
      if(causes?.Pet)p.trivia.push(`Season ${s.id}: Got ${causes.Pet===1?'a Pet PVP kill':causes.Pet+' Pet PVP kills'}.`);
      const killTypes=Object.keys(causes||{}).sort();
      if(killTypes.length>=3)p.trivia.push(`Season ${s.id}: Got PVP kills with ${killTypes.length} different kill types (${killTypes.join(', ')}).`);
      if(win&&r.achievement==='First Damage')add(p,'bounce-back','Bounce Back',s.id,'Took first damage and still won with their team.','slime-ball');
      if(win&&peers.length&&peers.every(peer=>peer.type==='PVE'))add(p,'phoenix','Phoenix',s.id,'Won after every teammate died to PVE ('+peers.map(peer=>peer.id).join(', ')+').','blaze-powder');
      for(const [key,members] of groups){if(key===r.key||members.length<2||key.startsWith('unassigned:'))continue;if(members.every(v=>v.type==='PVP'&&identity(v.result)===r.id))add(p,'team-wipe','Team Wipe',s.id,`Killed all ${members.length} members of ${members[0].team||members[0].color} (${members.map(m=>m.id).join(', ')}).`,'tnt');}
    }
  }
  for(const event of specials){
    const name=identity(event.name),p=players.get(name),game=p?.history.find(h=>h.season===event.season);if(!game)continue;
    if(event.stat==='Perfect Ironman'&&!game.win)continue;
    const labels={'Perfect Ironman':['perfect-ironman','Perfect Ironman','Won without taking damage during the match.','diamond-chestplate'],'Overpowered':['overpowered','Overpowered','Ate an Enchanted Golden Apple.','enchanted-apple'],'Struck by Lightning':['lightning','Struck by Lightning','Explicitly recorded in the workbook.','lightning'],'Rocket Science':['rocket-science','Rocket Science','Hit another player with a firework fired from a crossbow.','rocket-science'],'Firework + Crossbow':['rocket-science','Rocket Science','Hit another player with a firework fired from a crossbow.','rocket-science'],'The End?':['the-end','The End?','Entered the End during the match.','ender-eye']};
    const spec=labels[event.stat];if(spec)add(p,spec[0],spec[1],event.season,spec[2],spec[3]);
  }
  // A confirmed Dragon kill credits the whole team once, including dead teammates.
  // The season's dragon flag only enables the game mode; it does not prove a kill.
  for(const season of seasons){
    const creditedTeams=new Set(specials.filter(event=>event.season===season.id&&event.stat==='Free the End').flatMap(event=>{
      const member=season.players.find(r=>identity(r.name)===identity(event.name));
      return member?[teamKey(season,member)]:[];
    }));
    for(const event of season.bossDeaths||[]){
      if(event.id!=='ender-dragon')continue;
      const killer=season.players.find(member=>identity(member.name)===identity(event.killer));
      if(killer)creditedTeams.add(teamKey(season,killer));
    }
    for(const member of season.players){
      if(creditedTeams.has(teamKey(season,member))&&!/^Disqualif/i.test(member.type||''))add(players.get(identity(member.name)),'free-the-end','Dragonslayer',season.id,'Their team slew the Ender Dragon.','dragon-head');
    }
  }
  const appleGames=[...players.values()].flatMap(p=>p.history.map(h=>{
    const events=p.trophies.find(t=>t.key==='overpowered')?.events.filter(e=>e.season===h.season).length||0;
    return {p,season:h.season,count:Math.max(events,h.metrics?.[4]??0)};
  }));
  const mostApples=Math.max(0,...appleGames.map(g=>g.count));
  for(const {p,season,count} of appleGames){
    const isRecord=count>0&&count===mostApples;
    if(count>1||isRecord)p.trivia.push(`Season ${season}: Ate ${count} Enchanted Golden Apple${count===1?'':'s'} (Overpowered).${isRecord?' This is the single-game record.':''}`);
  }
  const topEntries=o=>{const entries=Object.entries(o).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));return entries.length?entries.filter(e=>e[1]===entries[0][1]).map(([name,count])=>({name,count})):[]};
  const teamWipes=[],winFirst=[],firstDeathToWin=[],finalBossToWin=[],winToFinalBoss=[];
  const wonAlive=game=>game.win&&!game.death&&!game.type;
  for(const p of players.values()){
    p.games=p.history.length;p.wins=p.history.filter(h=>h.win).length;p.ironmen=p.history.filter(h=>h.iron).length;p.bestKills=Math.max(0,...p.history.map(h=>h.kills));
    p.topVictims=topEntries(p.victims);p.topKillers=topEntries(p.killers);p.topTeammates=topEntries(p.teammates);
    const consecutiveRuns=predicate=>{const runs=[];let current=[];for(const s of [...seasons].sort((a,b)=>a.id-b.id)){const h=p.history.find(h=>h.season===s.id);if(h&&predicate(h))current.push(s.id);else if(current.length){runs.push(current);current=[];}}if(current.length)runs.push(current);return runs;};
    p.winRuns=[];let winRun=[];
    for(const h of [...p.history].sort((a,b)=>a.season-b.season)){if(h.win)winRun.push(h.season);else if(winRun.length){p.winRuns.push(winRun);winRun=[];}}
    if(winRun.length)p.winRuns.push(winRun);
    p.winStreak=p.winRuns.reduce((best,run)=>run.length>best.length?run:best,[]);p.ironRuns=consecutiveRuns(h=>h.iron);p.ironStreak=p.ironRuns.reduce((best,run)=>run.length>best.length?run:best,[]);
    p.runnerUpStreak=[];let runnerUpRun=[];for(const h of p.history){runnerUpRun=h.runnerUp?[...runnerUpRun,h.season]:[];if(runnerUpRun.length>p.runnerUpStreak.length)p.runnerUpStreak=[...runnerUpRun];}
    const colorCounts={};p.history.forEach(h=>inc(colorCounts,h.color||'Not recorded'));
    p.teamColors=Object.entries(colorCounts).map(([color,count])=>({color,count,percent:100*count/p.games,seasons:p.history.filter(h=>(h.color||'Not recorded')===color).map(h=>h.season)})).sort((a,b)=>b.count-a.count||a.color.localeCompare(b.color));
    p.commonColors=p.teamColors.filter(c=>c.count===p.teamColors[0].count);
    p.bestTeamKills=Math.max(0,...p.history.map(h=>h.teamKills));p.bestRangedKills=Math.max(0,...p.history.map(h=>h.ranged));
    const wonGames=p.history.filter(h=>h.win);
    if(wonGames.length&&wonGames.every(h=>!h.death&&!h.type))p.trivia.push(p.wins===1?'Was alive for their only win.':`Was alive for all ${p.wins} of their wins.`);
    if(p.wins>0&&wonGames.every(h=>isRecordedDeath(h.type)))p.trivia.push(p.wins===1?'Their only win came after they had already died.':`All ${p.wins} wins came after they had already died.`);
    if(p.runnerUpStreak.length>=2)p.trivia.push(`Was runner-up (Final Boss) in ${p.runnerUpStreak.length} consecutive games played (S${p.runnerUpStreak.join(', S')}).`);
    for(let i=1;i<p.history.length;i++){
      const prev=p.history[i-1],next=p.history[i];
      if(wonAlive(prev)&&next.diedFirst){
        winFirst.push({name:p.name,seasons:[prev.season,next.season]});
        p.trivia.push(`Won Season ${prev.season} and finished alive, then died first in their next game, Season ${next.season}.`);
      }
      if(prev.diedFirst&&wonAlive(next)){
        firstDeathToWin.push({name:p.name,seasons:[prev.season,next.season]});
        p.trivia.push(`Died first in Season ${prev.season}, then won their next game and finished alive in Season ${next.season}.`);
      }
      if(prev.runnerUp&&wonAlive(next)){
        finalBossToWin.push({name:p.name,seasons:[prev.season,next.season]});
        p.trivia.push(`Was the Final Boss in Season ${prev.season}, then won their next game and finished alive in Season ${next.season}.`);
      }
      if(wonAlive(prev)&&next.runnerUp){
        winToFinalBoss.push({name:p.name,seasons:[prev.season,next.season]});
        p.trivia.push(`Won Season ${prev.season} and finished alive, then was the Final Boss in their next game, Season ${next.season}.`);
      }
      if(prev.type==='PVE'&&next.iron)p.trivia.push(`Died to PVE in Season ${prev.season}, then earned Ironman in their next attended game, Season ${next.season}.`);
    }
    if(p.pveDeaths===1)p.trivia.push('Has only one recorded PVE death.');else if(p.pveDeaths===0)p.trivia.push('Has no recorded PVE deaths.');
    const doubleWins=p.winRuns.filter(run=>run.length===2);
    if(doubleWins.length)p.trivia.push(`Won 2 consecutive matches${doubleWins.length>1?' on '+doubleWins.length+' separate occasions':''} ${doubleWins.map(run=>'(S'+run.join(', S')+')').join(', ')}.`);
    for(const run of p.winRuns.filter(run=>run.length>=3))p.trivia.push(`Won ${run.length} consecutive matches played (S${run.join(', S')})${run.length===3?' — a three-peat':run.length===4?' — a four-peat':''}.`);
    const doubleIronmen=p.ironRuns.filter(run=>run.length===2);
    if(doubleIronmen.length)p.trivia.push(`Earned Ironman in 2 consecutive seasons${doubleIronmen.length>1?' on '+doubleIronmen.length+' separate occasions':''} ${doubleIronmen.map(run=>'(S'+run.join(', S')+')').join(', ')}.`);
    for(const run of p.ironRuns.filter(run=>run.length>=3))p.trivia.push(`Earned Ironman in ${run.length} consecutive seasons (S${run.join(', S')}).`);
    for(const m of p.milestones)p.trivia.push(`Was the ${m.number}th recorded death, in Season ${m.season}.`);
    for(const h of p.history.filter(h=>h.moleFor)){
      const season=seasons.find(s=>s.id===h.season);
      const victims=[...new Set((season?.players||[]).filter(v=>identity(v.name)!==p.name&&['PVP','Team Kill'].includes(v.type)&&identity(v.result)===p.name&&(v.color===h.moleFor||v.moleFor===h.moleFor)).map(v=>identity(v.name)))];
      if(victims.length){const names=victims.length>1?victims.slice(0,-1).join(', ')+' and '+victims.at(-1):victims[0];p.trivia.push(`Season ${h.season}: While a mole on the ${h.moleFor} team, killed ${victims.length} of their cover teammates: ${names}.`);}else p.trivia.push(`Season ${h.season}: Was a mole planted on the ${h.moleFor} team, secretly playing for ${h.team}.`);
    }
    const first=p.history[0];if(first.win)p.trivia.push(`Won their first season (Season ${first.season}).`);if(first.kills)p.trivia.push(`Made their debut in Season ${first.season} with ${first.kills} PVP kill${first.kills===1?'':'s'}.`);
    const debutSurvivals=[];
    for(const game of p.history){if(game.death||game.type)break;debutSurvivals.push(game.season);}
    if(debutSurvivals.length)p.trivia.push(`Survived their first ${debutSurvivals.length===1?'game':debutSurvivals.length+' games'} (${debutSurvivals.map(id=>'S'+id).join(', ')}).`);
    const wipesBySeason={};
    for(const {season} of p.trophies.find(t=>t.key==='team-wipe')?.events||[])inc(wipesBySeason,season);
    for(const [season,count] of Object.entries(wipesBySeason)){
      teamWipes.push({name:p.name,season:Number(season),value:count});
      if(count>=2)p.trivia.push(`Season ${season}: Wiped ${count} teams in a single match.`);
    }
    const combos=p.history.map(h=>({season:h.season,labels:p.trophies.filter(t=>t.events.some(e=>e.season===h.season)&&['first-blood','team-wipe','ironman','crown','perfect-ironman','overpowered'].includes(t.key)).map(t=>t.label)})).filter(c=>c.labels.length>=3);
    combos.forEach(c=>p.trivia.push(`Season ${c.season}: ${c.labels.join(' + ')}.`));
    p.pronouns=['Hopalot202','AdaTheLynn'].includes(p.name)?{subject:'she',possessive:'her',object:'her'}:{subject:'he',possessive:'his',object:'him'};
    const playerWording=text=>text.replace(/\bTheir\b/g,p.pronouns.possessive[0].toUpperCase()+p.pronouns.possessive.slice(1)).replace(/\btheir\b/g,p.pronouns.possessive).replace(/\bthey\b/g,p.pronouns.subject);
    p.trivia=p.trivia.map(playerWording);
    p.trophies.forEach(t=>t.events.forEach(event=>{event.detail=playerWording(event.detail)}));
    p.trophies.sort((a,b)=>b.count-a.count||a.label.localeCompare(b.label));
  }
  const allPlayers=[...players.values()];
  const unteamedRoamerKills=seasons.flatMap(season=>season.players.flatMap(victim=>{
    const killer=identity(victim.result);
    const unteamed=victim.joinedAt!=null
      ?victim.seconds!=null&&victim.seconds<victim.joinedAt
      :!victim.color&&!victim.team;
    return victim.roamer&&unteamed&&victim.type==='PVP'&&victim.death&&killer!==identity(victim.name)&&season.players.some(p=>identity(p.name)===killer)
      ?[{killer,victim:identity(victim.name),season:season.id,message:`${identity(victim.name)} ${victim.death.trim().replace(/[.!]+$/,'')}`}]:[];
  }));
  const roamerKillers=new Set(unteamedRoamerKills.map(event=>event.killer));
  for(const event of unteamedRoamerKills){
    const rarity=roamerKillers.size===1?'The only player':`One of ${roamerKillers.size} players`;
    players.get(event.killer).trivia.push(`${rarity} to kill an un-teamed Roamer (S${event.season}) (${event.message}).`);
  }
  const debutSurvivalLengths=new Map(allPlayers.map(player=>{
    const firstExit=player.history.findIndex(game=>game.death||game.type);
    return [player,firstExit<0?player.history.length:firstExit];
  }));
  for(const [player,length] of debutSurvivalLengths){
    if(length<2)continue;
    const count=[...debutSurvivalLengths.values()].filter(other=>other>=length).length;
    const rarity=count===1?`the only player to ever survive ${player.pronouns.possessive} first ${length} games`:`one of ${count} players to ever survive their first ${length} games`;
    player.trivia=player.trivia.map(text=>text.startsWith(`Survived ${player.pronouns.possessive} first ${length} games (`)?text.slice(0,-1)+` (${rarity}).`:text);
  }
  for(const player of allPlayers.filter(p=>p.killStreak>=3)){
    const runs=player.killStreakRuns.map(run=>player.history.filter(h=>h.season>=run[0]&&h.season<=run.at(-1)).map(h=>h.season));
    const labels=[...new Set(runs.map(run=>run.map(id=>'S'+id).join(', ')))];
    const rank=1+allPlayers.filter(p=>p.killStreak>player.killStreak).length;
    const tied=allPlayers.some(p=>p!==player&&p.killStreak===player.killStreak);
    const position=rank===1?'longest':['','','2nd','3rd','4th','5th'][rank]+' longest';
    const record=rank<=5?` This is ${tied?'tied for the':'the'} ${position} streak among all players.`:'';
    player.trivia.push(`Longest PVP kill streak without a death: ${player.killStreak} (${labels.join(' | ')}).${record}`);
  }
  const majorityMultiKillPlayers=allPlayers.map(player=>({player,count:player.history.filter(h=>h.kills>=2).length})).filter(({player,count})=>player.games>=5&&count>player.games/2);
  for(const {player,count} of majorityMultiKillPlayers){
    const rarity=majorityMultiKillPlayers.length===1?'The only player ever':`One of ${majorityMultiKillPlayers.length} players`;
    player.trivia.push(`${rarity} to kill multiple players in the majority of ${player.pronouns.possessive} games played (${count} ${count===1?'time':'times'} in ${player.games} ${player.games===1?'game':'games'}).`);
  }
  const perfectPlayers=allPlayers.flatMap(player=>{
    const ids=[...new Set(player.trophies.find(t=>t.key==='perfect-ironman')?.events.map(e=>e.season)||[])].sort((a,b)=>a-b);
    return ids.length?[{player,ids}]:[];
  });
  const firstPerfectSeason=Math.min(Infinity,...perfectPlayers.map(p=>p.ids[0]));
  for(const {player,ids} of perfectPlayers){
    const first=ids[0]===firstPerfectSeason;
    const suffix=perfectPlayers.length===1?'The first and only player to do so.':first?`The first of ${perfectPlayers.length} players to do so.`:`1 of ${perfectPlayers.length} players to do so.`;
    player.trivia.push(`Took no damage in a win (${ids.map(id=>'S'+id).join(', ')}). ${suffix}`);
  }

  for(const [stat,key] of [['We Need to Go Deeper','nether'],['The End?','the-end']]){
    const first=[...specials].filter(e=>e.stat===stat).sort((a,b)=>a.season-b.season)[0];
    const player=first&&players.get(identity(first.name));
    if(player?.history.some(h=>h.season===first.season))
      player.trivia.push(`Was the first recorded player to earn "${stat}" (Season ${first.season}).`);
  }

  const teamPalette=new Set(['Green','Purple','Blue','Yellow','Red','Pink','Orange','Maroon','Cyan','Navy','Black','White','Lime','Turquoise']);
  const teamSeasons=new Set(seasons.filter(s=>s.teamSize!==1).map(s=>s.id));
  for(const p of allPlayers){
    const count=new Set(p.history.filter(h=>teamSeasons.has(h.season)&&teamPalette.has(h.color)).map(h=>h.color)).size;
    if(count>=10)p.trivia.push(`Has played on ${count} of 14 team colors.`);
  }
  const weaponKills=pattern=>seasons.flatMap(s=>s.players.flatMap(v=>{
    const killer=identity(v.result),victim=identity(v.name);
    return v.type==='PVP'&&pattern.test(v.death||'')&&killer!==victim&&s.players.some(r=>identity(r.name)===killer)
      ?[{season:s.id,seconds:v.seconds,killer,victim,message:`${victim} ${v.death.trim().replace(/[.!]+$/,'')}`}]:[];
  })).sort((a,b)=>a.season-b.season||(a.seconds??Infinity)-(b.seconds??Infinity));
  const firstSpear=weaponKills(/\bspeared by\b/i)[0];
  let firstPet;
  if(firstSpear)players.get(firstSpear.killer).trivia.push(`Got the first recorded spear kill: ${firstSpear.message} (S${firstSpear.season}).`);
  for(const [cause,label] of [['Fall Damage','fall damage'],['Fire','burn damage'],['Pet','pet (wolf)']]){
    const first=weaponKills(pvpKillTypes.find(rule=>rule.cause===cause).message)[0];
    if(cause==='Pet')firstPet=first;
    if(first)players.get(first.killer).trivia.push(`Got the first recorded ${label} PVP kill: ${first.message} (S${first.season}).`);
  }
  const firstBow=weaponKills(/\bshot by\b/i)[0];
  if(firstBow)players.get(firstBow.killer).trivia.push(`Got the first recorded bow kill: ${firstBow.message} (S${firstBow.season}).`);
  const firstMelee=weaponKills(pvpKillTypes.find(rule=>rule.cause==='Melee').message).find(kill=>pvpKillTypes.find(rule=>rule.message.test(kill.message.slice(kill.victim.length+1)))?.cause==='Melee');
  if(firstMelee)players.get(firstMelee.killer).trivia.push(`Got the first recorded melee PVP kill: ${firstMelee.message} (S${firstMelee.season}).`);
  const streaks=[],runs=new Map();
  const save=(victim,run)=>{if(run?.seasons.length>=3)streaks.push({...run,victim});};
  for(const season of [...seasons].sort((a,b)=>a.id-b.id)){
    const roster=new Set(season.players.map(r=>identity(r.name)));
    for(const r of season.players){
      const victim=identity(r.name),killer=identity(r.result),run=runs.get(victim);
      if(r.type==='PVP'&&killer!==victim&&roster.has(killer)){
        if(run?.killer===killer)run.seasons.push(season.id);
        else{save(victim,run);runs.set(victim,{killer,seasons:[season.id]});}
      }else{save(victim,run);runs.delete(victim);}
    }
  }
  for(const [victim,run] of runs)save(victim,run);
  const longest=Math.max(0,...streaks.map(r=>r.seasons.length));
  for(const {victim,killer,seasons:ids} of streaks){
    const ending=` ${ids.length} times in a row (${ids.map(id=>'S'+id).join(', ')}).`;
    players.get(killer).trivia.push(`Killed ${victim}${ending}${ids.length===longest?' This is the all-time record for consecutive kills.':''}`);
    players.get(victim).trivia.push(`Was killed by ${killer}${ending}${ids.length===longest?' This is the all-time record for consecutive deaths to the same player.':''}`);
  }
  const debutIronmen=allPlayers.filter(p=>p.history[0].iron);
  for(const p of debutIronmen){
    const rarity=debutIronmen.length===1?'the only recorded player to do so':`one of ${debutIronmen.length} recorded players to do so`;
    p.trivia.push(`Earned Ironman on ${p.pronouns.possessive} debut (Season ${p.history[0].season}) (${rarity}).`);
  }
  const killInEveryWinPlayers=allPlayers.filter(p=>p.wins>=2&&p.history.filter(h=>h.win).every(h=>h.kills>0));
  for(const p of killInEveryWinPlayers)p.trivia.push(`Got at least one PVP kill in all ${p.wins} of ${p.pronouns.possessive} wins (${killInEveryWinPlayers.length===1?'the only recorded player':'one of '+killInEveryWinPlayers.length+' recorded players'} to do so, with at least two wins).`);
  const ironmanPvePlayers=allPlayers.filter(p=>p.history.some(h=>h.iron&&h.type==='PVE'));
  for(const player of ironmanPvePlayers){
    const ids=player.history.filter(h=>h.iron&&h.type==='PVE').map(h=>h.season).sort((a,b)=>a-b);
    player.trivia.push('Earned Ironman but died to PVE in the same season ('+(ironmanPvePlayers.length===1?'the only recorded player to do so':'one of '+ironmanPvePlayers.length+' recorded players to do so')+') ('+(ids.length===1?'Season':'Seasons')+' '+ids.join(', ')+').');
  }

  const pveCauses=new Map();
  for(const season of seasons)for(const death of season.players){
    const cause=String(death.result||'').trim();
    if(death.type!=='PVE'||!cause||cause.toLowerCase()==='not recorded')continue;
    const key=cause.toLowerCase();
    if(!pveCauses.has(key))pveCauses.set(key,{cause,players:new Map()});
    const victims=pveCauses.get(key).players,name=identity(death.name);
    if(!victims.has(name))victims.set(name,new Set());
    victims.get(name).add(season.id);
  }
  for(const {cause,players:victims} of pveCauses.values())if(victims.size===1){
    const [name,ids]=[...victims][0],seasons=[...ids].sort((a,b)=>a-b);
    players.get(name).trivia.push('The only recorded player to have died to '+cause+' ('+(seasons.length===1?'Season':'Seasons')+' '+seasons.join(', ')+').');
  }

  // Missing team colors in Find Your Team are distinct from late joins to known teams.
  const findYourTeamIds=new Set(seasons.filter(s=>s.mode==='Find Your Team').map(s=>s.id));
  for(const rule of [{field:'kills',label:'Got a PVP kill'},{field:'iron',label:'Earned Ironman'}]){
    const qualifying=p=>p.history.filter(h=>findYourTeamIds.has(h.season)&&(!h.color||h.color==='Not recorded')&&h[rule.field]>0);
    const total=allPlayers.reduce((sum,p)=>sum+qualifying(p).length,0);
    for(const player of allPlayers){
      const matches=qualifying(player);if(!matches.length)continue;
      player.trivia.push(rule.label+' despite having no recorded team in a Find Your Team game ('+(matches.length===1?'Season':'Seasons')+' '+matches.map(h=>h.season).join(', ')+'). This has happened '+total+' '+(total===1?'time':'times')+' in recorded game history.');
    }
  }

  const mutualKillInstances=new Set();
  const mutualKillNotes=[];
  for(const p of allPlayers){
    const mutual=new Map();
    for(const s of seasons){
      const self=s.players.find(r=>identity(r.name)===p.name);
      if(!self||!self.death||!['PVP','Team Kill'].includes(self.type))continue;
      const otherName=identity(self.result),other=s.players.find(r=>identity(r.name)===otherName);
      if(otherName===p.name||!other?.death||!['PVP','Team Kill'].includes(other.type)||identity(other.result)!==p.name)continue;
      if(!mutual.has(otherName))mutual.set(otherName,[]);mutual.get(otherName).push(s.id);mutualKillInstances.add(JSON.stringify([s.id,...[p.name,otherName].sort()]));
    }
    for(const [other,ids] of mutual){const note=`Killed ${other} and was also killed by ${other} in the same season (${ids.length===1?'Season':'Seasons'} ${ids.sort((a,b)=>a-b).join(', ')}).`;p.trivia.push(note);mutualKillNotes.push({player:p,note});}
  }
  for(const {player,note} of mutualKillNotes)player.trivia[player.trivia.indexOf(note)]+=` This has happened ${mutualKillInstances.size} ${mutualKillInstances.size===1?'time':'times'} in game history.`;
  const teamKillAndKillPlayers=allPlayers.filter(p=>p.history.some(h=>h.teamKills>0&&h.kills>0));
  for(const p of teamKillAndKillPlayers){
    const ids=p.history.filter(h=>h.teamKills>0&&h.kills>0).map(h=>h.season).sort((a,b)=>a-b);
    p.trivia.push(`Recorded both a Team Kill and a PVP kill in the same season (one of ${teamKillAndKillPlayers.length} recorded players to do so) (${ids.length===1?'Season':'Seasons'} ${ids.join(', ')}).`);
  }
  const endVisitors=allPlayers.filter(p=>p.trophies.some(t=>t.key==='the-end'));
  for(const p of endVisitors){const ids=[...new Set(p.trophies.find(t=>t.key==='the-end').events.map(e=>e.season))].sort((a,b)=>a-b);p.trivia.push(`Has traveled to the End (one of ${endVisitors.length} recorded players to do so) (${ids.length===1?'Season':'Seasons'} ${ids.join(', ')}).`);}
  const finalBossKillSeasons=new Map();
  for(const season of seasons){
    const timed=season.players.filter(v=>v.type==='PVP'&&v.seconds!=null);
    const last=Math.max(-Infinity,...timed.map(v=>v.seconds));
    for(const victim of timed.filter(v=>v.seconds===last)){
      const killer=identity(victim.result);
      if(killer===identity(victim.name)||!season.players.some(r=>identity(r.name)===killer))continue;
      if(!finalBossKillSeasons.has(killer))finalBossKillSeasons.set(killer,new Set());
      finalBossKillSeasons.get(killer).add(season.id);
    }
  }
  for(const player of allPlayers){
    for(const [verb,ids] of [
      ['Drew First Blood',new Set(player.trophies.find(t=>t.key==='first-blood')?.events.map(e=>e.season)||[])],
      ['Killed the Final Boss',finalBossKillSeasons.get(player.name)||new Set()]
    ]){
      const runs=[];let run=[];
      for(const id of [...ids].sort((a,b)=>a-b)){
        if(run.length&&id!==run.at(-1)+1){runs.push(run);run=[];}
        run.push(id);
      }
      if(run.length)runs.push(run);
      const longest=Math.max(0,...runs.map(r=>r.length));
      if(longest>=2)player.trivia.push(`${verb} in ${longest} consecutive seasons ${runs.filter(r=>r.length===longest).map(r=>'(S'+r.join(', S')+')').join(', ')}.`);
    }
  }
  const consecutiveKillRecords=[];
  for(const p of allPlayers){
    const runs=[];let run=[];
    for(const s of [...seasons].sort((a,b)=>a.id-b.id)){
      const h=p.history.find(h=>h.season===s.id);
      if(h&&h.kills>0&&(!run.length||s.id===run.at(-1)+1))run.push(s.id);
      else{if(run.length)runs.push(run);run=h&&h.kills>0?[s.id]:[];}
    }
    if(run.length)runs.push(run);
    const longest=Math.max(0,...runs.map(r=>r.length));
    if(longest>=3){const tied=runs.filter(r=>r.length===longest);const note=`Got at least one PVP kill in ${longest} consecutive seasons ${tied.map(r=>'(S'+r.join(', S')+')').join(', ')}.`;p.trivia.push(note);consecutiveKillRecords.push({player:p,longest,note,runs:tied});}
  }
  const longestConsecutiveKills=Math.max(0,...consecutiveKillRecords.map(r=>r.longest));
  const consecutiveKillHolders=consecutiveKillRecords.filter(r=>r.longest===longestConsecutiveKills);
  for(const r of consecutiveKillHolders){const others=consecutiveKillHolders.filter(h=>h!==r).map(h=>h.player.name);const suffix=others.length?` This is tied for the longest such streak in game history with ${others.join(', ')}.`:' This is the longest such streak in game history.';r.player.trivia[r.player.trivia.indexOf(r.note)]+=suffix;}
  const firstBloodFinalBossPlayers=allPlayers.flatMap(p=>{
    const firstBloodSeasons=new Set(p.trophies.find(t=>t.key==='first-blood')?.events.map(e=>e.season)||[]);
    const ids=[...new Set((p.trophies.find(t=>t.key==='final-boss')?.events||[]).filter(e=>firstBloodSeasons.has(e.season)).map(e=>e.season))].sort((a,b)=>a-b);
    return ids.length?[{player:p,seasons:ids}]:[];
  });
  for(const {player,seasons:ids} of firstBloodFinalBossPlayers)player.trivia.push(`Earned First Blood and was the Final Boss in the same season: ${ids.map(id=>'S'+id).join(', ')} (one of ${firstBloodFinalBossPlayers.length} recorded players to do so).`);
  const greenStreakEligible=allPlayers.filter(p=>p.games>1);
  const greenStreakPlayers=greenStreakEligible.flatMap(p=>{
    const runs=[];let run=[];
    for(const h of [...p.history].sort((a,b)=>a.season-b.season)){
      if(h.color==='Green')run.push(h.season);
      else{if(run.length>=2)runs.push(run);run=[];}
    }
    if(run.length>=2)runs.push(run);
    return runs.length?[{player:p,runs}]:[];
  });
  for(const {player,runs} of greenStreakPlayers)player.trivia.push(`Played on Green Team in consecutive matches attended (one of ${greenStreakPlayers.length} recorded players to do so) ${runs.map(run=>'(S'+run.join(', S')+')').join('; ')}.`);
  for(const rule of [{label:'melee death',types:['PVP','Team Kill'],clarification:' Melee deaths caused by teammates count for this record.'},{label:'PVP melee death',types:['PVP'],clarification:' Team Kills do not count for this record.'}]){
    const waits=allPlayers.flatMap(p=>{
      const history=[...p.history].sort((a,b)=>a.season-b.season),index=history.findIndex(h=>rule.types.includes(h.type)&&/\bslain by\b/i.test(h.death||''));
      return index<0?[]:[{player:p,count:index,season:history[index].season}];
    });
    const longest=Math.max(0,...waits.map(r=>r.count)),holders=waits.filter(r=>r.count===longest);
    for(const r of holders){const possessive=r.player.pronouns.possessive;r.player.trivia.push(`${holders.length>1?'Tied for the most':'Played the most'} matches before ${possessive} first ${rule.label}: ${r.count}. ${possessive[0].toUpperCase()+possessive.slice(1)} first ${rule.label} came in Season ${r.season}, on appearance ${r.count+1}.${rule.clarification}`);}
  }
  const multiKillDebuts=allPlayers.filter(p=>p.history[0]?.kills>=2);
  for(const p of multiKillDebuts)p.trivia=p.trivia.map(t=>/^Made (his|her) debut in Season /.test(t)?`${t.replace(/\.$/,'')} (one of ${multiKillDebuts.length} recorded players to earn multiple kills on debut).`:t);
  let greenAppearances=0;
  for(const s of [...seasons].sort((a,b)=>a.id-b.id)){
    const green=s.players.filter(r=>r.color==='Green');
    if(!green.length)continue;
    greenAppearances++;
    const winners=green.filter(r=>players.get(identity(r.name))?.history.some(h=>h.season===s.id&&h.win));
    if(winners.length){
      for(const r of winners)players.get(identity(r.name)).trivia.push(`Season ${s.id}: Was part of Green Team's first win. It took Green Team ${greenAppearances} matches to earn its first win, including that winning match.`);
      break;
    }
  }
  const bothTeamKillRoles=allPlayers.filter(p=>p.teamKills>0&&p.teamKillDeaths>0);
  for(const p of bothTeamKillRoles)p.trivia.push(`Has both killed a teammate and been killed by a teammate (one of ${bothTeamKillRoles.length} recorded players to do so).`);
  const firstPveWaits=allPlayers.flatMap(p=>{
    const history=[...p.history].sort((a,b)=>a.season-b.season),index=history.findIndex(h=>h.type==='PVE');
    return index<0?[]:[{player:p,count:index,season:history[index].season}];
  });
  const longestPveWait=Math.max(0,...firstPveWaits.map(r=>r.count));
  const firstPveHolders=firstPveWaits.filter(r=>r.count===longestPveWait);
  for(const r of firstPveWaits.filter(r=>r.count>=5)){
    const record=r.count===longestPveWait?` This is ${firstPveHolders.length>1?'tied for the most':'the most'} seasons before a first PVE death.`:'';
    r.player.trivia.push(`Played ${r.count} seasons before ${r.player.pronouns.possessive} first PVE death, which came in Season ${r.season}.${record}`);
  }
  const winningRecords=allPlayers.filter(p=>p.games>1&&p.wins>p.games-p.wins);
  for(const p of winningRecords){const losses=p.games-p.wins;p.trivia.push(`${winningRecords.length===1?'The only player':'One of '+winningRecords.length+' players'} with more than one recorded match to have more wins than losses (${p.wins} win${p.wins===1?'':'s'}, ${losses} loss${losses===1?'':'es'}).`);}
  const threePeatPlayers=allPlayers.filter(p=>p.winRuns.some(run=>run.length>=3));
  const repeatThreePeatPlayers=threePeatPlayers.filter(p=>p.winRuns.filter(run=>run.length>=3).length>=2);
  for(const p of threePeatPlayers)p.trivia.push(`One of ${threePeatPlayers.length} recorded players to achieve a three-peat: at least three wins in consecutive matches played. Skipped seasons do not break a winning streak.`);
  for(const p of repeatThreePeatPlayers)p.trivia.push(`One of ${repeatThreePeatPlayers.length} recorded players to achieve a three-peat multiple times (${p.winRuns.filter(run=>run.length>=3).length} separate winning streaks). A longer streak counts as one instance.`);
  const colorRuns=[];
  for(const p of allPlayers){
    let run=[];
    for(const h of [...p.history].sort((a,b)=>a.season-b.season)){
      const valid=h.color&&!['Solo','Not recorded'].includes(h.color);
      if(run.length&&(!valid||h.color!==run[0].color)){colorRuns.push({name:p.name,color:run[0].color,seasons:run.map(r=>r.season)});run=[];}
      if(valid)run.push(h);
    }
    if(run.length)colorRuns.push({name:p.name,color:run[0].color,seasons:run.map(r=>r.season)});
  }
  const longestColorRun=Math.max(0,...colorRuns.map(r=>r.seasons.length));
  const colorHolders=colorRuns.filter(r=>r.seasons.length===longestColorRun);
  const colorTied=new Set(colorHolders.map(r=>r.name)).size>1;
  for(const run of colorHolders)players.get(run.name).trivia.push(`${colorTied?'Tied for the most':'Had the most'} consecutive matches played on the same team color: ${longestColorRun} on ${run.color} (Seasons ${run.seasons.join(', ')}). Skipped seasons do not break this streak.`);
  const attendanceRuns=[];
  for(const p of allPlayers){
    const ids=[...new Set(p.history.map(h=>h.season))].sort((a,b)=>a-b);let run=[];
    for(const id of ids){if(run.length&&id!==run.at(-1)+1){attendanceRuns.push({name:p.name,seasons:run});run=[];}run.push(id);}
    if(run.length)attendanceRuns.push({name:p.name,seasons:run});
  }
  const longestAttendance=Math.max(0,...attendanceRuns.map(r=>r.seasons.length));
  const attendanceHolders=attendanceRuns.filter(r=>r.seasons.length===longestAttendance);
  const attendanceTied=new Set(attendanceHolders.map(r=>r.name)).size>1;
  for(const name of new Set(attendanceHolders.map(r=>r.name))){
    const ranges=attendanceHolders.filter(r=>r.name===name).map(r=>`Seasons ${r.seasons[0]}–${r.seasons.at(-1)}`);
    players.get(name).trivia.push(`${attendanceTied?'Tied for the most':'Played the most'} consecutive matches: ${longestAttendance} (${ranges.join('; ')}).`);
  }
  const firstKillStyles=[
    {key:'Ranged',description:'with a ranged weapon',verb:'Shot',message:pvpKillTypes.find(r=>r.cause==='Ranged').message},
    {key:'Fire',description:'from burn damage',verb:'Killed',message:pvpKillTypes.find(r=>r.cause==='Fire').message},
    {key:'Fall Damage',description:'from fall damage',verb:'Killed',message:pvpKillTypes.find(r=>r.cause==='Fall Damage').message},
    {key:'Pet',description:'with a pet',verb:'Killed',message:pvpKillTypes.find(r=>r.cause==='Pet').message},
    {key:'Spear',description:'with a spear',verb:'Speared',message:/^was speared by\b/i},
    {key:'TNT',description:'from TNT',verb:'Killed',message:pvpKillTypes.find(r=>r.cause==='TNT').message}
  ];
  const firstTypedKills=[];
  for(const p of allPlayers){
    const events=seasons.flatMap(s=>s.players.filter(v=>v.type==='PVP'&&v.death&&identity(v.result)===p.name&&identity(v.name)!==p.name&&s.players.some(r=>identity(r.name)===p.name)).map(v=>({season:s.id,victim:identity(v.name),seconds:v.seconds,death:v.death,style:firstKillStyles.find(style=>style.message.test(v.death))}))).sort((a,b)=>a.season-b.season||(a.seconds??Infinity)-(b.seconds??Infinity));
    if(!events.length)continue;
    const first=events[0],openingSeason=events.filter(e=>e.season===first.season);
    // Unknown times or mixed simultaneous types cannot establish a first-kill type.
    if(openingSeason.some(e=>e.seconds==null))continue;
    const tied=openingSeason.filter(e=>e.seconds===first.seconds);
    if(first.style&&tied.every(e=>e.style===first.style))firstTypedKills.push({player:p,season:first.season,style:first.style,victims:tied.map(e=>e.victim),deaths:tied.map(e=>e.death)});
  }
  for(const event of firstTypedKills){
    const possessive=event.player.pronouns.possessive;
    const count=firstTypedKills.filter(e=>e.style===event.style).length;
    const rarity=count===1?'The only recorded player':`One of ${count} recorded players`;
    const verb=event.style.key==='Ranged'&&!event.deaths.every(death=>/shot by/i.test(death))?'Killed':event.style.verb;
    event.player.trivia.push(`${rarity} whose first PVP kill was ${event.style.description}. ${verb} ${event.victims.join(' and ')} in Season ${event.season} for ${possessive} first kill${event.victims.length>1?'s (tied recorded time)':''}.`);
  }
  const timedKills=seasons.flatMap(s=>s.players.filter(v=>v.type==='PVP'&&v.death&&v.seconds!=null&&identity(v.result)!==identity(v.name)&&players.has(identity(v.result))).map(v=>({killer:identity(v.result),victim:identity(v.name),season:s.id,seconds:v.seconds})));
  const quickPairs=new Map();
  for(const event of timedKills.filter(event=>Number.isFinite(event.seconds))){
    if(!quickPairs.has(event.killer))quickPairs.set(event.killer,new Map());
    const bySeason=quickPairs.get(event.killer);
    if(!bySeason.has(event.season))bySeason.set(event.season,[]);
    bySeason.get(event.season).push(event.seconds);
  }
  for(const [name,bySeason] of quickPairs){
    const ids=[...bySeason].filter(([,times])=>{
      times.sort((a,b)=>a-b);
      return times.some((time,i)=>i>0&&time-times[i-1]<=10);
    }).map(([id])=>id).sort((a,b)=>a-b);
    if(ids.length)players.get(name).trivia.push(`Got two PVP kills within the span of 10 seconds (${ids.map(id=>'S'+id).join(', ')}).`);
  }
  const quickestKill=Math.min(...timedKills.map(k=>k.seconds));
  for(const season of seasons){
    if(season.teamSize===1)continue;
    const actualDeath=r=>['PVP','PVE','Team Kill'].includes(r.type)&&Number.isFinite(r.seconds);
    for(const member of season.players){
      const player=players.get(identity(member.name));
      if(member.type||member.death||!player.history.find(h=>h.season===season.id)?.win)continue;
      const team=teamKey(season,member);
      const teammates=season.players.filter(r=>r!==member&&teamKey(season,r)===team);
      const opponents=season.players.filter(r=>teamKey(season,r)!==team);
      if(!teammates.length||!teammates.every(actualDeath)||!opponents.length||!opponents.every(actualDeath))continue;
      const lastTeammateDeath=Math.max(...teammates.map(r=>r.seconds));
      const lastOpponentDeath=Math.max(...opponents.map(r=>r.seconds));
      const kills=opponents.filter(r=>r.type==='PVP'&&identity(r.result)===player.name&&r.seconds>lastTeammateDeath&&r.seconds<=lastOpponentDeath);
      if(kills.length>=2&&kills.some(r=>r.seconds===lastOpponentDeath))player.trivia.push(`Season ${season.id}: Got ${kills.length} PVP kills after ${player.pronouns.possessive} last teammate died and won the season.`);
    }
  }
  const quickestKills=timedKills.filter(k=>k.seconds===quickestKill);
  for(const event of quickestKills){
    const time=`${Math.floor(event.seconds/3600)}:${String(Math.floor(event.seconds%3600/60)).padStart(2,'0')}:${String(event.seconds%60).padStart(2,'0')}`;
    players.get(event.killer).trivia.push(`${quickestKills.length>1?'Tied for the quickest':'Made the quickest'} PVP kill in game history: killed ${event.victim} at ${time} in Season ${event.season}.`);
  }
  const firstDeaths=allPlayers.flatMap(p=>p.history.filter(h=>h.diedFirst&&h.seconds!=null).map(h=>({name:p.name,season:h.season,seconds:h.seconds})));
  const quickestFirstDeath=Math.min(...firstDeaths.map(h=>h.seconds));
  const quickestHolders=firstDeaths.filter(h=>h.seconds===quickestFirstDeath);
  for(const name of new Set(quickestHolders.map(h=>h.name))){
    const events=quickestHolders.filter(h=>h.name===name),time=`${Math.floor(quickestFirstDeath/3600)}:${String(Math.floor(quickestFirstDeath%3600/60)).padStart(2,'0')}:${String(quickestFirstDeath%60).padStart(2,'0')}`;
    players.get(name).trivia.push(`${new Set(quickestHolders.map(h=>h.name)).size>1?'Tied for the quickest':'Had the quickest'} first death in game history: ${time} into the match (${events.map(h=>'Season '+h.season).join(', ')}).`);
  }
  // Consecutive appearances for the subject, including absences between seasons.
  // Playing without a partner (including solo games) ends that partner's run.
  const teammateRuns=[];
  for(const player of allPlayers){
    let active=new Map();
    const runs=[];
    for(const game of [...player.history].sort((a,b)=>a.season-b.season)){
      const season=seasons.find(s=>s.id===game.season);
      const member=season.players.find(r=>identity(r.name)===player.name);
      const peers=season.teamSize===1?[]:season.players.filter(r=>identity(r.name)!==player.name&&teamKey(season,r)===teamKey(season,member));
      const next=new Map();
      for(const peer of peers){
        const name=identity(peer.name),run=active.get(name)||{player,name,seasons:[]};
        if(!active.has(name))runs.push(run);
        run.seasons.push(game.season);next.set(name,run);
      }
      active=next;
    }
    const longest=Math.max(0,...runs.map(run=>run.seasons.length));
    if(longest>=3)teammateRuns.push(...runs.filter(run=>run.seasons.length===longest));
  }
  const longestTeammateRun=Math.max(0,...teammateRuns.map(run=>run.seasons.length));
  for(const run of teammateRuns){
    const record=run.seasons.length===longestTeammateRun?' This is the all-time record for consecutive games with the same teammate.':'';
    run.player.trivia.push(`Teamed with ${run.name} ${run.seasons.length} times in a row (${run.seasons.map(id=>'S'+id).join(', ')}).${record}`);
  }
  const repeatRosters=new Map(), teammateResults=new Map();
  for(const s of seasons){
    if(s.teamSize===1)continue;
    const teams=new Map();
    for(const r of s.players){const key=teamKey(s,r);if(!teams.has(key))teams.set(key,[]);teams.get(key).push(r);}
    for(const members of teams.values()){
      const roster=[...new Set(members.map(r=>identity(r.name)))].sort();
      for(const name of roster){
        if(!teammateResults.has(name))teammateResults.set(name,new Map());
        const results=teammateResults.get(name);
        const won=players.get(name).history.some(h=>h.season===s.id&&h.win);
        for(const teammate of roster){
          if(teammate===name)continue;
          if(!results.has(teammate))results.set(teammate,{games:0,wins:0});
          const record=results.get(teammate);
          record.games++;
          if(won)record.wins++;
        }
      }
      if(roster.length<2||!roster.every(name=>players.get(name)?.history.some(h=>h.season===s.id&&h.win)))continue;
      const key=JSON.stringify(roster);
      if(!repeatRosters.has(key))repeatRosters.set(key,{roster,wins:[]});
      const colors=[...new Set(members.map(r=>r.color).filter(Boolean))];
      repeatRosters.get(key).wins.push({season:s.id,color:colors.length===1?colors[0]:null});
    }
  }
  for(const [name,results] of teammateResults){
    const undefeated=[...results].filter(([,r])=>r.games>=3&&r.games===r.wins)
      .sort((a,b)=>b[1].games-a[1].games||a[0].localeCompare(b[0]));
    if(undefeated.length)players.get(name).trivia.push(`Has won every season when on a team with: ${undefeated.map(([teammate,r])=>teammate+' ('+r.games+')').join(', ')}.`);
  }
  const listNames=names=>names.length<2?names[0]:names.slice(0,-1).join(', ')+' and '+names.at(-1);
  for(const {roster,wins} of repeatRosters.values()){
    if(wins.length<2)continue;
    wins.sort((a,b)=>a.season-b.season);
    const sameColors=new Map();
    for(const win of wins){if(!win.color||['Solo','Not recorded'].includes(win.color))continue;if(!sameColors.has(win.color))sameColors.set(win.color,[]);sameColors.get(win.color).push(win.season);}
    const colorNotes=[...sameColors].filter(([,ids])=>ids.length>=2).map(([color,ids])=>ids.length===wins.length?`${wins.length===2?'Both wins':'All '+wins.length+' wins'} were on the ${color} team.`:`This roster also won on the ${color} team in Seasons ${listNames(ids)}.`);
    for(const name of roster)players.get(name).trivia.push(`Won with the exact same team roster ${wins.length} times (${listNames(roster)}) in Seasons ${listNames(wins.map(w=>w.season))}.${colorNotes.length?' '+colorNotes.join(' '):''}`);
  }
  refreshTrophyTrivia(allPlayers);
  const records=[['teamKills','Has the most total Team Kills','career'],['bestTeamKills','Has the most Team Kills in a single game','teamKills'],['bestRangedKills','Has the most Ranged Kills in a single game','ranged']];
  for(const [field,label,seasonField] of records){const max=Math.max(0,...allPlayers.map(p=>p[field]));if(!max)continue;const holders=allPlayers.filter(p=>p[field]===max);for(const p of holders){const ids=seasonField==='career'?[]:p.history.filter(h=>h[seasonField]===max).map(h=>h.season);p.trivia.push(`${holders.length>1?'Tied for ':''}${holders.length>1?label.replace('Has the ','the '):label}: ${max}${ids.length?' (S'+ids.join(', S')+')':''}.`);}}
  for(const player of allPlayers)player.trivia=player.trivia.map(formatTriviaNotation);
  const profiles=[...players.values()].filter(p=>p.games>=5||p.history.filter(h=>[37,38,39].includes(h.season)).length>=2).sort((a,b)=>b.games-a.games||a.name.localeCompare(b.name));
  // Reuse the bio calculations for the record book without parsing display text.
  const highlights={
    attendance:attendanceHolders.map(r=>({...r,value:r.seasons.length})),
    consecutiveKills:consecutiveKillHolders.flatMap(r=>r.runs.map(seasons=>({name:r.player.name,seasons,value:r.longest}))),
    beforePve:firstPveHolders.map(r=>({name:r.player.name,season:r.season,value:r.count})),
    firstSpear,firstPet,unteamedRoamerKills,teamWipes,winFirst,firstDeathToWin,finalBossToWin,winToFinalBoss,
    multiKillMajority:majorityMultiKillPlayers.map(({player,count})=>({
      name:player.name,seasons:player.history.filter(h=>h.kills>=2).map(h=>h.season),details:`${count} of ${player.games} games`
    })),
    debutSurvivors:[...debutSurvivalLengths].filter(([,n])=>n>=2).map(([p,n])=>({name:p.name,seasons:p.history.slice(0,n).map(h=>h.season)})),
    firstAndLast:firstBloodFinalBossPlayers.flatMap(({player,seasons})=>seasons.map(season=>({name:player.name,season}))),
    repeatThreePeats:repeatThreePeatPlayers.flatMap(p=>p.winRuns.filter(run=>run.length>=3).map(seasons=>({name:p.name,seasons})))
  };
  return {allPlayers,profiles,highlights,identities:Object.fromEntries(canonical),recordedPlayers:players.size,deathCount:deathNumber,milestones:milestoneList,winnerSources,definitions:{rangedKills:'PVP deaths recorded as shot by. The ledger contains no sniped by messages.',runnerUp:'Only the player awarded Final Boss counts as runner-up. Their teammates do not count. Streaks require Final Boss in consecutive games played, ignoring skipped seasons; tied Final Boss awards follow the recorded-time rule.',teamColors:'Each game contributes one recorded team color. Missing colors appear as Not recorded; percentages include every game played.',recordTrivia:'Kill records compare all recorded players, including those ineligible for a full profile. Shared maximums count as ties.',wins:'Every member of the winning team counts except disqualified players. Disqualification also revokes Ironman for that match. Recorded match results take precedence. Otherwise a winner is inferred when only one recorded team has players with no recorded death or exit. Historical documented wins are used if inference is ambiguous.',kills:'Only deaths classified PVP credit a kill, using Death Result as the killer. Team kills are counted separately.',finalBoss:'Last PVP victim by recorded death time. Ties share the achievement; PVE deaths do not count.',firstBlood:'Killer of the earliest timed PVP victim. Ties share the achievement.',teamWipe:'One player kills every recorded member of an opposing team of at least two players. Teams use recorded team color, or team name when color is missing. Solo opponents are excluded.',overpowered:'Eating an Enchanted Golden Apple; awarded only from explicit special-achievement records. Repeated rows count as multiple recorded apple events.',perfectIronman:'Winning without taking damage; requires an explicit record and a recorded win, not inferred from Ironman.',milestones:'PVP, PVE, team kills, disconnects and disqualifications in season order, then recorded death time. Tied times preserve workbook row order.',outlived:'Percentage of the other participants with an earlier timed death; equal death times do not count. Players without a recorded death or exit outlive all opponents. Missing exit times remain unavailable.',aliases:'Only aliases explicitly named in the bios are combined. Match tables retain the names recorded at the time.',killStreak:'PVP kills without a recorded death, across games played. All recorded deaths and other exits reset the streak.'}};
}
function refreshTrophyTrivia(allPlayers){
  for(const p of allPlayers)p.trivia=p.trivia.filter(t=>!/^Earned \d+ troph(?:y|ies) in a single game \(S/.test(t));
  const trophyPeaks=allPlayers.map(player=>{
    const counts=new Map();
    for(const trophy of player.trophies)for(const event of trophy.events)counts.set(event.season,(counts.get(event.season)||0)+1);
    const count=Math.max(0,...counts.values());
    return {player,count,seasons:[...counts].filter(([,n])=>n===count).map(([id])=>id).sort((a,b)=>a-b)};
  });
  const trophyRecord=Math.max(0,...trophyPeaks.map(p=>p.count));
  const trophyRecordHolders=trophyPeaks.filter(p=>p.count===trophyRecord&&p.count>0);
  for(const peak of trophyPeaks){
    if(peak.count<3)continue;
    const suffix=peak.count===trophyRecord?(trophyRecordHolders.length>1?' This is tied for the all-time record for trophies earned in a single game.':' This is the all-time record for trophies earned in a single game.'):'';
    peak.player.trivia.push(`Earned ${peak.count} ${peak.count===1?'trophy':'trophies'} in a single game (${peak.seasons.map(id=>'S'+id).join(', ')}).${suffix}`);
  }
  return trophyRecordHolders.flatMap(({player,count,seasons})=>seasons.map(season=>({name:player.name,season,value:count})));
}
module.exports={buildProfiles,seasonNumbers,refreshTrophyTrivia,formatTriviaNotation};

