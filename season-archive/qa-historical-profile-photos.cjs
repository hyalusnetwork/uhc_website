const fs=require('node:fs');
const harness=fs.readFileSync('qa-profile-photos.cjs','utf8').split(' const manifest=JSON.parse')[0].replace('.mobile-scrollbar-grid-qa','.cache/historical-photos-browser');
eval(harness+`
 for(const file of ['dist/players.html','../UHC.html']){
  await send('Page.navigate',{url:pathToFileURL(path.resolve(__dirname,file)).href+'#player-Toasty_boii'});await pause(800);
  const images=await send('Runtime.evaluate',{expression:"Promise.all(window.UHC_PROFILE_PHOTOS.filter(p=>p.id>=40&&p.id<=44).map(async p=>{const image=new Image();image.src=p.src;await image.decode();return {id:p.id,season:p.season,width:image.naturalWidth,height:image.naturalHeight}}))",awaitPromise:true,returnByValue:true});
  assert(!images.exceptionDetails,'All five new images decode');assert.equal(images.result.value.length,5);assert(images.result.value.every(p=>p.width>0&&p.height>0));
  const s38=await send('Runtime.evaluate',{expression:"Promise.all(window.UHC_PROFILE_PHOTOS.filter(p=>p.id>=45&&p.id<=53).map(async p=>{const image=new Image();image.src=p.src;await image.decode();return {id:p.id,season:p.season,hero:p.hero,width:image.naturalWidth,height:image.naturalHeight,players:p.players,inHero:[...document.querySelectorAll('.hero-photo-group')].map(g=>[...g.querySelectorAll('img')].some(i=>i.src===image.src))}}))",awaitPromise:true,returnByValue:true});
  assert(!s38.exceptionDetails,'All nine S38 images decode');assert.equal(s38.result.value.length,9);
  for(const photo of s38.result.value){assert.equal(photo.season,38);assert.equal(photo.width,2560);assert([1369,1440].includes(photo.height));assert(photo.inHero.length>0&&photo.inHero.every(included=>included===photo.hero),'Explicit hero selection and shared source: '+photo.id);}
  const tags=await evaluate("Object.fromEntries(['Enzo_','THEEXV','HunterB4ll'].map(name=>[name,photosForPlayer({name}).filter(p=>p.id>=45&&p.id<=53).map(p=>p.id).sort((a,b)=>a-b)]))");
  assert.deepEqual(tags,{Enzo_:[45,46,47,48,49,51,52,53],THEEXV:[45,50],HunterB4ll:[45,51,52,53]});
  assert.deepEqual(s38.result.value.filter(p=>p.hero).map(p=>p.id),[45,50,52]);
  for(const width of [390,1440]){
   await send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width===390});await pause(100);
   for(const [season,id,people] of [[30,40,6],[18,44,3]]){
    await evaluate("(()=>{const select=document.querySelector('[data-photo-season]');select.value='"+season+"';select.dispatchEvent(new Event('change',{bubbles:true}));})()");await pause(150);
    assert(await evaluate("(()=>{const p=window.UHC_PROFILE_PHOTOS.find(p=>p.id==="+id+"),image=document.querySelector('.profile-photo-card:not(.profile-photo-clone) img');return image.src===new URL(p.src,location.href).href&&document.querySelector('.profile-photo-backdrop img.is-current').src===image.src})()"),'Season filter and background show matching image');
    await evaluate("document.querySelector('.profile-photo-card:not(.profile-photo-clone)').click()");
    assert.equal(await evaluate("document.querySelectorAll('.photo-person').length"),people);
    assert.equal(await evaluate("document.querySelector('.photo-season-label').textContent"),'Season '+season);
    assert(await evaluate('document.documentElement.scrollWidth<=innerWidth'),'No mobile overflow');
    await evaluate("document.querySelector('[data-photo-close]').click()");
   }
   console.log(file,width,'historical photos, player tags and season filters passed');
  }
 }
 }finally{ws?.close();browser.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
`);
