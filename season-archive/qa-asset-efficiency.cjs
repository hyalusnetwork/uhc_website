const fs=require('node:fs'),http=require('node:http');
fs.mkdirSync('../../analysis/asset-efficiency',{recursive:true});
const harness=fs.readFileSync('qa-profile-photos.cjs','utf8').split(' const manifest=JSON.parse')[0].replace('.mobile-scrollbar-grid-qa','../../analysis/asset-efficiency/edge-profile');
eval(harness+`
 const failures=[],errors=[];
 const server=http.createServer((req,res)=>{
  const relative=decodeURIComponent(req.url.split('?')[0]).replace(/^\\//,'')||'index.html';
  const target=path.resolve('dist',relative);
  if(!target.startsWith(path.resolve('dist')+path.sep)||!fs.existsSync(target)){failures.push(relative);res.writeHead(404);res.end();return;}
  const type={'.js':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.webp':'image/webp'}[path.extname(target)]||'application/octet-stream';
  res.writeHead(200,{'Content-Type':type});res.end(fs.readFileSync(target));
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
 ws.addEventListener('message',event=>{const d=JSON.parse(event.data);if(d.method==='Runtime.exceptionThrown')errors.push(d.params.exceptionDetails);});
 await send('Runtime.enable');
 for(const width of [390,1440]){
  await send('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:false});
  for(const page of ['index','players','stats','rankings','trivia','about','offline']){
   const url=page==='offline'?pathToFileURL(path.resolve('../UHC.html')).href:'http://127.0.0.1:'+server.address().port+'/'+page+'.html';
   await send('Page.navigate',{url});await pause(500);
   assert(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),page+' overflow');
   assert(await evaluate("!document.querySelector('img[src=undefined]')"));
   if(page==='index'||page==='offline'){
    await evaluate("location.hash='#season-38';document.querySelector('#search').value='s38';render()");await pause(80);
    await evaluate("document.querySelector('#season-38 .season-animation-launch').click();document.querySelector('#season-38 [data-replay-action=toggle]').click();(()=>{const s=document.querySelector('#season-38 [data-replay-seek]');s.value=s.max;s.dispatchEvent(new Event('input',{bubbles:true}));})()");
    assert.equal(await evaluate("document.querySelector('#season-38 [role=progressbar]').getAttribute('aria-valuenow')"),'0');
    await evaluate("document.querySelector('#season-38 .season-animation-launch').click()");
   }
   console.log(width,page,'loaded without overflow or runtime exceptions');
  }
 }
 assert.deepEqual(failures,[],'Failed local asset requests');assert.equal(errors.length,0,JSON.stringify(errors));
 }finally{await new Promise(resolve=>server.close(resolve));}
 }finally{ws?.close();browser.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
`);
