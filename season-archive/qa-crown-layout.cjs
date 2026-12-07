const fs=require('node:fs');
fs.mkdirSync('../../analysis/crown-layout',{recursive:true});
const harness=fs.readFileSync('qa-profile-photos.cjs','utf8').split(' const manifest=JSON.parse')[0].replace('.mobile-scrollbar-grid-qa','../../analysis/crown-layout/edge-profile');
eval(harness+`
 const errors=[];ws.addEventListener('message',event=>{const d=JSON.parse(event.data);if(d.method==='Runtime.exceptionThrown')errors.push(d.params.exceptionDetails);});await send('Runtime.enable');
 for(const file of ['dist/about.html','../UHC.html']){
  await send('Page.navigate',{url:pathToFileURL(path.resolve(__dirname,file)).href+'#about-crown'});await pause(700);
  for(const width of [390,1440]){
   await send('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:false});
   const state=await evaluate("(()=>{const s=document.querySelector('#about-crown'),b=document.querySelector('#crown-history-start');return {text:s.textContent,ties:[...s.querySelectorAll('.about-tiebreakers li')].map(e=>e.textContent),left:!!b.closest('.about-crown-intro'),hidden:b.hidden,centered:Math.abs((b.getBoundingClientRect().left+b.getBoundingClientRect().right)-(b.parentElement.getBoundingClientRect().left+b.parentElement.getBoundingClientRect().right))<2,overflow:document.documentElement.scrollWidth>innerWidth+1};})()");
   assert(!state.text.includes('A match ends.')&&!state.text.includes('The title lives on.'));assert.deepEqual(state.ties,['Most kills','Most health','Most damage dealt to players','First Damage','Coin flip']);assert(state.left&&state.centered&&!state.hidden&&!state.overflow);
   await evaluate("document.querySelector('#about-crown').scrollIntoView({block:'start',behavior:'instant'})");await pause(200);
   const png=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync('../../analysis/crown-layout/'+(file.startsWith('dist')?'hosted':'offline')+'-'+width+'.png',Buffer.from(png.data,'base64'));
   await evaluate("document.querySelector('#crown-history-start').click()");
   assert(await evaluate("document.querySelector('#crown-history-start').hidden&&!document.querySelector('#crown-history').hidden&&document.querySelector('#crown-rules').hidden"));
   await evaluate("document.querySelector('#crown-history-skip').click();document.querySelector('#crown-history-replay').click();document.querySelector('#crown-history-rules').click()");
   assert(await evaluate("!document.querySelector('#crown-history-start').hidden&&document.querySelector('#crown-history').hidden&&!document.querySelector('#crown-rules').hidden&&document.activeElement.id==='crown-history-start'"));
   console.log(file,width,'Crown copy, five tiebreakers, left-column button and animation controls passed');
  }
 }
 assert.equal(errors.length,0,JSON.stringify(errors));
 }finally{ws?.close();browser.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
`);
