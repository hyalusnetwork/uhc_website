(() => {
let replays=window.UHC_REPLAYS||{};
const states=new Map(),reduced=matchMedia('(prefers-reduced-motion: reduce)');
let frame=0,last=0,lastPaint=0;
const slowWindows=new Map(),slowBoundaries=new Map();
const replayIds=window.UHC_REPLAYS?Object.keys(window.UHC_REPLAYS):document.querySelector('template[data-bundle="season-replay"]').dataset.seasons.split(',');
function prepareReplays(){
 replays=window.UHC_REPLAYS;
 for(const [id,data] of Object.entries(replays)){
  const spans=data.events.filter(e=>e.fatal||e.combat).map(e=>[Math.max(0,e.t-(e.fatal?45:15)),Math.min(data.end,e.t+15)]).sort((a,b)=>a[0]-b[0]),merged=[];
  for(const span of spans){const prior=merged.at(-1);if(prior&&span[0]<=prior[1])prior[1]=Math.max(prior[1],span[1]);else merged.push([...span]);}
  slowWindows.set(Number(id),merged);
  slowBoundaries.set(Number(id),merged.flat());
 }
}
if(window.UHC_REPLAYS)prepareReplays();
function speedAt(id,time){return (slowWindows.get(id)||[]).some(([start,end])=>time>=start&&time<end)?30:300;}
function advance(id,time,seconds,speed){
 const end=replays[id].end;if(speed!=='variable')return Math.min(end,time+seconds*Number(speed));
 // Consume wall time at each boundary so fast playback cannot skip a slow window.
 while(seconds>1e-9&&time<end){const rate=speedAt(id,time),boundary=(slowBoundaries.get(id)||[]).find(t=>t>time+1e-7)??end,next=Math.min(boundary,end),cost=(next-time)/rate;
 if(seconds<cost){time+=seconds*rate;break;}time=next;seconds-=cost;
 }return Math.min(end,time);
}

function hearts(health,absorption=0,nonwinner=false){
 const red=Math.max(0,health/2),yellow=Math.max(0,absorption/2),capacity=Math.max(10,Math.ceil(red));
 function cell(value,icon){return '<span class="replay-heart"><img src="'+window.UHC_ICONS['hardcore-container']+'" alt=""><span style="width:'+Math.min(100,Math.max(0,value*100))+'%"><img src="'+window.UHC_ICONS[icon]+'" alt=""></span></span>'}
 return '<span class="replay-hearts'+(nonwinner?' replay-hearts--nonwinner':'')+'" role="img" aria-label="'+red.toFixed(2)+' hearts'+(yellow?' and '+yellow.toFixed(2)+' absorption hearts':'')+'" title="'+red.toFixed(2)+' hearts'+(yellow?' + '+yellow.toFixed(2)+' absorption':'')+'">'+Array.from({length:capacity},(_,i)=>cell(red-i,'hardcore-heart-full')).join('')+(yellow?'<span class="replay-absorption">'+Array.from({length:Math.ceil(yellow)},(_,i)=>cell(yellow-i,'absorption-heart')).join('')+'</span>':'')+'</span>';
}
function bossbar(boss,state){
 if(state.dead)return 'was slain by '+escape(boss.killer);
 const remaining=Math.max(0,state.health/2),maximum=boss.maxHealth/2,label=Number(remaining.toFixed(1))+' / '+maximum+' hearts';
 return '<div class="replay-boss-health"><div class="replay-bossbar" role="progressbar" aria-label="'+escape(boss.name)+' health" aria-valuemin="0" aria-valuemax="'+maximum+'" aria-valuenow="'+remaining+'"><span style="width:'+Math.min(100,100*state.health/boss.maxHealth)+'%"></span></div><span class="replay-boss-label">'+label+'</span>'+'</div>';
}
function controls(id){
return '<section class="season-replay-controls" id="season-replay-controls-'+id+'" data-replay-controls="'+id+'"><div class="season-replay-slide"><div class="season-replay-tools"><button type="button" data-replay-action="toggle" data-replay-id="'+id+'">Play</button><label><span class="sr-only">Playback speed</span><span class="ore-select-bevel"><select aria-label="Playback speed" data-replay-speed="'+id+'">'+['variable',60,90,150,300].map(n=>'<option value="'+n+'"'+(n==='variable'?' selected':'')+'>'+(n==='variable'?'Variable':n+'×')+'</option>').join('')+'</select></span></label><label><span class="sr-only">Row order</span><span class="ore-select-bevel"><select aria-label="Row order" data-replay-order="'+id+'"><option value="deaths">Move on death</option><option value="teams">Keep teams together</option><option value="health">Health</option></select></span></label><button type="button" data-replay-action="next" data-replay-id="'+id+'">Next event</button><label class="season-replay-seek"><span class="sr-only">Match time</span><input aria-label="Match time" type="range" min="0" max="'+(replays[id]?.end??seasons.find(s=>s.id===id).seconds)+'" step="any" value="0" data-replay-seek="'+id+'"></label><span class="season-replay-status sr-only" aria-live="polite"></span></div></div></section>';
}
function snapshot(id,t){
 const s=seasons.find(s=>s.id===id),data=replays[id],players=new Map(s.players.map(p=>[p.name,{health:20,abs:0,dead:false,time:null,observed:null,absToken:null}]));
 for(const boss of data.bosses||[])players.set(boss.id,{health:boss.maxHealth,abs:0,dead:false,time:null,observed:null});
 for(const e of data.events){
  if(e.t>t)break;const p=players.get(e.name);if(!p||p.dead)continue;
  if(e.kind==='heal')p.health=e.after;
  else if(e.kind==='absorption'){p.abs=Math.max(p.abs,e.amount);p.absToken=e.token;}
  else if(e.kind==='absorption-expire'){if(p.absToken===e.token){p.abs=0;p.absToken=null;}}
  else{p.health=e.after;p.abs=e.absAfter;if(e.fatal){p.dead=true;p.time=e.t;p.health=0;p.abs=0;}}
  p.observed=e.t;
 }
 // S37 has final ledger snapshots; modern games retain their logged heals and absorption.
 if(t>=data.end){
  if(data.healing==='snapshot')for(const p of s.players){if(p.finalHearts!=null){players.get(p.name).health=p.finalHearts*2;players.get(p.name).abs=0;}}
  for(const name of data.unknownExitNames||[]){const player=players.get(name);if(player){player.dead=true;player.unknownTime=true;player.health=0;player.abs=0;}}
 }
 return players;
}
function paint(st,animate=true){
 const card=document.getElementById('season-'+st.id);if(!card?.isConnected){st.playing=false;return;}
 const model=snapshot(st.id,st.time),data=replays[st.id];

 const teamSort=(a,b)=>(a.team||a.color||'None').localeCompare(b.team||b.color||'None')||a.name.localeCompare(b.name);
 const sorted=[...st.season.players,...(data.bosses||[]).map(boss=>({...boss,name:boss.id,displayName:boss.name,boss:true,team:'Ender Dragon'}))].sort((a,b)=>{
 const x=model.get(a.name),y=model.get(b.name);
 if(st.order==='teams')return teamSort(a,b);
 if(x.dead!==y.dead)return x.dead?-1:1;
 if(x.dead)return (x.time??Infinity)-(y.time??Infinity)||teamSort(a,b);
 if(st.time>=data.end&&!a.boss&&!b.boss){const result=Number(seasonWinningSurvivor(st.season,a))-Number(seasonWinningSurvivor(st.season,b));if(result)return result;}
 return (st.order==='health'?x.health+x.abs-y.health-y.abs:0)||teamSort(a,b);
 });
 const orderKey=sorted.map(p=>p.name).join('|'),changed=st.orderKey!==orderKey;
 const before=changed?new Map([...st.rows].map(([n,r])=>[n,r.getBoundingClientRect().top])):new Map();
 if(changed)for(const row of st.rows.values())row.querySelectorAll(".replay-cell-content").forEach(cell=>cell.getAnimations().forEach(animation=>animation.cancel()));
 st.orderKey=orderKey;
 for(const p of sorted){const row=st.rows.get(p.name),state=model.get(p.name),death=row.querySelector('.season-result'),elapsed=row.querySelector('.elapsed .replay-cell-content');
 const markup=p.boss?bossbar({...p,name:p.displayName},state):state.dead?escape(p.death||'Died'):hearts(state.health,state.abs,st.time>=data.end&&!seasonWinningSurvivor(st.season,p));
 if(death.innerHTML!==markup)death.innerHTML=markup;
 elapsed.textContent=state.dead&&!state.unknownTime?duration(data.clock==='wall'?Math.round(state.time):p.seconds??Math.floor(state.time)):'';
 row.querySelector('.mobile-season-time').textContent=elapsed.textContent;
 row.classList.toggle('replay-dead',state.dead);
 row.querySelectorAll('.season-award-icon').forEach(icon=>{icon.hidden=icon.alt==='Ironman'?st.time<data.end:icon.alt==='First Damage'?st.time<(data.events.find(e=>e.name===p.name)?.t??Infinity):false;});
 row.querySelectorAll('.crown').forEach(c=>c.hidden=st.time<data.end);
 if(changed)st.body.append(row);
 }
 if(changed&&animate&&!reduced.matches)for(const [name,row] of st.rows){const delta=before.get(name)-row.getBoundingClientRect().top;if(Math.abs(delta)>1)row.querySelectorAll(':scope > td > .replay-cell-content').forEach(cell=>cell.animate([{transform:'translateY('+delta+'px)'},{transform:'translateY(0)'}],{duration:250,easing:'ease-out'}));}
 card.querySelector('.time-box strong').textContent=duration(data.clock==='wall'?Math.round(st.time):Math.floor(st.time));card.querySelector('.time-box small').textContent='MATCH TIME';
 const panel=card.querySelector('.season-replay-controls');
 panel.querySelector('[data-replay-seek]').value=st.time;
 panel.querySelector('[data-replay-action="toggle"]').textContent=st.playing?'Pause':st.time>=data.end?'Replay':'Play';
 const label=st.time>=data.end?'Match complete':st.playing?'Playing':'Paused';
 if(panel.querySelector('.season-replay-status').textContent!==label)panel.querySelector('.season-replay-status').textContent=label;
}
function init(id){
 const old=states.get(id);if(old)return old;
 const card=document.getElementById('season-'+id),season=seasons.find(s=>s.id===id),body=card.querySelector('tbody');
 card.style.setProperty('--replay-row-height',Math.min(...[...body.rows].map(row=>row.getBoundingClientRect().height).filter(height=>height>0))+'px');
 const saved=body.innerHTML,rows=new Map([...body.rows].map(row=>[row.dataset.bossDeath||row.querySelector('[data-player]')?.dataset.player,row]).filter(([name])=>name));
 for(const row of rows.values())for(const cell of row.cells){const content=document.createElement('div');content.className='replay-cell-content';while(cell.firstChild)content.append(cell.firstChild);cell.append(content);}
 const st={id,season,body,saved,rows,time:0,playing:false,speed:card.querySelector('[data-replay-speed]').value,order:card.querySelector('[data-replay-order]').value};states.set(id,st);
 card.classList.add('season-replaying');card.querySelector('.season-header-roster>.faces').hidden=true;card.querySelector('.season-replay-controls').hidden=false;card.querySelector('.season-replay-controls').classList.add('is-open');card.querySelector('.season-replay-controls').inert=false;card.querySelector('.season-animation-launch').setAttribute('aria-expanded','true');card.querySelector('.season-animation-launch').dataset.replayAction='close';card.querySelector('.season-animation-launch').textContent='Show Final Results';paint(st,false);return st;
}
function tick(now){const delta=last?Math.min(1,(now-last)/1000):0;last=now;
 for(const st of states.values())if(st.playing){if(!st.body.isConnected||st.body.closest('.season-card').hidden){st.playing=false;continue;}if(document.getElementById('seasons-view').hidden){st.playing=false;paint(st,false);continue;}st.time=advance(st.id,st.time,delta,st.speed);if(st.time>=replays[st.id].end)st.playing=false;if(now-lastPaint>=100||!st.playing)paint(st);}
 if(now-lastPaint>=100)lastPaint=now;
 if([...states.values()].some(s=>s.playing))frame=requestAnimationFrame(tick);else{frame=0;last=0;}
}
function run(){if(!frame)frame=requestAnimationFrame(tick);}
function attach(){
 for(const key of replayIds){const id=Number(key),card=document.getElementById('season-'+id);if(!card||card.querySelector('.season-replay-controls'))continue;states.delete(id);card.querySelector('.season-header-roster').insertAdjacentHTML('beforeend',controls(id));card.querySelector('.season-replay-controls').inert=true;card.querySelector('.season-replay-controls').hidden=true;card.querySelector('.season-header-actions').insertAdjacentHTML('beforeend','<button type="button" class="season-animation-launch season-header-button" data-replay-action="open" data-replay-id="'+id+'" aria-expanded="false" aria-controls="season-replay-controls-'+id+'">Season Animation</button>');}
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-replay-action]');if(!b)return;const id=Number(b.dataset.replayId),action=b.dataset.replayAction;
 if(!replays[id]){
  b.disabled=true;b.textContent='Loading…';
  try{await loadBundle('season-replay');if(!replays[id])prepareReplays();}
  catch{b.textContent='Retry animation';return;}
  finally{b.disabled=false;}
  b.textContent='Season Animation';
  if(!b.isConnected||b.closest('[hidden]'))return;
 }
 if(action==='open')b.closest('.season-card').querySelector('[data-replay-seek]').max=replays[id].end;
 const st=init(id);
 if(action==='close'){st.playing=false;st.body.innerHTML=st.saved;const card=document.getElementById('season-'+id);card.classList.remove('season-replaying');card.querySelector('.season-header-roster>.faces').hidden=false;card.querySelector('.season-replay-controls').hidden=true;card.querySelector('.season-replay-controls').classList.remove('is-open');card.querySelector('.season-replay-controls').inert=true;card.querySelector('.season-animation-launch').setAttribute('aria-expanded','false');card.querySelector('.season-animation-launch').dataset.replayAction='open';card.querySelector('.season-animation-launch').textContent='Season Animation';card.querySelector('.season-animation-launch').focus();card.querySelector('[data-replay-action="toggle"]').textContent='Play';card.querySelector('.time-box strong').textContent=duration(st.season.seconds);states.delete(id);return;}
 if(action==='open'){st.playing=true;}
 if(action==='toggle'){if(st.time>=replays[id].end)st.time=0;st.playing=!st.playing;}
 if(action==='start'){st.time=0;st.playing=false;}
 if(action==='next'){st.playing=false;st.time=replays[id].events.find(x=>x.t>st.time)?.t??replays[id].end;}
 paint(st);run();
});
document.addEventListener('input',e=>{if(e.target.matches('[data-replay-seek]')){const st=init(Number(e.target.dataset.replaySeek));st.playing=false;st.time=Number(e.target.value);paint(st,false);}});
document.addEventListener('change',e=>{if(e.target.matches('[data-replay-speed]'))init(Number(e.target.dataset.replaySpeed)).speed=e.target.value;if(e.target.matches('[data-replay-order]')){const st=init(Number(e.target.dataset.replayOrder));st.order=e.target.value;paint(st);}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)for(const st of states.values())if(st.playing){st.playing=false;paint(st,false);}});
window.addEventListener('hashchange',()=>{for(const st of states.values()){st.playing=false;paint(st,false);}});
new MutationObserver(attach).observe(document.getElementById('season-list'),{childList:true});
attach();window.UHC_REPLAY_API={snapshot,states,hearts,bossbar,speedAt,advance,slowWindows};
})();
