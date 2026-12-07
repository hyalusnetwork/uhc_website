const fs=require('node:fs');
const harness=fs.readFileSync('qa-mobile-season-tables.cjs','utf8').split('  for(const file of')[0]
 .replaceAll('9252','9255').replace('.mobile-season-tables-qa','.ranking-navigation-motion-qa');
eval(harness+`
  const measure=()=>evaluate("(()=>{const group=document.getElementById('nav-rankings');return {open:group.classList.contains('is-open'),expanded:group.querySelector('button').getAttribute('aria-expanded'),height:group.querySelector('.nav-section-reveal').getBoundingClientRect().height,trivia:document.querySelector('header.nav [data-tab=trivia]').getBoundingClientRect().top,inert:group.querySelector('.nav-section-reveal').inert}})()");
  const toggle=()=>evaluate("document.querySelector('#nav-rankings button').click()");
  const select=async mode=>{
   if(!(await measure()).open){await toggle();await pause(350);}
   await evaluate("document.querySelector('[data-ranking-nav="+mode+"]').click()");await pause(350);
  };
  for(const file of ['dist/index.html','../UHC.html']){
   for(const width of [1440,1100,390,320]){
    await send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<1100});
    await send('Page.navigate',{url:pathToFileURL(path.resolve(__dirname,file)).href+'#seasons'});await pause(300);await send('Page.reload',{ignoreCache:true});await pause(600);
    await evaluate("localStorage.removeItem('uhc.sidebar.rankings.open');localStorage.removeItem('uhc.sidebar.state');sidebarState={sections:{},scrollTop:0};setRankingNavOpen(false,false)");await pause(350);
    const closed=await measure();assert.equal(closed.open,false);assert.equal(closed.inert,true);assert.equal(closed.height,0);
    await toggle();await pause(70);const opening=await measure();await pause(350);const open=await measure();
    assert.equal(open.expanded,'true');assert.equal(open.inert,false);assert(open.height>40);
    assert(opening.height>0&&opening.height<open.height,'Intermediate frame proves smooth expansion');
    if(width>=1100){assert(opening.trivia>closed.trivia&&opening.trivia<open.trivia,'Buttons below slide smoothly');}
    await toggle();await pause(70);const closing=await measure();await pause(350);
    assert(closing.height>0&&closing.height<open.height,'Intermediate frame proves smooth collapse');
    assert.equal((await measure()).height,0);
    if(width>=1100)assert.equal((await measure()).trivia,closed.trivia);
    await send('Page.bringToFront');
    await evaluate("document.querySelector('#nav-rankings button').focus()");
    await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,text:'\\r'});
    await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});await pause(350);
    assert.equal((await measure()).open,true,'Keyboard opens disclosure');
    await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
    await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await pause(350);
    assert.equal((await measure()).open,false,'Escape closes disclosure');
    await select('teams');
    assert.equal(await evaluate("document.querySelector('#team-rankings-panel').hidden"),false);
    assert.equal(await evaluate("document.querySelector('[data-ranking-nav=teams]').getAttribute('aria-current')"),'page');
    assert.equal(await evaluate("document.querySelectorAll('#rankings-view>.rankings-mode').length"),0,'Old mode buttons removed');
    await select('grades');
    assert.equal(await evaluate("document.querySelector('#season-grades-panel').hidden"),false);
    assert.equal(await evaluate("document.querySelector('[data-ranking-nav=grades]').getAttribute('aria-current')"),'page');
    if(width<1100)assert.equal((await measure()).open,false,'Mobile dropdown closes after selection');
    await evaluate('history.back()');await pause(350);
    assert.equal(await evaluate("document.querySelector('#team-rankings-panel').hidden"),false,'Back restores team rankings');
    assert(await evaluate('document.documentElement.scrollWidth<=innerWidth'),'No horizontal page overflow');
    if(!(await measure()).open){await toggle();await pause(350);}
    if(width===1440||width===390){
     await evaluate("window.scrollTo({top:0,behavior:'instant'})");
     const shot=await send('Page.captureScreenshot',{format:'png'});
     fs.writeFileSync(path.join(__dirname,'ranking-dropdown-'+width+'.png'),Buffer.from(shot.data,'base64'));
    }
    console.log(file,width,'smooth disclosure, links, mobile access and history passed');
   }
  }
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  const transition=await evaluate("getComputedStyle(document.querySelector('.nav-section-reveal')).transitionDuration");
  assert.equal(transition,'0s','Reduced motion disables animation');
  assert.deepEqual(errors,[],'No runtime errors');
  await send('Browser.close');
 }finally{ws?.close();browser.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});
`);
