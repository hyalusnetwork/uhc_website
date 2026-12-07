const fs=require('fs'),vm=require('vm'),window={};vm.runInNewContext(fs.readFileSync('dist/data.js','utf8'),{window});
const {currentName,currentNames}=require('./current-player-names.cjs');
const s=window.UHC_DATA.find(s=>s.id===37),aliases={Pecus__:'Pecus'};
const rows=JSON.parse(fs.readFileSync('references/season-37-damage-events.json','utf8'));
const confirmations=JSON.parse(fs.readFileSync('damage-classifications.json','utf8'));
let skipped=false;
const events=rows.flatMap((r,i)=>{
 const name=currentName(aliases[r.victim_name]||r.victim_name);if(!s.players.some(p=>p.name===name))throw Error('Unknown '+name);
 if(!skipped&&name==='Pecus'){skipped=true;return [];}
 const t=Number(r.recording_elapsed_ms)/1000;
 const before=Number(r.health_before),after=Number(r.health_after_resolution||r.health_after_damage);
 const confirmed=confirmations.find(c=>c.season===37&&c.player===r.victim_name&&c.recordingElapsedMs===Number(r.recording_elapsed_ms));
 return [{t,name,before,after,absBefore:Number(r.absorption_before),absAfter:Number(r.absorption_after_damage),fatal:r.fatal==='true',source:r.damage_type,combat:confirmed?confirmed.category==='pvp-environment':r.attacker_is_player==='true'&&r.attacker_uuid!==r.victim_uuid,...(confirmed?{category:confirmed.category,causedBy:confirmed.causedBy}:{}),sequence:i}];
}).sort((a,b)=>a.t-b.t||a.sequence-b.sequence);
if(!skipped||events.length!==488)throw Error('Excluded damage mismatch');
const replays={37:{end:Math.max(s.seconds,...events.map(e=>e.t)),events,healing:'snapshot'}};
const wallClocks=JSON.parse(fs.readFileSync('references/real-time-s38-s39.json','utf8')).seasons;
for(const season of [38,39]){
 const replay=currentNames(JSON.parse(fs.readFileSync('references/season-'+season+'-replay.json','utf8')));
 const clock=wallClocks[season],offset=(Date.parse(replay.startUtc)-Date.parse(clock.startUtc))/1000;
 // Frozen journals retain their original origin; display the verified match clock.
 if(offset){
  replay.events=replay.events.map(event=>({...event,t:Number((event.t+offset).toFixed(6))}));
  replay.end=Number((replay.end+offset).toFixed(6));
 }
 replay.startUtc=clock.startUtc;replay.startEvidence=clock.startEvidence;
 for(const player of window.UHC_DATA.find(s=>s.id===season).players.filter(p=>p.type==='Disconnect'&&p.seconds!=null)){
  replay.events=replay.events.filter(e=>e.name!==player.name||e.t<player.seconds);
  replay.events.push({t:player.seconds,kind:'exit',name:player.name,after:0,absAfter:0,fatal:true,combat:false,source:'disconnect'});
  replay.unknownExitNames=(replay.unknownExitNames||[]).filter(name=>name!==player.name);
 }
 replay.events.sort((a,b)=>a.t-b.t);
 for(const confirmation of confirmations.filter(c=>c.season===season&&c.timestampUtcFrom)){
  const from=(Date.parse(confirmation.timestampUtcFrom)-Date.parse(clock.startUtc))/1000,to=(Date.parse(confirmation.timestampUtcTo)-Date.parse(clock.startUtc))/1000;
  const matches=replay.events.filter(e=>e.kind==='damage'&&e.name===currentName(confirmation.player)&&e.source==='minecraft:'+confirmation.type&&e.t>=from-.001&&e.t<=to+.001);
  if(matches.length!==confirmation.expectedEvents)throw Error('Confirmed modern replay event mismatch: '+confirmation.id);
  for(const event of matches){event.combat=true;event.category=confirmation.category;event.causedBy=currentName(confirmation.causedBy);}
 }
 if(replay.clock!=='wall'||replay.healing!=='logged'||replay.events.some((event,i)=>event.t<0||event.t>replay.end||(i&&event.t<replay.events[i-1].t)))throw Error('Invalid modern replay: S'+season);
 replays[season]=replay;
}
fs.writeFileSync('dist/season-replay-data.js','window.UHC_REPLAYS = '+JSON.stringify(replays)+';\n');
console.log(events.length+' replay damage events; initial Pecus hit excluded.');
