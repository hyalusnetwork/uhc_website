const {sourceName,normalizeBreakdown}=require('./damage-source-names.cjs');
const confirmations=require('./damage-classifications.json');
const close=(a,b,label)=>{if(Math.abs(a-b)>1e-6)throw Error(label+': '+a+' vs '+b);};
function correctModernReport(report){
 for(const c of confirmations.filter(c=>c.season===report.season&&c.timestampUtcFrom)){
  const d=report.players[c.player]?.damage;if(!d)throw Error('Confirmed player missing: '+c.player);
  if(!(report.damageCorrectionsApplied||[]).includes(c.id)){
   const move=d.breakdown.pve.filter(e=>e.sources.includes(c.type));
   if(move.length){
    const red=c.pveRedHeartsToMove,yellow=c.pveAbsorptionHeartsToMove;
    // A confirmation transfers only the selected event, preserving other falls
    // or hazards of the same type in the player's PvE aggregate.
    for(const kind of ['red','yellow']){
     let remaining=kind==='red'?red:yellow;
     if(move.reduce((n,e)=>n+e[kind],0)+1e-7<remaining)throw Error('Confirmed damage exceeds PvE aggregate: '+c.id);
     for(const entry of move){const amount=Math.min(entry[kind],remaining);entry[kind]-=amount;remaining-=amount;}
     close(remaining,0,'Confirmed damage transfer '+kind);
    }
    d.breakdown.pvpEnvironment.push({name:sourceName(c.type,'pvpEnvironment'),red,yellow,sources:[c.type]});
    for(const kind of ['red','yellow']){const amount=kind==='red'?red:yellow;d[kind].pve-=amount;d[kind].pvpEnvironment+=amount;if(Math.abs(d[kind].pve)<1e-9)d[kind].pve=0;}
   }else{
    const existing=d.breakdown.pvpEnvironment.filter(e=>e.sources.includes(c.type));
    close(existing.reduce((n,e)=>n+e.red,0),c.expectedTotalRedHearts,'Imported confirmed damage total');
    close(existing.reduce((n,e)=>n+e.yellow,0),c.expectedTotalAbsorptionHearts,'Imported confirmed absorption total');
   }
   report.damageCorrectionsApplied=[...(report.damageCorrectionsApplied||[]),c.id];
  }
 }
 for(const record of Object.values(report.players))for(const field of ['pve','pvpEnvironment'])record.damage.breakdown[field]=normalizeBreakdown(record.damage.breakdown[field],field);
 return report;
}
module.exports={correctModernReport};
