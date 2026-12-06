const fs=require('node:fs');
const harness=fs.readFileSync('qa-profile-photos.cjs','utf8').split(' const manifest=JSON.parse')[0].replace('.mobile-scrollbar-grid-qa','.s38-browser');
eval(harness+`
 const errors=[];
 ws.addEventListener('message',event=>{const data=JSON.parse(event.data);if(data.method==='Runtime.exceptionThrown')errors.push(data.params.exceptionDetails);});
 await send('Runtime.enable');
 for(const file of ['dist/index.html','../UHC.html']){
  await send('Page.navigate',{url:pathToFileURL(path.resolve(__dirname,file)).href+'#season-38'});await pause(750);
  await evaluate("document.querySelector('#search').value='s38';render()");
  for(const width of [390,1440]){
   await send('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:false});
   const state=await evaluate("(()=>{document.querySelector('#season-38').scrollIntoView();const s=window.UHC_DATA.find(s=>s.id===38),card=document.querySelector('#season-38');return {rows:card.querySelectorAll('tbody tr').length,text:card.textContent,width:document.documentElement.scrollWidth,view:innerWidth,broken:[...card.querySelectorAll('img')].filter(i=>!i.complete||!i.naturalWidth).length,seconds:s.seconds,winner:s.winnerColor};})()");
   assert.equal(state.rows,25);assert.equal(state.seconds,3553);assert.equal(state.winner,'Turquoise');
   const dragon=await evaluate("(()=>{const row=document.querySelector('#season-38 [data-boss-death=ender-dragon]');return {text:row?.textContent,index:[...row.parentElement.children].indexOf(row),killer:row.querySelector('a')?.getAttribute('href')};})()");
   assert(dragon.text.includes('Ender Dragon')&&dragon.text.includes('was slain by Nickitar')&&dragon.text.includes('0:59:13'));
   assert.equal(dragon.index,2);assert.equal(dragon.killer,undefined);
   assert(!state.text.includes('Winner:'));assert(state.text.includes('0:59:13'));assert(state.width<=state.view+1);
   const order=await evaluate("[...document.querySelectorAll('#season-38 tbody tr .player-cell .player-name')].map(button=>button.textContent)");
   assert.deepEqual(order.slice(-3),['Nickitar','OyGod','Uncomfy_']);
   assert.deepEqual(order.slice(0,2),['LightningMaster9','Caenum_']);
   assert.equal(state.broken,0);
   const heartStyles=await evaluate("[...document.querySelectorAll('#season-38 tbody tr')].filter(row=>row.querySelector('.season-survivor-hearts')).map(row=>{const hearts=row.querySelector('.season-survivor-hearts');return {name:row.querySelector('.player-name').textContent,filter:getComputedStyle(hearts).filter,label:hearts.getAttribute('aria-label')};})");
   assert.equal(heartStyles.length,22);
   for(const hearts of heartStyles){const winner=['Nickitar','OyGod','Uncomfy_'].includes(hearts.name);assert.equal(hearts.filter,winner?'none':'grayscale(1)');if(!winner)assert(hearts.label.includes('survived without a win'));}
   assert(await evaluate("['ButterToastfish','Pontoonman31'].every(name=>{const button=[...document.querySelectorAll('#season-38 .player-name')].find(b=>b.textContent===name);return button&&!button.closest('.player-cell').querySelector('img[alt=Debut]');})"));
   assert(state.text.includes('Brookings Gang'));
   assert.equal(await evaluate("document.querySelectorAll('#season-38 img[alt=Ironman]').length"),4);
   await evaluate("document.querySelector('#season-38').scrollIntoView({behavior:'instant',block:'start'})");await pause(250);
   const png=await send('Page.captureScreenshot',{format:'png'});
   fs.writeFileSync('E:/Games/Minecraft/UHC/analysis/s38-import/site-'+(file.startsWith('dist')?'hosted':'offline')+'-'+width+'.png',Buffer.from(png.data,'base64'));
  }
  await evaluate("document.querySelector('#season-38 [data-season-menu=info]').click()");
  const info=await evaluate("document.querySelector('#season-menu-dialog').textContent");
  assert(info.includes('Turquoise Team (Ender Dragon defeated)'));assert(!info.includes('Later combat is excluded'));assert(!info.includes('ore totals'));assert(!info.includes('Recipe grants'));
  await evaluate("document.querySelector('#season-menu-dialog').close()");
  console.log(file+': S38 desktop/mobile roster, winner, duration, images, overflow and information dialog passed.');
 }
 assert.equal(errors.length,0,JSON.stringify(errors));
 }finally{ws?.close();browser.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
`);
