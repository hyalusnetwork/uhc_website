const fs=require('node:fs');
// Reuse the established headless Edge/CDP setup and cleanup.
const harness=fs.readFileSync('qa-mobile-season-tables.cjs','utf8').split("  for(const file of")[0]
 .replaceAll('9252','9253').replace('.mobile-season-tables-qa','.sidebar-qa');
eval(harness+`
  for(const file of ['dist/index.html','../UHC.html']){
   await send('Page.navigate',{url:pathToFileURL(path.resolve(__dirname,file)).href+'#seasons'});
   await pause(700);
   for(const width of [1440,1100,1099,1024,768,390,320,1440]){
    await send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<=800});
    await pause(120);
    const layout=await evaluate(\`(()=>{
     const nav=document.querySelector('header.nav'),rect=nav.getBoundingClientRect();
     const links=[...nav.querySelectorAll('[data-tab],.nav-section-toggle')].filter(e=>e.getClientRects().length),heading=document.querySelector('#seasons-view h1');
     return {width:innerWidth,scroll:document.documentElement.scrollWidth,position:getComputedStyle(nav).position,
      left:rect.left,top:rect.top,widthNav:rect.width,height:rect.height,padding:parseFloat(getComputedStyle(document.body).paddingLeft),
      headingLeft:heading.getBoundingClientRect().left,links:links.map(e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,height:r.height}}),
      active:nav.querySelectorAll('[aria-current=page]').length};
    })()\`);
    if(layout.scroll>width)console.log(layout,await evaluate("[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1&&!e.closest('table,.hero-photo-window')).slice(0,15).map(e=>({tag:e.tagName,cls:e.className,right:e.getBoundingClientRect().right,width:e.getBoundingClientRect().width}))"));
    assert(layout.scroll<=width,'No page overflow');assert.equal(layout.active,1);
    if(width>=1100){
     assert.equal(layout.position,'fixed');assert.equal(layout.widthNav,208);assert.equal(layout.height,900);
     assert.equal(layout.padding,208);assert(layout.headingLeft>=208);
     layout.links.forEach((r,i)=>{assert(r.left>=0&&r.right<=208&&r.height>=44);if(i)assert(r.top>=layout.links[i-1].bottom);});
    }else{
     assert.equal(layout.position,'sticky');assert(layout.widthNav<=width&&layout.widthNav>=width-20);assert.equal(layout.padding,0);
     assert(layout.height<140,'Mobile header remains compact');
    }
    console.log(file,width,'navigation layout passed');
   }
   for(const width of [1440,1100,390]){
    await send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<800});
    for(const page of ['seasons','players','stats','rankings-teams','trivia','about']){
     await evaluate('location.hash='+JSON.stringify(page));await pause(200);
     const state=await evaluate(\`(()=>{const main=document.querySelector('main'),nav=document.querySelector('header.nav');return {
      active:nav.querySelector('[aria-current=page]')?.dataset.tab,scroll:document.documentElement.scrollWidth,
      mainLeft:main.getBoundingClientRect().left,navHeight:nav.getBoundingClientRect().height,
      aboutOffset:getComputedStyle(document.querySelector('.about-page')).getPropertyValue('--about-nav-top')
     }})()\`);
     assert.equal(state.active,page==='rankings-teams'?'rankings':page);
     if(state.scroll>width)console.log(page,width,state,await evaluate("[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1&&!e.closest('table,.hero-photo-window')).slice(0,12).map(e=>({tag:e.tagName,cls:e.className,right:e.getBoundingClientRect().right,width:e.getBoundingClientRect().width}))"));
     assert(state.scroll<=width,'No overflow on '+page);assert(state.mainLeft>=(width>=1100?208:0));
     if(page==='about'&&width>=1100)assert.equal(state.aboutOffset,'0px','About index does not use sidebar height as top offset');
     if((width===1440&&['seasons','players','about'].includes(page))||(width===390&&page==='seasons')){
      await evaluate("document.documentElement.style.scrollBehavior='auto';window.scrollTo(0,0)");await pause(150);
      const shot=await send('Page.captureScreenshot',{format:'png'});
      fs.writeFileSync(path.join(__dirname,'sidebar-'+page+'-'+width+'.png'),Buffer.from(shot.data,'base64'));
     }
    }
   }
   await evaluate("document.querySelector('header.nav [data-tab=players]').click()");await pause(500);
   assert.equal(await evaluate("document.querySelector('header.nav [aria-current=page]').dataset.tab"),'players','Navigation links work');
  }
  await send('Emulation.setDeviceMetricsOverride',{width:1440,height:400,deviceScaleFactor:1,mobile:false});
  await evaluate("document.querySelector('header.nav [data-tab=about]').focus()");
  const lastLink=await evaluate("(()=>{const r=document.querySelector('header.nav [data-tab=about]').getBoundingClientRect();return {top:r.top,bottom:r.bottom}})()");
  assert(lastLink.top>=0&&lastLink.bottom<=400,'Sidebar remains keyboard-accessible in short windows');
  // Each generated browser page must include the sidebar styling and correct active link.
  for(const page of ['players','stats','rankings','trivia','about']){
   await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
   await send('Page.navigate',{url:pathToFileURL(path.resolve(__dirname,'dist/'+page+'.html')).href});await pause(400);
   assert.equal(await evaluate("document.querySelector('header.nav [aria-current=page]').dataset.tab"),page);
   assert.equal(await evaluate("getComputedStyle(document.querySelector('header.nav')).position"),'fixed');
  }
  assert.deepEqual(errors,[],'No browser runtime errors');console.log('Sidebar, mobile navigation, page links and all generated pages passed.');
  await send('Browser.close');
 }finally{ws?.close();browser.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});
`);


