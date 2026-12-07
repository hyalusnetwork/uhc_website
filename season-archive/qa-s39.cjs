const fs=require('node:fs');
const harness=fs.readFileSync('qa-profile-photos.cjs','utf8').split(' const manifest=JSON.parse')[0].replace('.mobile-scrollbar-grid-qa','.s39-browser');
eval(harness+`
 const errors=[];
 ws.addEventListener('message',event=>{const data=JSON.parse(event.data);if(data.method==='Runtime.exceptionThrown')errors.push(data.params.exceptionDetails);});
 await send('Runtime.enable');
 for(const file of ['dist/index.html','../UHC.html']){
  await send('Page.navigate',{url:pathToFileURL(path.resolve(__dirname,file)).href+'#season-39'});await pause(750);
  await evaluate("document.querySelector('#search').value='s39';render()");
  for(const width of [390,1440]){
   await send('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:false});
   const state=await evaluate("(()=>{document.querySelector('#season-39').scrollIntoView();const s=window.UHC_DATA.find(s=>s.id===39),card=document.querySelector('#season-39');return {rows:card.querySelectorAll('tbody tr').length,text:card.textContent,width:document.documentElement.scrollWidth,view:innerWidth,broken:[...card.querySelectorAll('img')].filter(i=>!i.complete||!i.naturalWidth).length,seconds:s.seconds,winner:s.winnerColor};})()");
   assert.equal(state.rows,21);assert.equal(state.seconds,6465);assert.equal(state.winner,'Red');
   assert(!state.text.includes('Winner:'));assert(state.text.includes('1:47:45'));assert(state.width<=state.view+1);
   const order=await evaluate("[...document.querySelectorAll('#season-39 tbody tr .player-cell .player-name')].map(button=>button.textContent)");
   assert.deepEqual(order.slice(-3),['Nickitar','Misrok','THEEXV']);
   assert.equal(order[0],'AdaTheLynn');
   assert.equal(await evaluate("document.querySelector('#season-39 tbody tr .elapsed').textContent"),'0:46:19');
   assert.equal(await evaluate("document.querySelector('#season-39 .faces>span').title"),'AdaTheLynn');
   assert.equal(state.broken,0);
   await evaluate("document.querySelector('#season-39').scrollIntoView({behavior:'instant',block:'start'})");await pause(250);
   const png=await send('Page.captureScreenshot',{format:'png'});
   fs.writeFileSync('E:/Games/Minecraft/UHC/analysis/s39-import/site-'+(file.startsWith('dist')?'hosted':'offline')+'-'+width+'.png',Buffer.from(png.data,'base64'));
  }
  await evaluate("document.querySelector('#season-39 [data-season-menu=info]').click()");
  const info=await evaluate("document.querySelector('#season-menu-dialog').textContent");
  assert(info.includes('Red Team (Last opposing player eliminated)'));assert(!info.includes('Later play is excluded'));assert(!info.includes('ore totals'));assert(!info.includes('Recipe grants'));
  await evaluate("document.querySelector('#season-menu-dialog').close()");
  console.log(file+': S39 desktop/mobile roster, winner, duration, images, overflow and information dialog passed.');
  for(const [alias,current] of [['Toastfish','ButterToastfish'],['pontoonman','Pontoonman31']]){
   await evaluate("location.hash='#player-"+alias+"'");await pause(250);
   const heading=await evaluate("document.querySelector('#full-profile h1').textContent");
   assert.equal(heading,current);
  }
 }
 assert.equal(errors.length,0,JSON.stringify(errors));
 }finally{ws?.close();browser.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
`);
