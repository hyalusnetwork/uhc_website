const fs=require('node:fs');
const harness=fs.readFileSync('qa-mobile-season-tables.cjs','utf8').split('  for(const file of')[0]
 .replaceAll('9252','9257').replace('.mobile-season-tables-qa','.wiki-sidebar-style-qa');
eval(harness+`
 const sample=(reference)=>evaluate('('+function(reference){
  const group=document.querySelector(reference?'#p-useful-pages':'#nav-rankings');
  const style=(selector,properties,pseudo)=>{const s=getComputedStyle(group.querySelector(selector),pseudo);return Object.fromEntries(properties.map(p=>[p,s[p]]));};
  return {
   header:style(reference?'h3':'button',['backgroundImage','backgroundColor','paddingTop','paddingRight','paddingBottom','paddingLeft','borderBottomWidth','borderBottomStyle','borderBottomColor','fontSize','fontFamily','lineHeight','color']),
   label:style(reference?'h3 span':'.nav-section-label',['fontSize','fontWeight','paddingLeft']),
   marker:style(reference?'h3':'.nav-section-marker',['borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth','borderTopColor','marginRight','marginBottom','transform'],reference?'::before':null),
   panel:style(reference?'.vector-menu-content':'.wiki-menu-content',['backgroundColor','borderTopWidth','borderTopColor','borderLeftWidth','borderLeftColor','padding','margin']),
   list:style(reference?'ul':'.nav-section-links',['padding','margin','fontSize']),
   item:style('li',['padding','margin','fontSize','lineHeight']),
   link:style('li a',['padding','margin','fontSize','lineHeight','fontWeight','backgroundColor','color','textDecorationLine'])
  };
 }.toString()+')('+reference+')');
 await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
 await send('Page.navigate',{url:pathToFileURL(path.resolve(__dirname,'.wiki-sidebar-reference.html')).href});await pause(500);
 const original={};
 for(const collapsed of [true,false]){
  await evaluate("document.querySelector('#p-useful-pages').classList.toggle('collapsed',"+collapsed+");document.querySelector('.vector-menu-content').style.display="+JSON.stringify(collapsed?'none':'block'));
  original[collapsed]=await sample(true);
 }
 for(const file of ['dist/index.html','../UHC.html']){
  await send('Page.navigate',{url:pathToFileURL(path.resolve(__dirname,file)).href+'#seasons'});await pause(500);
  for(const collapsed of [true,false]){
   await evaluate('setRankingNavOpen('+!collapsed+')');await pause(350);
   const actual=await sample(false);
   const normalize=value=>{
    const copy=JSON.parse(JSON.stringify(value));
    for(const section of Object.values(copy)){
     for(const key of Object.keys(section))if(/color/i.test(key))delete section[key];
     delete section.backgroundImage;
    }
    for(const key of ['fontSize','paddingTop','paddingBottom','paddingLeft','paddingRight'])delete copy.header[key];
    delete copy.label.fontSize;
    return copy;
   };
   assert.deepEqual(normalize(actual),normalize(original[collapsed]),'Wiki dropdown structure preserved with requested size/color overrides');
   assert.equal(actual.header.backgroundColor,'rgb(72, 75, 81)','Original gray button palette');
   assert.equal(actual.header.fontSize,'14px');
   const trim=await evaluate("(()=>{const button=document.querySelector('#nav-rankings button'),reference=document.querySelector('header.nav [data-tab=trivia]');return {background:getComputedStyle(button).backgroundImage,shadow:getComputedStyle(button).boxShadow,referenceShadow:getComputedStyle(reference,'::before').boxShadow}})()");
   assert.equal(trim.background,'none','No gradient corner pixels');
   assert.equal(trim.shadow,trim.referenceShadow,'Continuous trim matches the existing buttons');
   if(file==='dist/index.html'){
    const shot=await send('Page.captureScreenshot',{format:'png',clip:{x:0,y:280,width:208,height:300,scale:2}});
    fs.writeFileSync(path.join(__dirname,'ranking-trim-'+(collapsed?'closed':'open')+'.png'),Buffer.from(shot.data,'base64'));
   }
   assert.equal(await evaluate("document.querySelector('#nav-rankings button').getBoundingClientRect().height"),48,'52px header including its 2px outer borders');
   console.log(file,collapsed?'closed':'open','Wiki styling preserved with the previous palette and button size');
  }
  await evaluate("location.hash='rankings-teams'");await pause(350);
  assert.equal((await sample(false)).header.backgroundColor,'rgb(66, 94, 128)','Original blue active-button palette');
 }
 await send('Browser.close');
 }finally{ws?.close();browser.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});
`);
