const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const audit=read('references/long-shot-audit-s38-s39.json'),shots=read('references/long-shots.json');
assert.equal(audit.seasons[38].counts.qualifyingEnemyHits,0);assert.equal(audit.seasons[38].winners.length,0);
assert(!shots.some(shot=>shot.season===38));
const season=audit.seasons[39];assert.equal(season.counts.qualifyingEnemyHits,59);assert.equal(season.counts.friendlyHitsExcluded,2);
assert.equal(season.counts.missingLaunches,0);assert.equal(season.counts.verifiedLaunches,59);
for(const hit of season.hits){assert(Math.abs(Math.hypot(...hit.launchPosition.map((value,i)=>value-hit.victimPosition[i]))-hit.distance)<1e-9);assert(hit.hitServerTick>=21870&&hit.hitServerTick<=120329);}
assert.equal(season.winners.length,1);const winner=season.winners[0];
assert.equal(winner.player,'Nickitar');assert.equal(winner.target,'Arboly');assert.equal(winner.projectile,'Arrow');
assert(Math.abs(winner.distance-66.73119214005573)<1e-9);assert.equal(winner.matchSeconds,4833.3);assert.equal(winner.gameSeconds,3291.6);
const award=shots.find(shot=>shot.season===39);assert.equal(award.player,winner.player);assert.equal(award.distance,winner.distance);
assert(shots.some(shot=>shot.season===37&&shot.player==='Enzo_'));
const window={};vm.runInNewContext(fs.readFileSync('dist/profiles.js','utf8'),{window});
for(const player of window.UHC_PROFILES.profiles){
 const events=player.trophies.find(t=>t.key==='long-shot')?.events||[];
 assert(!events.some(event=>event.season===38));
 assert.equal(events.filter(event=>event.season===39).length,Number(player.name==='Nickitar'));
}
const trophy=window.UHC_PROFILES.profiles.find(p=>p.name==='Nickitar').trophies.find(t=>t.key==='long-shot');
assert(trophy.events.some(event=>event.season===39&&event.detail.includes('Arboly')&&event.detail.includes('67 blocks')));
console.log('Passed: S38 has no Long Shot; all 59 S39 enemy hits matched to launches; Nickitar → Arboly wins at 66.731 blocks, 1:20:33.3 real elapsed; S37 preserved.');
