const assert=require('node:assert/strict');
const {baseWeights,objectiveKeys,endShares,teamContributionWeights}=require('./team-contribution-weights.cjs');
const near=(actual,expected)=>assert(Math.abs(actual-expected)<1e-9,`${actual} != ${expected}`);
const base=Object.keys(baseWeights);
const objectives=objectiveKeys;
for(let mask=0;mask<8;mask++){
 const active=objectives.filter((key,index)=>mask&(1<<index));
 const weights=teamContributionWeights([...base,...active]);
 near(weights.wins,33.3);
 near(weights.friendlyDamage,15);
 near(weights.teamKills,15);
 near(['diamondOre','goldOre',...active].reduce((sum,key)=>sum+weights[key],0),36.7);
 near(Object.values(weights).reduce((sum,weight)=>sum+weight,0),100);
 const endWeight=active.filter(key=>key!=='blazeKills').reduce((sum,key)=>sum+endShares[key],0);
 const gathering=['diamondOre','goldOre',...active.filter(key=>key==='blazeKills')];
 for(const key of gathering)near(weights[key],(36.7-endWeight)/gathering.length);
 for(const key of active.filter(key=>key!=='blazeKills'))near(weights[key],endShares[key]);
}
near(teamContributionWeights(base).diamondOre,18.35);
near(teamContributionWeights([...base,...objectives]).diamondOre,8.9);
near(teamContributionWeights([...base,'blazeKills']).blazeKills,36.7/3);
near(teamContributionWeights([...base,...objectives]).blazeKills,8.9);
const noOres=teamContributionWeights(['wins','friendlyDamage','teamKills',...objectives]);
near(noOres.wins,33.3);
near(noOres.friendlyDamage+noOres.teamKills,30);
near(objectives.reduce((sum,key)=>sum+noOres[key],0),36.7);
const oneFriendly=teamContributionWeights(['wins','teamKills','diamondOre','goldOre']);
near(oneFriendly.teamKills,30);
const classic=teamContributionWeights(['wins','teamKills']);
near(classic.wins,100*33.3/63.3);
near(classic.teamKills,100*30/63.3);
const keys=[...base,...objectives];
for(let mask=1;mask<(1<<keys.length);mask++){
 const weights=teamContributionWeights(keys.filter((key,index)=>mask&(1<<index)));
 near(Object.values(weights).reduce((sum,weight)=>sum+weight,0),100);
 assert(Object.values(weights).every(weight=>Number.isFinite(weight)&&weight>=0));
}
assert.deepEqual(teamContributionWeights([]),{});
console.log('Passed fixed wins/friendly-fire weights, all objective combinations, resource-pool conservation, missing groups and all metric-availability combinations.');
