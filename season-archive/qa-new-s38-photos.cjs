const fs=require('node:fs');
fs.mkdirSync('../../analysis/s38-photos-20261207',{recursive:true});
const harness=fs.readFileSync('qa-profile-photos.cjs','utf8').split(' const manifest=JSON.parse')[0].replace('.mobile-scrollbar-grid-qa','../../analysis/s38-photos-20261207/edge-profile');
eval(harness+`
 const expected={Misrok:[54,55],HunterB4ll:[55,56],THEEXV:[55,56],Enzo_:[56,60],Caenum_:[57,58,59],OyGod:[58,59]},errors=[];
 ws.addEventListener('message',e=>{const d=JSON.parse(e.data);if(d.method==='Runtime.exceptionThrown')errors.push(d.params.exceptionDetails);});await send('Runtime.enable');
 await send('Page.addScriptToEvaluateOnNewDocument',{source:"const savedInterval=window.setInterval;window.setInterval=function(callback,delay,...args){if(delay===2600)window.photoHeroStep=callback;return savedInterval.call(this,callback,delay,...args)};"});
 for(const file of ['dist/players.html','../UHC.html']){
  await send('Page.navigate',{url:pathToFileURL(path.resolve(__dirname,file)).href+'#player-Misrok'});await pause(800);
  const decoded=await send('Runtime.evaluate',{expression:"Promise.all(window.UHC_PROFILE_PHOTOS.filter(p=>p.id>=54).map(async p=>{const i=new Image();i.src=p.src;await i.decode();return {id:p.id,season:p.season,width:i.naturalWidth,height:i.naturalHeight,hero:p.hero,inHero:[...document.querySelectorAll('.hero-photo-group')].every(g=>[...g.querySelectorAll('img')].some(img=>img.src===i.src))}}))",awaitPromise:true,returnByValue:true});
  assert(!decoded.exceptionDetails);assert.equal(decoded.result.value.length,7);for(const p of decoded.result.value){assert.equal(p.season,38);assert.equal(p.width,2560);assert.equal(p.height,1440);assert.equal(p.hero,p.id===58);assert.equal(p.inHero,p.id===58);}
  await evaluate("location.hash='#rankings-players'");await pause(150);
  const rankingHero=await send('Runtime.evaluate',{expression:"(async()=>{const photo=window.UHC_PROFILE_PHOTOS.find(p=>p.id===58),url=new URL(photo.src,location.href).href;for(let i=0;i<80;i++){if(document.querySelector('.ranking-photo-deck img.is-current').src===url)return true;await window.photoHeroStep();}return false;})()",awaitPromise:true,returnByValue:true});
  assert(!rankingHero.exceptionDetails);assert.equal(rankingHero.result.value,true,'Caenum_/OyGod photo reaches the Player Rankings hero');
  for(const width of [390,1440]){
   await send('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:false});
   for(const [name,ids] of Object.entries(expected)){

    assert.deepEqual(await evaluate("photosForPlayer({name:'"+name+"'}).filter(p=>p.id>=54).map(p=>p.id).sort((a,b)=>a-b)"),ids);
    if(!await evaluate("!!profileByName('"+name+"')"))continue;
    await evaluate("showPlayer('"+name+"')");await pause(100);
    await evaluate("(()=>{const s=document.querySelector('[data-photo-season]');s.value='38';s.dispatchEvent(new Event('change',{bubbles:true}));})()");await pause(100);
    const id=ids[0];await evaluate("(()=>{const photos=window.UHC_PROFILE_PHOTOS;const p=photos.find(p=>p.id==="+id+");const card=[...document.querySelectorAll('.profile-photo-card:not(.profile-photo-clone)')].find(c=>c.querySelector('img').src===new URL(p.src,location.href).href);card.click();})()");
    assert(await evaluate("document.querySelector('.profile-photo-dialog').open&&document.querySelector('.photo-dialog-image').naturalWidth===2560"));
    const tags=await evaluate("[...document.querySelectorAll('.photo-person')].map(e=>e.textContent.trim())");assert(tags.includes(name));
    await evaluate("document.querySelector('[data-photo-close]').click()");assert(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'));
   }
   console.log(file,width,'seven photos decode; player tags, S38 filters, viewer and hero selection passed');
  }
 }
 assert.equal(errors.length,0,JSON.stringify(errors));
 }finally{ws?.close();browser.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
`);
