const fs=require('node:fs');
const harness=fs.readFileSync('qa-profile-photos.cjs','utf8').split(' const manifest=JSON.parse')[0].replace('.mobile-scrollbar-grid-qa','.s38-end-browser');
eval(harness+`
 for(const file of ['dist/players.html','../UHC.html']){
  for(const name of ['Caenum_','Nickitar','OyGod']){
   await send('Page.navigate',{url:pathToFileURL(path.resolve(__dirname,file)).href+'#player-'+name});await pause(400);
   const exists=await evaluate("[...document.querySelectorAll('.trophy-tile')].some(button=>button.querySelector('strong')?.textContent==='The End?'&&button.textContent.includes('S38'))");
   assert(exists,name+' has The End? for S38');
  }
  console.log(file+': S38 The End? trophies visible for all eligible Turquoise profiles.');
 }
 }finally{ws?.close();browser.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
`);
