const triviaData=window.UHC_TRIVIA;
const triviaCollapsedSubjects=new Set();
const triviaCategoryIcons={combat:'diamond-sword',ironman:'armor',victory:'apple',survival:'creeper',participation:'helmet',crown:'crown',milestones:'enchanted-apple',seasons:'book-and-quill',stories:'book-and-quill'};

function updateTriviaGroupControls(){
 const groups=[...$('trivia-grid').querySelectorAll('.trivia-subject-group')];
 for(const group of groups){
  const collapsed=triviaCollapsedSubjects.has(group.dataset.subject);
  group.querySelector('.trivia-group-toggle').setAttribute('aria-expanded',String(!collapsed));
  group.querySelector('.trivia-group-symbol').textContent=collapsed?'+':'−';
  group.querySelector('.trivia-group-items').hidden=collapsed;
 }
 const toggle=$('trivia-toggle-all');
 toggle.disabled=!groups.length;
 toggle.textContent=groups.length&&groups.every(g=>triviaCollapsedSubjects.has(g.dataset.subject))?'Expand all':'Collapse all';
}

const triviaSeasonIds=instance=>instance.seasons||[instance.season].filter(Boolean);
function triviaSeasons(ids,paired=false){
 return `<span class="trivia-season-links">${[...new Set(ids)].sort((a,b)=>a-b).map(id=>
  `<a href="#season-${id}" aria-label="Go to season ${id}">S${id}</a>`).join(paired?'→':'')}</span>`;
}
function triviaName(instance){
 return `<span class="trivia-person">${instance.entity?escape(instance.name):statPlayer(instance.name)}</span>`;
}
function triviaHead(name){
 const profile=profileByName(name);
 const tag=profile?'a':'span';
 const link=profile?` href="${profileHref(profile.name)}"`:' role="img"';
 return `<${tag} class="trivia-head"${link} ${chartTip(name)}>${playerFace(name)}</${tag}>`;
}
function triviaHeads(instances){
 const names=[...new Set(instances.map(i=>i.name))];
 const heads=instances.some(i=>i.victim||i.other)
  ?instances.map(i=>`<span class="trivia-head-pair">${triviaHead(i.name)}${i.victim?'→':'↔'}${triviaHead(i.victim||i.other)}</span>`)
  :names.map(triviaHead);
 return `<span class="trivia-heads">${heads.join('')}</span>`;
}
function triviaInstance(instance,omitSeason){
 const {name,victim,other,details,number,year}=instance;
 const ids=omitSeason?[]:triviaSeasonIds(instance);
 return `<li class="trivia-instance">
  ${number?`<span class="trivia-milestone-number">#${number}</span>`:''}
  ${year?escape(year):''}
  ${name?triviaName(instance):''}
  ${victim||other?`<span>${victim?'→':'↔'}</span>${triviaName({name:victim||other})}`:''}
  ${ids.length?triviaSeasons(ids):''}
  ${details?`<span class="trivia-instance-detail">${escape(details)}</span>`:''}
 </li>`;
}

function triviaDetails(instances,omitSeason){
 if(!instances.length)return '';
 if(instances[0].deaths){
  return instances.map(({season,deaths})=>`
   ${instances.length>1?`<div class="trivia-death-heading">${triviaSeasons([season])} ${duration(deaths[0].seconds)} – ${duration(deaths.at(-1).seconds)}</div>`:''}
   <ol class="trivia-deaths" aria-label="Season ${season} deaths in match order">
    ${deaths.map(event=>`<li>
     <time datetime="PT${event.seconds}S">${duration(event.seconds)}</time>
     ${triviaName(event)}
     <span class="trivia-death-message">${escape(event.message)}</span>
    </li>`).join('')}
   </ol>`).join('');
 }
 if(instances.every(i=>i.season&&!i.name&&!i.details)){
  return instances.length>1?triviaSeasons(instances.map(i=>i.season)):'';
 }
 const showList=instances.length>1||instances.some(i=>i.details||i.other||i.victim||triviaSeasonIds(i).length>1);
 return showList?`<ul class="trivia-instances">${instances.map(i=>triviaInstance(i,omitSeason)).join('')}</ul>`:'';
}

const triviaSeasonQuery=/^s(?:eason)?\s*(\d+)$/;
function triviaMatchesInstance(instance,query){
 const season=query.match(triviaSeasonQuery);
 if(season)return triviaSeasonIds(instance).includes(Number(season[1]));
 if(instance.deaths?.some(event=>matchesPlayer(event.name,query)||matchesPlayer(event.message,query)))return true;
 return [instance.name,instance.victim,instance.other,instance.details,instance.year,
  ...triviaSeasonIds(instance).flatMap(id=>[`S${id}`,`Season ${id}`])]
  .some(value=>value&&matchesPlayer(value,query));
}
function triviaMatches(item,query){
 if(!query)return true;
 if(!triviaSeasonQuery.test(query)&&[item.title,item.text,item.detail,item.scope].some(value=>value&&matchesPlayer(value,query)))return true;
 return (item.holders||item.instances).some(instance=>triviaMatchesInstance(instance,query));
}

// Use one row per entry, even when the underlying list spans several seasons.
function triviaSummary(item,instances,query){
 const first=(query&&instances.find(i=>triviaMatchesInstance(i,query)))||instances[0];
 const count=instances.length;
 const ids=instances.flatMap(triviaSeasonIds);
 const singleSeason=ids.length&&new Set(ids).size===1;
 let result,preview='';
 if(item.holders){
  result=item.unit==='time'?duration(item.value):escape(`${item.value} ${item.unit}`);
  if(item.unit==='days')result=item.value===0?'Same day':item.value===1?'1 day':item.value.toLocaleString('en-US')+' days';
  if(item.scope==='Season pair'){
   const pairs=instances.slice(0,2).map(i=>triviaSeasons(i.seasons,true)).join('');
   return {result,preview:`<span class="trivia-season-pairs">${pairs}</span>${count>2?`<span class="trivia-more">+${count-2}</span>`:''}`};
  }
  if(item.scope==='Calendar year')return {result,preview:instances.map(i=>escape(i.year)).join(', ')};
 }else if(item.id==='most-distinct-pvp-killers'){
  const bySeason=new Map();
  for(const i of instances)bySeason.set(i.season,(bySeason.get(i.season)||0)+1);
  result=`${Math.max(...bySeason.values())} players`;
  return {result,preview:triviaSeasons([...bySeason.keys()]),omitSeason:singleSeason};
 }else if(!count){
  return {result:'—',preview:'Historical note'};
 }else if(!first.name){
  result=count===1?'1 season':`${count} seasons`;
 }else if(count===1){
  result=singleSeason?triviaSeasons(ids):escape(first.details||`${ids.length} games`);
 }else if(item.id==='repeat-three-peats'){
  const players=new Set(instances.map(i=>i.name)).size;
  result=players===1?'1 player':`${players} players`;
 }else{
  const unit=item.id==='death-milestones'?'milestones':new Set(instances.map(i=>i.name)).size===count?'players':'instances';
  result=`${count} ${unit}`;
 }
 if(first.name){
  const names=new Set(instances.map(i=>i.name));
  if(first.victim||first.other||names.size>1&&(item.holders||names.size<=6)){
   preview=triviaHeads(instances);
  }else{
   preview=triviaName(first);
   if(names.size>1)preview+=`<span class="trivia-more">+${names.size-1}</span>`;
   else if(item.holders&&singleSeason)preview+=triviaSeasons(ids);
  }
 }else{
  const limit=ids.length>3?2:3;
  const ordered=[...new Set([...triviaSeasonIds(first),...ids])];
  preview=triviaSeasons(ordered.slice(0,limit));
  if(ids.length>limit)preview+=`<span class="trivia-more">+${ids.length-limit}</span>`;
 }
 return {result,preview};
}

function triviaEntry(item,query){
 const instances=item.holders||item.instances;
 const {result,preview,omitSeason}=triviaSummary(item,instances,query);
 const archived=item.source.type==='document',story=item.category==='stories';
 const allTime=item.scope==='All time';
 const recordType=allTime?'All time':(item.scope==='Season pair'||item.scope==='Calendar year')?item.scope:'Single season';
 const type=item.holders||item.id==='most-distinct-pvp-killers'?recordType:story?'Story':'Trivia';
 const classes=item.holders?'trivia-record trivia-record--'+(allTime?'all-time':'season'):'trivia-fact'+(archived?' trivia-archival':'');
 const detailId='trivia-detail-'+item.id;
 const source=archived?`Historical document note · Hyalus UHC Trivia &amp; Charts.docx · ${escape(item.source.locator)}`
  :item.source.type==='shots'?escape(item.source.label)
  :item.source.type==='user'?'User-confirmed trivia':item.holders?'UHC_Data.xlsx':'';
 const copy=item.detail||item.text;
 return `<article class="trivia-entry ${classes}">
   <div class="trivia-row">
    <img class="trivia-icon${item.icon==='ranking-clock'?' trivia-clock':''}" src="${window.UHC_ICONS[item.icon||'helmet']}" alt="" width="20" height="20">
    <h3><button type="button" class="trivia-disclosure" aria-controls="${detailId}" aria-expanded="false">${escape(item.title)}</button></h3>
    <span class="trivia-type">${type}</span>
    <span class="trivia-result">${result}</span>
    <div class="trivia-preview">${preview}</div>
    <span class="trivia-chevron" aria-hidden="true"></span>
   </div>
   <div id="${detailId}" class="trivia-detail" hidden>
    <p class="trivia-detail-type">${type}</p>
    ${copy?`<p>${escape(copy)}</p>`:''}
    ${triviaDetails(instances,omitSeason)}
    ${source?`<p class="trivia-source">${source}</p>`:''}
   </div>
  </article>`;
}

function renderTrivia(){
 const query=$('trivia-search').value.trim().toLowerCase();
 const subject=$('trivia-subject').value;
 const groups=[];
 for(const {id,label} of triviaData.categories){
  if(id==='all'||(subject!=='all'&&subject!==id))continue;
  const matches=item=>item.category===id&&triviaMatches(item,query);
  const records=triviaData.records.filter(matches);
  const entries=[...records.filter(r=>r.scope==='All time'),...records.filter(r=>r.scope!=='All time'),...triviaData.facts.filter(matches)];
  if(!entries.length)continue;
  groups.push(`<section class="trivia-subject-group" data-subject="${id}" aria-label="${escape(label)}">
   <h2><button type="button" class="trivia-group-toggle" aria-controls="trivia-group-${id}" aria-expanded="true">
    <img class="trivia-category-icon" src="${window.UHC_ICONS[triviaCategoryIcons[id]]}" alt="" width="20" height="20">
    <span>${escape(label)}</span>
    <span class="trivia-column" aria-hidden="true">Type</span>
    <span class="trivia-column" aria-hidden="true">Result</span>
    <span class="trivia-column" aria-hidden="true">${id==='seasons'?'Season / year':'Player / season'}</span>
    <span class="trivia-group-symbol" aria-hidden="true">−</span>
   </button></h2>
   <div class="trivia-group-items" id="trivia-group-${id}">${entries.map(item=>triviaEntry(item,query)).join('')}</div>
  </section>`);
 }
 $('trivia-grid').innerHTML=groups.join('');
 updateTriviaGroupControls();
 $('trivia-empty').hidden=groups.length>0;
}

function initializeTrivia(){
 $('trivia-grid').addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(!button)return;
  const expanded=button.getAttribute('aria-expanded')==='true';
  if(button.classList.contains('trivia-disclosure')){
   button.setAttribute('aria-expanded',String(!expanded));
   $(button.getAttribute('aria-controls')).hidden=expanded;
   return;
  }
  const group=button.closest('.trivia-subject-group');
  if(expanded)triviaCollapsedSubjects.add(group.dataset.subject);
  else triviaCollapsedSubjects.delete(group.dataset.subject);
  updateTriviaGroupControls();
  if(expanded&&group.getBoundingClientRect().top<parseFloat(getComputedStyle(group.querySelector('h2')).top)){
   group.scrollIntoView({block:'start',behavior:'instant'});
  }
 });
 $('trivia-toggle-all').addEventListener('click',()=>{
  const groups=[...$('trivia-grid').querySelectorAll('.trivia-subject-group')];
  const expand=groups.every(g=>triviaCollapsedSubjects.has(g.dataset.subject));
  for(const {dataset} of groups){
   if(expand)triviaCollapsedSubjects.delete(dataset.subject);
   else triviaCollapsedSubjects.add(dataset.subject);
  }
  updateTriviaGroupControls();
 });
 $('trivia-subject').innerHTML=triviaData.categories.map(c=>`<option value="${c.id}">${escape(c.label)}</option>`).join('');
 function filterTrivia(){
  triviaCollapsedSubjects.clear();
  renderTrivia();
 }
 $('trivia-search').addEventListener('input',filterTrivia);
 $('trivia-subject').addEventListener('change',filterTrivia);
 $('trivia-source-notes').textContent=triviaData.sourceNotes;
 const cellValue=value=>{const text=String(value);const num=Number(text);return Number.isFinite(num)&&num>0&&num<1?duration(Math.round(num*86400)):text;};
 $('trivia-reference-sheet').innerHTML=`<div class="table-wrap"><table class="trivia-reference-table"><thead><tr><th>Source row</th><th>Original entries</th></tr></thead><tbody>${triviaData.referenceRows.map(row=>`<tr><td>${row.row}</td><td>${row.cells.map(c=>`<span><b>${escape(c.cell)}</b> ${escape(cellValue(c.value))}</span>`).join('')}</td></tr>`).join('')}</tbody></table></div>`;
 $('trivia-reference-site').innerHTML=`<div class="table-wrap"><table><thead><tr><th>Original record category</th><th>Historical wording</th></tr></thead><tbody>${triviaData.legacyRecords.filter(r=>r[0]!=='Stat').map(r=>`<tr><td>${escape(r[0])}</td><td>${escape(r[1])}</td></tr>`).join('')}</tbody></table></div>`;
}
