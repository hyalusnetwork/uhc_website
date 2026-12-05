const fs=require('node:fs');
const {decodePng}=require('./qa-directory-face-stability.cjs');
const harness=fs.readFileSync('qa-profile-photos.cjs','utf8').split(' const manifest=JSON.parse')[0].replace('.mobile-scrollbar-grid-qa','.cache/sitewide-face-grid-browser').replace("'--disable-gpu', ",'');
eval(harness+`
 if(!process.argv.includes('--routes-only'))for(const file of ['dist/players.html','../UHC.html']){
  await send('Page.navigate',{url:pathToFileURL(path.resolve(__dirname,file)).href+'#players'});await pause(600);
  await evaluate("(()=>{const c=document.createElement('canvas');c.width=c.height=24;const ctx=c.getContext('2d');for(let y=0;y<8;y++)for(let x=0;x<8;x++){ctx.fillStyle='rgb('+((x+1)*25)+','+((y+1)*25)+',40)';ctx.fillRect(x*3,y*3,3,3);}const image=new Image();image.id='qa-face-grid';image.className='face player-face';image.src=c.toDataURL();image.style.cssText='position:fixed;left:80px;top:100px;z-index:2147483647;outline:none;box-shadow:none;pointer-events:none';document.body.append(image);})()");
  for(const scale of [1,1.25,1.5,2]){
   await send('Emulation.setDeviceMetricsOverride',{width:1269+Math.round(scale*4),height:900,deviceScaleFactor:scale,mobile:false});await pause(150);
   for(const size of [16,24,32,40,104]){
    await evaluate("document.querySelector('#qa-face-grid').style.setProperty('--player-face-size','"+size+"px')");await pause(30);
    const rect=await evaluate("(()=>{const r=document.querySelector('#qa-face-grid').getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}})()");
    const pixels=Math.round(rect.width*scale);assert.equal(pixels%8,0,'Eight equal columns at scale '+scale);assert(Math.abs(rect.width*scale-pixels)<.03);
    const screenshot=(await send('Page.captureScreenshot',{format:'png'})).data,image=decodePng(screenshot),unit=pixels/8,x0=Math.round(rect.x*scale),y0=Math.round(rect.y*scale);
    // Exclude the perimeter covered by the production frame; check every interior pixel.
    for(let y=1;y<pixels-1;y++)for(let x=1;x<pixels-1;x++){
     const offset=((y0+y)*image.width+x0+x)*image.channels;
     if(image.pixels[offset]!==((Math.floor(x/unit)+1)*25)||image.pixels[offset+1]!==((Math.floor(y/unit)+1)*25)){
      console.log(JSON.stringify({scale,size,rect,pixels,x,y,actual:[...image.pixels.subarray(offset,offset+3)],unit:await evaluate("getComputedStyle(document.documentElement).getPropertyValue('--player-face-unit')")}));
      fs.writeFileSync('sitewide-face-grid-failure.png',Buffer.from(screenshot,'base64'));
     }
     assert.equal(image.pixels[offset],(Math.floor(x/unit)+1)*25,'No uneven columns or horizontal bleed');
     assert.equal(image.pixels[offset+1],(Math.floor(y/unit)+1)*25,'No uneven rows or vertical bleed');
    }
   }
   console.log(file,scale,'equal native pixel rows/columns passed');
  }
 }
 for(const [page,hash] of [['index','seasons'],['players','players'],['players','player-Enzo_'],['stats','stats'],['rankings','rankings-teams'],['rankings','rankings-players'],['trivia','trivia'],['about','about-crown']]){
  await send('Page.navigate',{url:pathToFileURL(path.resolve(__dirname,'dist/'+page+'.html')).href+'#'+hash});await pause(450);
  if(page==='stats')await evaluate("document.querySelector('[data-stats-choice=\\\"pvp\\\"]').click()");
  if(page==='about')await evaluate("document.querySelector('#crown-history-start').click();document.querySelector('#crown-history-skip').click()");
  const state=await evaluate("(()=>{const images=[...document.querySelectorAll('.player-face')].filter(e=>e.getBoundingClientRect().width>0),ratio=devicePixelRatio;return {count:images.length,valid:images.every(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return Math.abs(r.width*ratio/8-Math.round(r.width*ratio/8))<.005&&Math.abs(r.width-r.height)<.02&&s.borderWidth==='0px'&&s.flexShrink==='0';}),mobs:!pveIcon('Zombie').includes('player-face')}})()");
  assert(state.count>0,page+' renders player heads');assert(state.valid,page+' uses the shared device pixel grid');assert(state.mobs);
  console.log(page,hash,state.count,'shared player faces passed');
 }
 await send('Page.navigate',{url:pathToFileURL(path.resolve(__dirname,'dist/players.html')).href+'#players'});await pause(500);
 for(const width of [390,1440]){
  await send('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:width===390?3:1.25,mobile:width===390});await pause(150);
  const shot=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync('shared-player-faces-'+width+'.png',Buffer.from(shot.data,'base64'));
  assert(await evaluate('document.documentElement.scrollWidth<=innerWidth'),'Player directory fits mobile and desktop');
 }
 }finally{ws?.close();browser.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
`);
