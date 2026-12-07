const fs=require('node:fs');
const harness=fs.readFileSync('qa-mobile-season-tables.cjs','utf8').split('  for(const file of')[0]
 .replaceAll('9252','9259').replace('.mobile-season-tables-qa','.resource-cleanup-qa');
eval(harness+`
 const baseline=path.resolve(__dirname,'../../verification/website-resource-cleanup/styles.json');
 const snapshots={};
 let offlineURL=null;const offlineRequests=[];
 await send('Network.enable');
 ws.addEventListener('message',event=>{const message=JSON.parse(event.data);if(message.method==='Network.requestWillBeSent'&&offlineURL){const url=message.params.request.url;if(/^(https?:|file:)/.test(url)&&url.split('#')[0]!==offlineURL)offlineRequests.push(url);}});
 for(const file of ['dist/index.html','../UHC.html']){
  offlineURL=file==='../UHC.html'?pathToFileURL(path.resolve(__dirname,file)).href:null;
  await send('Page.navigate',{url:pathToFileURL(path.resolve(__dirname,file)).href+'#seasons'});await pause(900);
  for(const width of [320,390,800,1100,1440]){
   await send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<=800});await pause(150);
   for(const page of ['seasons','players','stats','rankings-teams','rankings-players','trivia','about']){
    await evaluate('location.hash='+JSON.stringify(page));await pause(180);
    const snapshot=await evaluate('('+function(){
     const selectors=['header.nav','header.nav [data-tab=stats]','#nav-rankings button','.nav-section-links','.nav-section-links a','.season-top','.season-number','.season-date-line','.season-date-line h3','.season-date-line .time-box','.season-header-actions','.season-header-roster','.season-header-roster>.faces','.season-header-button','.season-top .season-animation-launch','.season-card td','.season-card .death','.players-heading','.stats-header','.rankings-header','.about-index'];
     const properties=['display','position','gridTemplateColumns','gridTemplateRows','flexDirection','alignItems','gap','padding','margin','font','border','color','backgroundColor','boxShadow','width','height'];
     return Object.fromEntries(selectors.map(selector=>{const el=document.querySelector(selector);if(!el)return [selector,null];const style=getComputedStyle(el);return [selector,Object.fromEntries(properties.map(p=>[p,style[p]]))];}));
    }.toString()+')()');
    snapshots[file+':'+width+':'+page]=snapshot;
   }
  }
  await evaluate("location.hash='seasons'");await pause(200);
  const images=await evaluate("[...document.images].filter(i=>i.getClientRects().length&&(!i.complete||i.naturalWidth===0)).map(i=>i.getAttribute('src')).slice(0,10)");
  assert.deepEqual(images,[],'Visible images load in '+file);
  if(process.argv.includes('--verify')){
   await evaluate("document.querySelector('.season-animation-launch').click()");await pause(200);
   assert(await evaluate("document.querySelector('.season-replaying .season-replay-controls').hidden===false"),'Replay opens');
   await evaluate("location.hash='player-Enzo_'");await pause(650);
   assert(await evaluate("(()=>{const first=document.querySelector('.profile-photo-card:not(.profile-photo-clone) img');return first&&first.complete&&first.naturalWidth>0&&document.querySelector('.profile-photo-backdrop img.is-current').src===first.src})()"),'Profile photos and backdrop load and agree');
   assert(await evaluate("window.UHC_ICONS.apple===window.UHC_ICONS['golden-apple']&&window.UHC_ICONS.armor===window.UHC_ICONS['iron-chestplate']"),'Icon aliases share the same payload');
   if(offlineURL){const shot=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.resolve(__dirname,'../../verification/website-resource-cleanup/offline-after.png'),Buffer.from(shot.data,'base64'));}
  }
 }
 assert.deepEqual(offlineRequests,[],'Offline file needs no external asset requests');
 assert.deepEqual(errors,[],'No runtime errors');
 if(process.argv.includes('--record')){fs.writeFileSync(baseline,JSON.stringify(snapshots,null,2));console.log('Recorded '+Object.keys(snapshots).length+' layout states');}
 else if(fs.existsSync(baseline)){
  const before=JSON.parse(fs.readFileSync(baseline,'utf8'));const changes=[];
  for(const [key,state]of Object.entries(snapshots))for(const [selector,style]of Object.entries(state)){
   if(!style||!before[key]?.[selector])continue;
   for(const [property,value]of Object.entries(style)){
    if(property==='gap'&&!['flex','inline-flex','grid','inline-grid'].includes(style.display))continue;
    if(value!==before[key][selector][property])changes.push({key,selector,property,before:before[key][selector][property],after:value});
   }
  }
  assert.deepEqual(changes,[],'Consolidation preserves computed styles');console.log('All '+Object.keys(snapshots).length+' layout states match; images and replay passed');
 }
 else console.log('Image, replay, profile-photo and offline-request checks passed; no local layout baseline is available.');
 await send('Browser.close');
 }finally{ws?.close();browser.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});
`);
