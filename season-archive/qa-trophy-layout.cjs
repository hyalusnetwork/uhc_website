const fs=require('node:fs');
const harness=fs.readFileSync('qa-profile-photos.cjs','utf8').split(' const manifest=JSON.parse')[0].replace('.mobile-scrollbar-grid-qa','.cache/trophy-layout-browser');
eval(harness+`
 for(const file of ['dist/players.html','../UHC.html']){
  await send('Page.navigate',{url:pathToFileURL(path.resolve(__dirname,file)).href+'#player-Enzo_'});await pause(900);
  assert(await evaluate("[...document.fonts].some(f=>f.family==='Minecraft Trophy Count'&&f.status==='loaded')"),'Embedded Minecraft count font loaded');
  for(const width of [320,390,768,1440]){
   await send('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:width<600});await pause(400);
   const tiles=await evaluate("[...document.querySelectorAll('.trophy-tile')].map(b=>{const t=b.querySelector('.trophy-title'),a=b.querySelector('.trophy-art'),c=b.querySelector('.trophy-count'),r=e=>e.getBoundingClientRect().toJSON();return {label:t.textContent,title:r(t),art:r(a),count:r(c),tile:r(b),text:c.textContent,hidden:c.getAttribute('aria-hidden'),ink:getComputedStyle(c).color,titleOverflow:t.scrollHeight>t.clientHeight}})");
   assert(tiles.length>0);
   for(const t of tiles){
    assert(t.art.bottom<=t.title.top,t.label+' icon above title');
    assert(t.title.bottom<=t.count.top,t.label+' count below title');
    assert(!t.titleOverflow,t.label+' title fits at '+width);
    assert(Math.abs((t.count.left+t.count.right-t.art.left-t.art.right)/2)<1,t.label+' centered count');
    assert(t.count.bottom<t.tile.bottom,t.label+' count inside tile');
    assert(t.text?Number.parseInt(t.text)>1&&/ times$/.test(t.text):t.hidden==='true',t.label+' repeat count or empty reserved row');
    if(fs.existsSync('.cache/trophy-original-dimensions.json')){
     const baseline=JSON.parse(fs.readFileSync('.cache/trophy-original-dimensions.json','utf8'))[width].find(b=>b.title===t.label);
     assert(Math.abs(t.tile.width-baseline.width)<=1,t.label+' original width');
     assert(Math.abs(t.tile.height-baseline.height)<=1,t.label+' original height');
    }
   }
   console.log(file,width,tiles.length,'trophy layouts passed');
   if(file==='dist/players.html'&&[390,1440].includes(width)){
    await evaluate("document.querySelector('.profile-trophies').scrollIntoView({block:'start'})");await pause(200);
    const shot=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync('.cache/trophy-layout-'+width+'.png',Buffer.from(shot.data,'base64'));
   }
  }
  await evaluate("document.querySelector('.trophy-tile .trophy-count').click()");
  assert(await evaluate("document.querySelector('.trophy-dialog').open"),'Click opens trophy details');
 }
 }finally{ws?.close();browser.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
`);
