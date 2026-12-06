const fs=require('node:fs');
fs.mkdirSync('../../analysis/bio-additions',{recursive:true});
const harness=fs.readFileSync('qa-profile-photos.cjs','utf8').split(' const manifest=JSON.parse')[0].replace('.mobile-scrollbar-grid-qa','../../analysis/bio-additions/edge-profile');
eval(harness+`
 const errors=[];
 ws.addEventListener('message',event=>{const data=JSON.parse(event.data);if(data.method==='Runtime.exceptionThrown')errors.push(data.params.exceptionDetails);});
 await send('Runtime.enable');
 for(const file of ['dist/index.html','../UHC.html']){
  await send('Page.navigate',{url:pathToFileURL(path.resolve(__dirname,file)).href+'#player-Nickitar'});await pause(900);
  for(const width of [390,1440]){
   await send('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:false});
   for(const [name,alias] of [['Pecus','ben_and_zach'],['Caenum_','Cade777']]){
    await evaluate("location.hash='#player-"+name+"'");await pause(150);
    assert(await evaluate("document.querySelector('.aliases').textContent.includes('"+alias+"')"));
   }
   await evaluate("location.hash='#player-Nickitar'");await pause(150);
   await evaluate("[...document.querySelectorAll('.trophy-tile')].find(t=>t.querySelector('strong').textContent==='Dragonslayer').click()");
   const trophy=await evaluate("(()=>{const d=document.querySelector('.trophy-dialog');return {open:d.open,text:d.textContent,icon:d.querySelector('.trophy-dialog-header img').getAttribute('src'),loaded:d.querySelector('.trophy-dialog-header img').naturalWidth>0};})()");
   assert(trophy.open&&trophy.loaded);assert(trophy.text.includes('38')&&trophy.text.includes('Ender Dragon'));assert.equal(trophy.icon,await evaluate("window.UHC_ICONS['dragon-head']"));
   await evaluate("document.querySelector('.trophy-dialog-header button').click();location.hash='#player-Happy_Guy555'");await pause(150);
   assert(await evaluate("document.querySelector('.profile-trivia').textContent.includes('Season 38: Survived with full health, but did not win.')"));
   assert(await evaluate("[...document.querySelectorAll('.trophy-count:not(.trophy-count-empty)')].every(c=>getComputedStyle(c).color!=='rgb(255, 255, 255)')"));
   const shot=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync('../../analysis/bio-additions/profile-'+(file.startsWith('dist')?'hosted':'offline')+'-'+width+'.png',Buffer.from(shot.data,'base64'));
   for(const [season,ids] of [[34,['OqGu6mWWG3o']],[35,['kOcVhRfE0ns']],[37,['G_JpKjQvtr4','axhwvSgWBeU','Q8xXGh8CMxU']]]){
    await evaluate("location.hash='#season-"+season+"';document.querySelector('#search').value='s"+season+"';render()");await pause(100);
    await evaluate("document.querySelector('#season-"+season+" [data-season-menu=videos]').click()");
    const links=await evaluate("[...document.querySelectorAll('.season-menu-videos a')].map(a=>new URL(a.href).searchParams.get('v'))");
    for(const id of ids)assert(links.includes(id));
    await evaluate("document.querySelector('.season-menu-close').click()");
   }
   for(const season of [13,37,39]){
    await evaluate("location.hash='#season-"+season+"';document.querySelector('#search').value='s"+season+"';render()");await pause(100);
    await evaluate("document.querySelector('#season-"+season+" [data-season-menu=info]').click()");
    assert(await evaluate("[...document.querySelectorAll('.season-menu-info dt')].some(dt=>dt.textContent==='Nether'&&dt.nextElementSibling.textContent==='Disabled')"));
    await evaluate("document.querySelector('.season-menu-close').click()");
   }
   await evaluate("location.hash='#season-38';document.querySelector('#search').value='s38';render()");await pause(100);
   const boss=await evaluate("(()=>{const r=document.querySelector('[data-boss-death=ender-dragon]'),s=getComputedStyle(r.querySelector('.face'));return {border:s.borderWidth,shadow:s.boxShadow,links:r.querySelectorAll('a').length,text:r.textContent};})()");
   assert.equal(boss.border,'0px');assert.equal(boss.shadow,'none');assert.equal(boss.links,0);assert(boss.text.includes('was slain by Nickitar'));
   await evaluate("document.querySelector('[data-boss-death=ender-dragon]').scrollIntoView({block:'center',behavior:'instant'})");await pause(200);
   const bossShot=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync('../../analysis/bio-additions/dragon-'+(file.startsWith('dist')?'hosted':'offline')+'-'+width+'.png',Buffer.from(bossShot.data,'base64'));
   assert(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'));
   console.log(file,width,'aliases, Dragonslayer, trivia, videos, Nether information and borderless/unlinked Dragon row passed');
  }
 }
 assert.equal(errors.length,0,JSON.stringify(errors));
 }finally{ws?.close();browser.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
`);
