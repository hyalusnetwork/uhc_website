const fs=require('node:fs');
fs.mkdirSync('../../analysis/team-names-20261207',{recursive:true});
const harness=fs.readFileSync('qa-profile-photos.cjs','utf8').split(' const manifest=JSON.parse')[0].replace('.mobile-scrollbar-grid-qa','../../analysis/team-names-20261207/edge-profile');
eval(harness+`
 const errors=[];ws.addEventListener('message',e=>{const d=JSON.parse(e.data);if(d.method==='Runtime.exceptionThrown')errors.push(d.params.exceptionDetails);});await send('Runtime.enable');
 for(const file of ['dist/index.html','../UHC.html']){
  await send('Page.navigate',{url:pathToFileURL(path.resolve(__dirname,file)).href+'#season-38'});await pause(700);
  for(const width of [390,1440]){
   await send('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:false});
   for(const [id,color,name,count] of [[38,'Navy','Dragon B4llz',4],[39,'Red','Alexa, Find Me Diamonds',5]]){
    await evaluate("location.hash='#season-"+id+"';document.querySelector('#search').value='s"+id+"';render()");await pause(80);
    assert.equal(await evaluate("[...document.querySelectorAll('#season-"+id+" tbody tr .season-team-cell')].filter(e=>e.textContent==='"+name+"').length"),count);
   }
   await evaluate("location.hash='#rankings-players';var weightDataset=window.UHC_PLAYER_RANKINGS.combinedGrades;renderRankingHelp(weightDataset,'all',weightDataset.categories.find(c=>c.id==='survival'),false);document.querySelector('#season-grade-dialog').showModal()");await pause(100);
   const cards=await evaluate("[...document.querySelectorAll('.ranking-era-weight-card')].map(c=>({labels:[...c.querySelectorAll('li>strong')].map(x=>x.textContent),bars:[...c.querySelectorAll('.grade-weight-track i')].map(x=>x.style.width)}))");
   assert.deepEqual(cards.map(c=>c.labels),[['75%','25%'],['50%','40%','10%']]);assert.deepEqual(cards.map(c=>c.bars),[['75%','25%'],['50%','40%','10%']]);
   const shot=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync('../../analysis/team-names-20261207/weights-'+(file.startsWith('dist')?'hosted':'offline')+'-'+width+'.png',Buffer.from(shot.data,'base64'));
   await evaluate("document.querySelector('#season-grade-dialog').close()");console.log(file,width,'team names and PvE Survival weight labels/bars passed');
  }
 }
 assert.equal(errors.length,0,JSON.stringify(errors));
 }finally{ws?.close();browser.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
`);
