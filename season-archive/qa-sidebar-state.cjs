const fs=require('node:fs');
const harness=fs.readFileSync('qa-mobile-season-tables.cjs','utf8').split('  for(const file of')[0]
 .replaceAll('9252','9258').replace('.mobile-season-tables-qa','.sidebar-state-qa');
eval(harness+`
 await send('Page.addScriptToEvaluateOnNewDocument',{source:"window.sidebarTransitions=0;document.addEventListener('transitionrun',event=>{if(event.target.classList.contains('nav-section-reveal'))window.sidebarTransitions++;});"});
 const state=()=>evaluate("(()=>{const group=document.getElementById('nav-rankings');return {open:group.classList.contains('is-open'),expanded:group.querySelector('button').getAttribute('aria-expanded'),inert:group.querySelector('.nav-section-reveal').inert,transitions:window.sidebarTransitions}})()");
 const click=async selector=>{await evaluate('document.querySelector('+JSON.stringify(selector)+').click()');await pause(380);};
 for(const file of ['dist/index.html','../UHC.html']){
  await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await send('Page.navigate',{url:pathToFileURL(path.resolve(__dirname,file)).href+'#stats'});await pause(500);
  await evaluate("localStorage.removeItem('uhc.sidebar.rankings.open');localStorage.removeItem('uhc.sidebar.state');sidebarState={sections:{},scrollTop:0};setRankingNavOpen(false,false)");await pause(350);
  await click('#nav-rankings button');
  assert.equal((await state()).open,true);
  await evaluate('window.sidebarTransitions=0');
  for(const selector of ['[data-ranking-nav=teams]','header.nav [data-tab=stats]','[data-ranking-nav=teams]','[data-ranking-nav=grades]']){
   await click(selector);const current=await state();
   assert.equal(current.open,true,'Open state survives navigation');assert.equal(current.transitions,0,'Page changes do not replay dropdown animation');
  }
  await evaluate('history.back()');await pause(400);
  assert.equal((await state()).open,true,'History preserves state');
  await send('Page.reload',{ignoreCache:true});await pause(600);
  assert.equal((await state()).open,true,'Reload restores expanded state');
  assert.equal((await state()).transitions,0,'Expanded state restores without replaying animation');
  await click('#nav-rankings button');
  assert.equal((await state()).open,false);
  await evaluate("window.sidebarTransitions=0;location.hash='stats'");await pause(200);
  await evaluate("location.hash='rankings-teams'");await pause(350);
  assert.equal((await state()).open,false,'Ranking routes do not force a closed menu open');
  assert.equal((await state()).transitions,0);
  await send('Page.reload',{ignoreCache:true});await pause(600);
  assert.equal((await state()).open,false,'Reload preserves collapsed state');
  await click('#nav-rankings button');
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:900,deviceScaleFactor:1,mobile:true});await pause(350);
  assert.equal((await state()).open,false,'Mobile menu starts closed');
  await click('#nav-rankings button');await click('[data-ranking-nav=grades]');
  assert.equal((await state()).open,false,'Mobile selection closes its overlay');
  await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});await pause(350);
  assert.equal((await state()).open,true,'Desktop choice survives mobile interactions');
  assert.equal((await state()).expanded,'true');assert.equal((await state()).inert,false);
  await send('Emulation.setDeviceMetricsOverride',{width:1440,height:300,deviceScaleFactor:1,mobile:false});await pause(250);
  await evaluate("document.querySelector('header.nav').scrollTop=92");await pause(150);
  assert.equal(await evaluate("JSON.parse(localStorage.getItem('uhc.sidebar.state')).scrollTop"),92,'Sidebar scroll position is saved');
  for(const selector of ['header.nav [data-tab=stats]','[data-ranking-nav=teams]']){
   await click(selector);
   assert.equal(await evaluate("document.querySelector('header.nav').scrollTop"),92,'Sidebar scroll position survives page changes');
  }
  await send('Page.reload',{ignoreCache:true});await pause(600);
  assert.equal(await evaluate("document.querySelector('header.nav').scrollTop"),92,'Reload restores sidebar scroll position');
  assert.equal((await state()).open,true,'Reload restores section states together with scroll position');
  if(file==='dist/index.html'){
   await send('Page.navigate',{url:pathToFileURL(path.resolve(__dirname,'dist/about.html')).href});await pause(600);
   assert.equal(await evaluate("document.querySelector('header.nav').scrollTop"),92,'A full load of another page restores sidebar scroll');
   assert.equal((await state()).open,true,'A full load of another page restores section states');
  }
  await evaluate("localStorage.removeItem('uhc.sidebar.rankings.open');localStorage.removeItem('uhc.sidebar.state')");
  console.log(file,'sidebar section and scroll states persist across navigation, history, reload and responsive changes');
 }
 assert.deepEqual(errors,[],'No browser errors');
 await send('Browser.close');
 }finally{ws?.close();browser.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});
`);
