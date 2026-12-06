const fs=require('node:fs');
fs.mkdirSync('../../analysis/player-faces-20261206',{recursive:true});
const harness=fs.readFileSync('qa-profile-photos.cjs','utf8').split(' const manifest=JSON.parse')[0].replace('.mobile-scrollbar-grid-qa','../../analysis/player-faces-20261206/edge-profile');
eval(harness+`
 const names=['THEEXV','Uncomfy_','Arboly','AdaTheLynn','Wegsway','Dholepack','skarnerlover69','toastiertooth88','LightningMaster9','HunterB4ll'],errors=[];
 ws.addEventListener('message',event=>{const data=JSON.parse(event.data);if(data.method==='Runtime.exceptionThrown')errors.push(data.params.exceptionDetails);});
 await send('Runtime.enable');
 for(const file of ['dist/index.html','../UHC.html']){
  await send('Page.navigate',{url:pathToFileURL(path.resolve(__dirname,file)).href+'#players'});await pause(800);
  for(const width of [390,1440]){
   await send('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:false});
   for(const [old,current] of [['Lukeyvonswaggle','Lukeyvonswaggel'],['Frunckle101','skarnerlover69'],['pontoonman','Pontoonman31']]){
    await evaluate("location.hash='#player-"+old+"'");await pause(120);
    assert.equal(await evaluate("document.querySelector('#full-profile h1').textContent"),current);
    assert(await evaluate("document.querySelector('#full-profile .portrait img').getAttribute('src')===window.UHC_FACES['"+current+"']"));
   }
   for(const [season,name] of [[35,'skarnerlover69'],[5,'Pontoonman31'],[26,'Lukeyvonswaggel'],[38,'THEEXV'],[39,'Lukeyvonswaggel']]){
    await evaluate("location.hash='#season-"+season+"';document.querySelector('#search').value='s"+season+"';render()");await pause(120);
    const rows=await evaluate("[...document.querySelectorAll('#season-"+season+" tbody .player-name')].map(e=>e.textContent)");
    assert(rows.includes(name));assert(!rows.some(n=>/^(Frunckle101|Lukeyvonswaggle|pontoonman)$/i.test(n)));
   }
   await evaluate("document.querySelector('#search').value='s38';location.hash='#season-38';render()");await pause(150);
   assert(await evaluate("['THEEXV','Uncomfy_','Arboly','AdaTheLynn','Dholepack','skarnerlover69','toastiertooth88','LightningMaster9','HunterB4ll'].every(name=>{const p=[...document.querySelectorAll('#season-38 .player-name')].find(e=>e.textContent===name);return p.closest('.player-cell').querySelector('.face').getAttribute('src')===UHC_FACES[name]})"));
   assert(await evaluate("[...document.querySelectorAll('#season-38 img[src]')].every(i=>i.complete&&i.naturalWidth>0)"));
   await evaluate("document.querySelector('#season-38 .season-animation-launch').click();document.querySelector('#season-38 [data-replay-action=toggle]').click()");
   assert(await evaluate("document.querySelector('#season-38').classList.contains('season-replaying')"));
   await evaluate("document.querySelector('#season-38 .season-animation-launch').click();location.hash='#players'");await pause(150);
   assert(await evaluate("[...document.querySelectorAll('#player-grid h3')].some(h=>h.textContent==='Lukeyvonswaggel')"));
   await evaluate("document.querySelector('[data-player-qualification=modern-seasons]').scrollIntoView({block:'center',behavior:'instant'})");await pause(200);
   const image=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync('../../analysis/player-faces-20261206/directory-'+(file.startsWith('dist')?'hosted':'offline')+'-'+width+'.png',Buffer.from(image.data,'base64'));
   assert(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'));
   console.log(file,width,'current names, former-name routes, supplied faces, tables, replay and directory passed');
  }
 }
 assert.equal(errors.length,0,JSON.stringify(errors));
 }finally{ws?.close();browser.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
`);
