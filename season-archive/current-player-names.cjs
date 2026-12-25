// Stable archive IDs. The first name is current, all remaining names are aliases.
const people=require('./player-identities.json');
const lookup=new Map(),names={};
for(const [id,handles] of Object.entries(people)){
 const [current,...aliases]=handles;
 if(!current)throw Error('Missing current name for '+id);
 for(const name of handles){
  if(!/^\w+$/.test(name)||lookup.has(name.toLowerCase()))throw Error('Invalid or duplicate handle '+name+' for '+id);
  lookup.set(name.toLowerCase(),current);
 }
 for(const old of aliases)names[old]=current;
}
const pattern=new RegExp('\\b(?:'+Object.keys(names).join('|')+')\\b','gi');
function currentName(value){
 if(typeof value!=='string')return value;
 return lookup.get(value.toLowerCase())||value.replace(pattern,name=>lookup.get(name.toLowerCase()));
}
function currentNames(value){
 if(typeof value==='string')return currentName(value);
 if(Array.isArray(value))return value.map(currentNames);
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([key,item])=>[currentName(key),currentNames(item)]));
 return value;
}
module.exports={people,names,currentName,currentNames};
