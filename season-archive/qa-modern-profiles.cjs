const fs=require('node:fs');
fs.mkdirSync('../../analysis/modern-profiles',{recursive:true});
const harness=fs.readFileSync('qa-profile-photos.cjs','utf8').split(' const manifest=JSON.parse')[0].replace('.mobile-scrollbar-grid-qa','../../analysis/modern-profiles/edge-profile');
eval(harness+`
 const names=['AdaTheLynn','Arboly','Dholepack','skarnerlover69','THEEXV','toastiertooth88','Uncomfy_'],errors=[];
 ws.addEventListener('message',event=>{const data=JSON.parse(event.data);if(data.method==='Runtime.exceptionThrown')errors.push(data.params.exceptionDetails);});
 await send('Runtime.enable');
 for(const file of ['dist/index.html','../UHC.html']){
  await send('Page.navigate',{url:pathToFileURL(path.resolve(__dirname,file)).href+'#players'});await pause(800);
  for(const width of [390,1440]){
   await send('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:false});
   await evaluate("location.hash='#players'");await pause(150);
   assert(await evaluate("!document.querySelector('#player-count-summary')&&document.querySelector('#player-count').textContent==='41 of 41 profiles'"));
   const labels=await evaluate("(()=>{const p=document.querySelector('#player-directory');return {headings:p.querySelectorAll('.player-directory-group h2').length,intro:p.querySelector('.intro').textContent,colors:[...p.querySelectorAll('#player-count,.player-directory-group-heading p,.player-directory-group-heading>span')].map(el=>getComputedStyle(el).color)};})()");
   assert.equal(labels.headings,0);assert(labels.intro.endsWith('Full profiles unlock after five recorded matches.'));assert.equal(new Set(labels.colors).size,1);
   assert(await evaluate("!document.querySelector('.player-directory-group-heading>span')"));
   const cards=await evaluate("[...document.querySelectorAll('#player-grid .player-card h3')].map(h=>h.textContent)");
   for(const name of names)assert(cards.includes(name),name+' absent from '+JSON.stringify(cards));
   const groups=await evaluate("[...document.querySelectorAll('.player-directory-group')].map(g=>({id:g.dataset.playerQualification,names:[...g.querySelectorAll('.player-card h3')].map(h=>h.textContent),top:g.getBoundingClientRect().top,bottom:g.getBoundingClientRect().bottom}))");
   assert.deepEqual(groups.map(g=>g.id),['five-games','modern-seasons']);assert.equal(groups[0].names.length,34);assert.deepEqual(groups[1].names.slice().sort(),names.slice().sort());assert(groups[1].top>groups[0].bottom);
   for(const sort of ['games','debut','name']){
    await evaluate("(()=>{const s=document.querySelector('#player-sort');s.value='"+sort+"';s.dispatchEvent(new Event('change',{bubbles:true}));})()");
    assert(await evaluate("[...document.querySelectorAll('.player-directory-group')].every(g=>{const p=[...g.querySelectorAll('.player-card h3')].map(h=>window.UHC_PROFILES.profiles.find(p=>p.name===h.textContent));return p.every((v,i)=>!i||"+(sort==='games'?"p[i-1].games>=v.games":sort==='debut'?"comparePlayerDebuts(p[i-1],v)<=0":"p[i-1].name.localeCompare(v.name)<=0")+");})"));
   }
   for(const [query,expected] of [['Frunckle101','modern-seasons'],['Nickitar','five-games'],['no-such-player-xyz',null]]){
    await evaluate("(()=>{const s=document.querySelector('#player-search');s.value='"+query+"';s.dispatchEvent(new Event('input',{bubbles:true}));})()");
    const found=await evaluate("[...document.querySelectorAll('.player-directory-group')].map(g=>g.dataset.playerQualification)");assert.deepEqual(found,expected?[expected]:[]);
   }
   await evaluate("document.querySelector('#player-search').value='';playerCards();document.querySelector('[data-player-qualification=modern-seasons]').scrollIntoView({block:'center',behavior:'instant'})");await pause(200);
   const directory=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync('../../analysis/modern-profiles/directory-'+(file.startsWith('dist')?'hosted':'offline')+'-'+width+'.png',Buffer.from(directory.data,'base64'));
   for(const name of names){
    await evaluate("location.hash='#player-"+name+"'");await pause(150);
    const bio=await evaluate("(()=>{const p=document.querySelector('#full-profile');return {name:p.querySelector('h1')?.textContent,unavailable:p.textContent.includes('Profile unavailable'),overflow:document.documentElement.scrollWidth>innerWidth+1,invalid:p.textContent.includes('NaN')||p.textContent.includes('undefined'),seasons:p.querySelectorAll('.season-history-table tbody tr').length,trophies:[...p.querySelectorAll('.trophy-title')].map(t=>t.textContent),broken:[...p.querySelectorAll('img[src]')].filter(i=>i.complete&&!i.naturalWidth).map(i=>({src:i.getAttribute('src'),alt:i.alt}))};})()");
    assert.equal(bio.name,name);assert(!bio.unavailable&&!bio.overflow&&!bio.invalid&&!bio.broken.length,JSON.stringify(bio));assert(bio.seasons>=2);
    const healthRows=await evaluate("[...document.querySelectorAll('.season-history-table tbody tr')].map(row=>{const id=Number(row.querySelector('td').textContent.slice(1)),p=window.UHC_PROFILES.profiles.find(p=>p.name==="+JSON.stringify(name)+"),game=p.history.find(g=>g.season===id),raw=window.UHC_DATA.find(s=>s.id===id).players.find(r=>r.name===game.recordedName),heart=row.querySelector('.season-survivor-hearts');return {expected:!raw.death&&!raw.type&&raw.finalHearts!=null,shown:Boolean(heart),label:heart?.getAttribute('aria-label'),value:raw.finalHearts,oldText:row.textContent.includes('No death recorded')};})");
    for(const row of healthRows){assert.equal(row.shown,row.expected);assert(!row.oldText);if(row.expected)assert(row.label.startsWith(row.value+' of '));}
    if(name==='Uncomfy_')assert(bio.trophies.includes('Dragonslayer'));
    if(name==='skarnerlover69')assert(await evaluate("document.querySelector('.aliases').textContent.includes('Frunckle101')"));
   }
   const shot=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync('../../analysis/modern-profiles/uncomfy-'+(file.startsWith('dist')?'hosted':'offline')+'-'+width+'.png',Buffer.from(shot.data,'base64'));
   console.log(file,width,'all seven directory entries, bios, histories, trophies and layout passed');
  }
 }
 assert.equal(errors.length,0,JSON.stringify(errors));
 }finally{ws?.close();browser.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
`);
