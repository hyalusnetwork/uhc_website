// Current display names; original source records remain available for auditing.
const names={Frunckle101:'skarnerlover69',Lukeyvonswaggle:'Lukeyvonswaggel',pontoonman:'Pontoonman31'};
const lookup=new Map(Object.entries(names).map(([old,current])=>[old.toLowerCase(),current]));
const pattern=/\b(?:Frunckle101|Lukeyvonswaggle|pontoonman)\b/gi;
const currentName=value=>typeof value==='string'?value.replace(pattern,name=>lookup.get(name.toLowerCase())):value;
function currentNames(value){
 if(typeof value==='string')return currentName(value);
 if(Array.isArray(value))return value.map(currentNames);
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([key,item])=>[currentName(key),currentNames(item)]));
 return value;
}
module.exports={names,currentName,currentNames};
