const names={fall:'Falling','fall damage':'Falling',falling:'Falling',stalagmite:'Stalagmite',magic:'Magic',freeze:'Freezing',freezing:'Freezing',in_wall:'Suffocation',suffocation:'Suffocation',drown:'Drowning',drowning:'Drowning',outside_border:'World Border','world border':'World Border',sweet_berry_bush:'Sweet Berry Bush','sweet berry bush':'Sweet Berry Bush',lava:'Lava',on_fire:'Fire Damage','fire damage':'Fire Damage',fire:'Fire Damage',ender_pearl:'Ender Pearl','ender pearl':'Ender Pearl'};
function sourceName(name,field='pve'){
 const canonical=names[String(name).replace(/^minecraft:/,'').toLowerCase()]||name;
 return field==='pvpEnvironment'&&canonical==='Lava'?'Fire Damage':canonical;
}
function normalizeBreakdown(entries,field){
 const groups=new Map();
 for(const entry of entries){
  const name=sourceName(entry.name,field);
  if(!groups.has(name))groups.set(name,{name,red:0,yellow:0,sources:[]});
  const group=groups.get(name);group.red+=entry.red;group.yellow+=entry.yellow;
  group.sources=[...new Set([...group.sources,...entry.sources])].sort();
 }
 return [...groups.values()].filter(e=>e.red+e.yellow>1e-9).sort((a,b)=>(b.red+b.yellow)-(a.red+a.yellow)||a.name.localeCompare(b.name));
}
module.exports={sourceName,normalizeBreakdown};
