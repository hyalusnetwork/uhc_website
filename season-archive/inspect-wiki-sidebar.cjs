const fs=require('node:fs');
const harness=fs.readFileSync('qa-mobile-season-tables.cjs','utf8').split('  for(const file of')[0]
 .replaceAll('9252','9256').replace('.mobile-season-tables-qa','.wiki-sidebar-qa');
eval(harness+`
 await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
 await send('Page.navigate',{url:pathToFileURL(path.resolve(__dirname,'.wiki-sidebar-reference.html')).href});await pause(600);
 for(const collapsed of [false,true]){
  await evaluate("document.querySelector('#p-useful-pages').classList.toggle('collapsed',"+collapsed+");document.querySelector('.vector-menu-content').style.display="+JSON.stringify(collapsed?'none':'block'));
  console.log(collapsed?'CLOSED':'OPEN',await evaluate("(()=>{const selectors=['#p-useful-pages','h3','h3 span','.vector-menu-content','ul','li','li a'];return Object.fromEntries(selectors.map(selector=>{const e=document.querySelector(selector),s=getComputedStyle(e),r=e.getBoundingClientRect();return [selector,{height:r.height,width:r.width,font:s.font,fontSize:s.fontSize,lineHeight:s.lineHeight,padding:s.padding,margin:s.margin,border:s.border,background:s.background,color:s.color,boxSizing:s.boxSizing}]}))})()"));
 }
 await send('Browser.close');
 }finally{ws?.close();browser.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});
`);
