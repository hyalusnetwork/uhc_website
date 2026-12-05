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
   assert.equal(state.rows,25);assert.equal(state.seconds,2091);assert.equal(state.winner,'Turquoise');
   const dragon=await evaluate("(()=>{const row=document.querySelector('#season-38 [data-boss-death=ender-dragon]');return {text:row?.textContent,index:[...row.parentElement.children].indexOf(row),killer:row.querySelector('a')?.getAttribute('href')};})()");
   assert(dragon.text.includes('Ender Dragon')&&dragon.text.includes('was slain by Nickitar')&&dragon.text.includes('0:34:51'));
   assert.equal(dragon.index,2);assert.equal(dragon.killer,'#player-Nickitar');
   assert(!state.text.includes('Winner:'));assert(state.text.includes('0:34:51'));assert(state.width<=state.view+1);
   const order=await evaluate("[...document.querySelectorAll('#season-38 tbody tr .player-cell .player-name')].map(button=>button.textContent)");
   assert.deepEqual(order.slice(-3),['Nickitar','OyGod','Uncomfy_']);
   assert.deepEqual(order.slice(0,2),['LightningMaster9','Caenum_']);
   assert.equal(state.broken,0);
   assert(await evaluate("['ButterToastfish','Pontoonman31'].every(name=>{const button=[...document.querySelectorAll('#season-38 .player-name')].find(b=>b.textContent===name);return button&&!button.closest('.player-cell').querySelector('img[alt=Debut]');})"));
   assert(state.text.includes('Brookings Gang'));
   assert.equal(await evaluate("document.querySelectorAll('#season-38 img[alt=Ironman]').length"),4);
   await evaluate("document.querySelector('#season-38').scrollIntoView({behavior:'instant',block:'start'})");await pause(250);
   const png=await send('Page.captureScreenshot',{format:'png'});
   fs.writeFileSync('E:/Games/Minecraft/UHC/analysis/s38-import/site-'+(file.startsWith('dist')?'hosted':'offline')+'-'+width+'.png',Buffer.from(png.data,'base64'));
  }
  await evaluate("document.querySelector('#season-38 [data-season-menu=info]').click()");
  const info=await evaluate("document.querySelector('#season-menu-dialog').textContent");
  assert(info.includes('Turquoise Team (Ender Dragon defeated)'));assert(info.includes('Later combat is excluded'));
  await evaluate("document.querySelector('#season-menu-dialog').close()");
  console.log(file+': S38 desktop/mobile roster, winner, duration, images, overflow and information dialog passed.');
 }
 assert.equal(errors.length,0,JSON.stringify(errors));
 }finally{ws?.close();browser.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
`);
