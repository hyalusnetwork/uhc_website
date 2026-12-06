const fs=require('node:fs');
const harness=fs.readFileSync('qa-profile-photos.cjs','utf8').split(' const manifest=JSON.parse')[0].replace('.mobile-scrollbar-grid-qa','../../analysis/modern-season-replays/edge-profile');
eval(harness+`
 const errors=[];
 ws.addEventListener('message',event=>{const data=JSON.parse(event.data);if(data.method==='Runtime.exceptionThrown')errors.push(data.params.exceptionDetails);});
 await send('Runtime.enable');
 for(const file of ['dist/index.html','../UHC.html']){
  await send('Page.navigate',{url:pathToFileURL(path.resolve(__dirname,file)).href+'#season-38'});await pause(900);
  for(const width of [390,1440]){
   await send('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:false});
   for(const season of [37,38,39]){
    await evaluate("document.querySelector('#search').value='s"+season+"';render()");
    const card='#season-'+season;
    assert(await evaluate("!!document.querySelector('"+card+" .season-animation-launch')"));
    const saved=await evaluate("document.querySelector('"+card+" tbody').innerHTML");
    await evaluate("document.querySelector('"+card+" .season-animation-launch').click();document.querySelector('"+card+" [data-replay-action=toggle]').click()");
    const options=await evaluate("(()=>{const c=document.querySelector('"+card+"');return {speed:c.querySelector('[data-replay-speed]').value,order:c.querySelector('[data-replay-order]').value,speeds:[...c.querySelector('[data-replay-speed]').options].map(o=>o.value),orders:[...c.querySelector('[data-replay-order]').options].map(o=>o.value),rows:c.querySelectorAll('tbody tr').length};})()");
    assert.equal(options.speed,'variable');assert.equal(options.order,'deaths');assert.deepEqual(options.speeds,['variable','60','90','150','300']);assert.deepEqual(options.orders,['deaths','teams','health']);
    assert.equal(options.rows,season===38?25:season===39?21:18);
    const seek=async time=>evaluate("(()=>{const input=document.querySelector('"+card+" [data-replay-seek]');input.value="+time+";input.dispatchEvent(new Event('input',{bubbles:true}));})()");
    await seek(0);
    if(season===38)assert.equal(await evaluate("document.querySelector('"+card+" [role=progressbar]').getAttribute('aria-valuenow')"),'200');
    await evaluate("document.querySelector('"+card+" [data-replay-action=next]').click()");
    assert(await evaluate("Number(document.querySelector('"+card+" [data-replay-seek]').value)>0"));
    if(season!==37){
     const heal=await evaluate("window.UHC_REPLAYS["+season+"].events.find(e=>e.kind==='heal'&&e.after>e.before)");
     await seek(heal.t);
     const hearts=await evaluate("document.querySelector('"+card+" [data-player=\\\""+heal.name+"\\\"]').closest('tr').querySelector('.replay-hearts').getAttribute('aria-label')");
     assert(hearts.startsWith((heal.after/2).toFixed(2)+' hearts'));
     const expiry=await evaluate("(()=>{const d=window.UHC_REPLAYS["+season+"],api=window.UHC_REPLAY_API;return d.events.find(e=>{if(e.kind!=='absorption-expire')return false;const p=api.snapshot("+season+",e.t-.00001).get(e.name);return !p.dead&&p.abs>0&&p.absToken===e.token;});})()");
     assert(expiry);await seek(expiry.t-.00001);
     assert(await evaluate("!!document.querySelector('"+card+" [data-player=\\\""+expiry.name+"\\\"]').closest('tr').querySelector('.replay-absorption')"));
     await seek(expiry.t);
     assert(await evaluate("!document.querySelector('"+card+" [data-player=\\\""+expiry.name+"\\\"]').closest('tr').querySelector('.replay-absorption')"));
    }
    for(const order of ['teams','health','deaths'])await evaluate("(()=>{const s=document.querySelector('"+card+" [data-replay-order]');s.value='"+order+"';s.dispatchEvent(new Event('change',{bubbles:true}));})()");
    await seek(await evaluate('window.UHC_REPLAYS['+season+'].end'));
    assert.equal(await evaluate("document.querySelector('"+card+" [data-replay-action=toggle]').textContent"),'Replay');
    assert.equal(await evaluate("document.querySelectorAll('"+card+" tr.replay-dead').length"),season===38?3:season===39?18:16);
    if(season!==37){
     assert.equal(await evaluate("document.querySelector('"+card+" .time-box strong').textContent"),season===38?'1:00:06':'1:49:25');
     assert.equal(await evaluate("document.querySelectorAll('"+card+" .replay-hearts--nonwinner').length"),season===38?19:0);
    }
    if(season===38){
     const boss=await evaluate("(()=>{const r=document.querySelector('"+card+" [data-boss-death]');return {now:r.querySelector('[role=progressbar]').getAttribute('aria-valuenow'),text:r.textContent};})()");
     assert.equal(boss.now,'0');assert(boss.text.includes('Nickitar')&&boss.text.includes('1:00:06'));
     await evaluate("document.querySelector('"+card+" [data-boss-death]').scrollIntoView({block:'center',behavior:'instant'})");await pause(300);
     const png=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync('E:/Games/Minecraft/UHC/analysis/modern-season-replays/boss-'+(file.startsWith('dist')?'hosted':'offline')+'-'+width+'.png',Buffer.from(png.data,'base64'));
    }
    assert(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),'No horizontal overflow');
    await seek(0);assert(await evaluate("[...document.querySelectorAll('"+card+" .replay-hearts')].every(h=>h.getAttribute('aria-label')==='10.00 hearts')"));
    await evaluate("document.querySelector('"+card+" .season-animation-launch').click()");
    assert.equal(await evaluate("document.querySelector('"+card+" tbody').innerHTML"),saved,'Restores exact static results');
    console.log(file,width,'S'+season,'controls, seeks, events, final results and layout passed');
   }
  }
 }
 assert.equal(errors.length,0,JSON.stringify(errors));
 }finally{ws?.close();browser.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
`);
