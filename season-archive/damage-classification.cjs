const isPvpEnvironment=hit=>hit.category==='pvp-environment'||['on_fire','ender_pearl'].includes(hit.type);
const environmentLabel=type=>({ender_pearl:'Ender Pearl',on_fire:'Fire Damage',fall:'Falling'})[type]||type;
function applyConfirmations(heartInput,sourceInput,rawEvents,confirmations,season){
 const heartHits=heartInput.map(h=>({...h})),pveSources=sourceInput.map(h=>({...h}));
 for(const confirmation of confirmations.filter(c=>c.season===season)){
  const matches=rawEvents.filter(e=>e.victim_name===confirmation.player&&Number(e.recording_elapsed_ms)===confirmation.recordingElapsedMs&&e.damage_type==='minecraft:'+confirmation.type);
  if(matches.length!==1)throw Error('Confirmed damage event missing or ambiguous: '+JSON.stringify(confirmation));
  // Explicit PvE confirmations protect these falls from time-based inference.
  if(confirmation.category==='pve')continue;
  if(confirmation.category!=='pvp-environment')throw Error('Unsupported damage category');
  const event=matches[0],red=Number(event.health_lost),yellow=Number(event.absorption_consumed);
  const aggregate=heartHits.find(h=>h.target===confirmation.player&&h.type===confirmation.type&&!h.category&&(!h.attacker||h.attacker===h.target));
  if(!aggregate||aggregate.red+1e-7<red||aggregate.yellow+1e-7<yellow)throw Error('Confirmed event exceeds damage aggregate');
  aggregate.red=Math.max(0,aggregate.red-red);aggregate.yellow=Math.max(0,aggregate.yellow-yellow);
  heartHits.push({...aggregate,red,yellow,category:confirmation.category,recordingElapsedMs:confirmation.recordingElapsedMs,causedBy:confirmation.causedBy});
  if(red>0){
   const source=pveSources.find(h=>h.player===confirmation.player&&h.type===confirmation.type&&!h.category);
   if(!source||source.hearts+1e-7<red/2)throw Error('Confirmed event exceeds source aggregate');
   source.hearts=Math.max(0,source.hearts-red/2);
   pveSources.push({...source,hearts:red/2,category:confirmation.category,recordingElapsedMs:confirmation.recordingElapsedMs,causedBy:confirmation.causedBy});
  }
 }
 return {heartHits,pveSources};
}
module.exports={isPvpEnvironment,environmentLabel,applyConfirmations};
