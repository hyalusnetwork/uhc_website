const {sourceName,normalizeBreakdown}=require('./damage-source-names.cjs');
const confirmations=require('./damage-classifications.json');
const close=(a,b,label)=>{if(Math.abs(a-b)>1e-6)throw Error(label+': '+a+' vs '+b);};
function correctModernReport(report){
 for(const c of confirmations.filter(c=>c.season===report.season&&c.timestampUtcFrom)){
  const d=report.players[c.player]?.damage;if(!d)throw Error('Confirmed player missing: '+c.player);
  if(!(report.damageCorrectionsApplied||[]).includes(c.id)){
   const move=d.breakdown.pve.filter(e=>sourceName(e.name)==='Lava');
   if(move.length){
    const red=move.reduce((n,e)=>n+e.red,0),yellow=move.reduce((n,e)=>n+e.yellow,0);
    close(red,c.pveRedHeartsToMove,'Confirmed regular lava damage');close(yellow,c.pveAbsorptionHeartsToMove,'Confirmed absorption lava damage');
    d.breakdown.pve=d.breakdown.pve.filter(e=>!move.includes(e));
    d.breakdown.pvpEnvironment.push(...move);
    for(const kind of ['red','yellow']){const amount=kind==='red'?red:yellow;d[kind].pve-=amount;d[kind].pvpEnvironment+=amount;if(Math.abs(d[kind].pve)<1e-9)d[kind].pve=0;}
   }else{
    const lava=d.breakdown.pvpEnvironment.filter(e=>e.sources.includes('lava'));
    close(lava.reduce((n,e)=>n+e.red,0),c.expectedTotalRedHearts,'Imported confirmed lava total');
    close(lava.reduce((n,e)=>n+e.yellow,0),c.expectedTotalAbsorptionHearts,'Imported confirmed absorption lava total');
   }
   report.damageCorrectionsApplied=[...(report.damageCorrectionsApplied||[]),c.id];
  }
 }
 for(const record of Object.values(report.players))for(const field of ['pve','pvpEnvironment'])record.damage.breakdown[field]=normalizeBreakdown(record.damage.breakdown[field],field);
 return report;
}
module.exports={correctModernReport};
