const {buildSeasonGrades}=require('./season-grades.cjs');
const {buildCombinedRankings}=require('./combined-rankings.cjs');

function buildRankingHistory(profiles,seasons,modernSeasonIds,objectives={}){
 const snapshots=[];
 for(const season of [...seasons].sort((a,b)=>a.id-b.id)){
  if(season.id<5)continue;
  const available=seasons.filter(item=>item.id<=season.id);
  const historicalProfiles={...profiles,
   allPlayers:profiles.allPlayers.map(player=>({...player,
    history:player.history.filter(game=>game.season<=season.id)
   })).filter(player=>player.history.length),
   winnerSources:profiles.winnerSources.filter(source=>source.season<=season.id)
  };
  const classic=buildSeasonGrades(historicalProfiles,available,
   available.filter(item=>item.id<=36).map(item=>item.id),
   {classic:true,excludeMetrics:['pveDamage','enemyDamage','friendlyDamage','diamondOre','goldOre']});
  const modern=buildSeasonGrades(historicalProfiles,available,
   modernSeasonIds.filter(id=>id<=season.id));
  const reports=Object.fromEntries(Object.entries(objectives).filter(([id])=>Number(id)<=season.id));
  const rankings=buildCombinedRankings(classic,modern,historicalProfiles,reports).modes.all.players
   .filter(player=>player.games>=5&&player.grades.overall)
   .sort((a,b)=>b.grades.overall.score-a.grades.overall.score||a.name.localeCompare(b.name));
  let rank=0;
  const ranked=rankings.map((player,index)=>{
   if(!index||Math.abs(player.grades.overall.score-rankings[index-1].grades.overall.score)>1e-9)rank=index+1;
   return {rank,name:player.name,games:player.games,score:player.grades.overall.score,
    tier:player.grades.overall.grade,
    categories:Object.fromEntries(['survival','combat','team-contribution'].map(key=>[key,player.grades[key]?.score??null]))};
  });
  snapshots.push({season:season.id,eligible:rankings.length,players:ranked});
 }
 return snapshots;
}

module.exports={buildRankingHistory};
