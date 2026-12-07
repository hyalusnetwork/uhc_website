const objectiveKeys=['blazeKills','dragonDamage','endCrystals'];
const endShares={dragonDamage:6,endCrystals:4};
const baseWeights={wins:33.3,friendlyDamage:15,teamKills:15,diamondOre:18.35,goldOre:18.35};
const resourcePool=36.7;

function teamContributionWeights(available){
 const present=new Set(available);
 const weights={};
 if(present.has('wins'))weights.wins=baseWeights.wins;
 const friendly=['friendlyDamage','teamKills'].filter(key=>present.has(key));
 for(const key of friendly)weights[key]=30/friendly.length;
 const gathering=['diamondOre','goldOre','blazeKills'].filter(key=>present.has(key));
 const end=Object.keys(endShares).filter(key=>present.has(key));
 const endWeight=end.reduce((sum,key)=>sum+endShares[key],0);
 for(const key of end)weights[key]=gathering.length?endShares[key]:resourcePool*endShares[key]/endWeight;
 for(const key of gathering)weights[key]=(resourcePool-endWeight)/gathering.length;
 const total=Object.values(weights).reduce((sum,value)=>sum+value,0);
 // Entirely unavailable groups are excluded. Remaining groups fill the score.
 return Object.fromEntries(Object.entries(weights).map(([key,value])=>[key,100*value/total]));
}

module.exports={baseWeights,objectiveKeys,endShares,resourcePool,teamContributionWeights};
