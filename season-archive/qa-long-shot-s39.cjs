const fs=require('node:fs');
const harness=fs.readFileSync('qa-profile-photos.cjs','utf8').split(' const manifest=JSON.parse')[0].replace('.mobile-scrollbar-grid-qa','.long-shot-s39-browser');
eval(harness+`
 for(const file of ['dist/players.html','../UHC.html']){
  await send('Page.navigate',{url:pathToFileURL(path.resolve(__dirname,file)).href+'#player-Nickitar'});await pause(600);
  assert(await evaluate("[...document.querySelectorAll('.trophy-tile')].some(button=>button.querySelector('strong')?.textContent==='Long Shot'&&button.textContent.includes('S39'))"));
  console.log(file+': Nickitar Long Shot trophy shows S39.');
 }
 }finally{ws?.close();browser.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
`);
