const fs=require('node:fs'),crypto=require('node:crypto');
const zlib=require('node:zlib');
function decodePng(base64){
 const bytes=Buffer.from(base64,'base64'),chunks=[];let width,height,channels;
 for(let offset=8;offset<bytes.length;){
  const length=bytes.readUInt32BE(offset),type=bytes.toString('ascii',offset+4,offset+8),data=bytes.subarray(offset+8,offset+8+length);
  if(type==='IHDR'){width=data.readUInt32BE(0);height=data.readUInt32BE(4);if(data[8]!==8||![2,6].includes(data[9]))throw Error('Unsupported screenshot PNG');channels=data[9]===6?4:3;}
  if(type==='IDAT')chunks.push(data);offset+=length+12;
 }
 const raw=zlib.inflateSync(Buffer.concat(chunks)),stride=width*channels,pixels=Buffer.alloc(stride*height);
 const paeth=(a,b,c)=>{const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;};
 for(let y=0;y<height;y++){
  const filter=raw[y*(stride+1)];
  for(let x=0;x<stride;x++){
   const a=x>=channels?pixels[y*stride+x-channels]:0,b=y?pixels[(y-1)*stride+x]:0,c=y&&x>=channels?pixels[(y-1)*stride+x-channels]:0;
   const predictor=[0,a,b,Math.floor((a+b)/2),paeth(a,b,c)][filter];
   pixels[y*stride+x]=(raw[y*(stride+1)+1+x]+predictor)&255;
  }
 }
 return {width,height,channels,pixels};
}
function faceHash(image,rect,scale){
 const x=Math.ceil(rect.x*scale),endX=Math.floor((rect.x+rect.width)*scale),y=Math.ceil(rect.y*scale),endY=Math.floor((rect.y+rect.height)*scale),hash=crypto.createHash('sha256');
 for(let row=y;row<endY;row++)hash.update(image.pixels.subarray((row*image.width+x)*image.channels,(row*image.width+endX)*image.channels));
 return hash.digest('hex');
}
const harness=fs.readFileSync('qa-profile-photos.cjs','utf8').split(' const manifest=JSON.parse')[0].replace('.mobile-scrollbar-grid-qa','.cache/face-stability-browser').replace("'--disable-gpu', ",'');
if(require.main===module)eval(harness+`
 const results=[];
 for(const file of ['dist/players.html','../UHC.html']){
  await send('Page.navigate',{url:pathToFileURL(path.resolve(__dirname,file)).href+'#players'});await pause(800);
  for(const scale of [1,1.25,1.5]){
   await send('Emulation.setDeviceMetricsOverride',{width:1269,height:900,deviceScaleFactor:scale,mobile:false});await pause(200);
   await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:5,y:5});await pause(200);
   const images=await evaluate("[...document.querySelectorAll('.directory-portrait .face')].slice(0,8).map(e=>{const r=e.getBoundingClientRect();return {x:r.x+2,y:r.y+2,width:r.width-4,height:r.height-4,scale:1}})");
   const baseline=decodePng((await send('Page.captureScreenshot',{format:'png'})).data);
   const before=images.map(rect=>faceHash(baseline,rect,scale));
   const changes=[];
   for(const index of [0,1,4]){
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:images[index].x+12,y:images[index].y+12});await pause(180);
    const clips=[],shot=decodePng((await send('Page.captureScreenshot',{format:'png'})).data);
    for(let i=0;i<images.length;i++)if(faceHash(shot,images[i],scale)!==before[i])clips.push(i);
    changes.push({hovered:index,changedFaces:clips});
   }
   const styles=await evaluate("(()=>{const tile=document.querySelectorAll('.player-introduction')[4],img=tile.querySelector('.face'),frame=tile.querySelector('.directory-portrait');return {imageSize:[img.naturalWidth,img.naturalHeight],imageRendering:getComputedStyle(img).imageRendering,hoverMatches:matchMedia('(hover:hover)').matches,hovered:tile.matches(':hover'),hoverFilter:getComputedStyle(tile,'::before').filter,frame:getComputedStyle(frame).boxShadow}})()");
   results.push({file,scale,changes,styles});
  }
 }
 fs.mkdirSync('.cache',{recursive:true});fs.writeFileSync('.cache/directory-face-stability-results.json',JSON.stringify(results,null,2));
 console.log(JSON.stringify(results.map(r=>({file:r.file,scale:r.scale,changedFaces:r.changes.flatMap(c=>c.changedFaces),hover:r.styles.hovered,hoverFilter:r.styles.hoverFilter})),null,2));
 assert(results.every(r=>r.changes.every(c=>c.changedFaces.length===0)),'Face pixels remain identical across hover transitions');
 }finally{ws?.close();browser.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
`);
module.exports={decodePng,faceHash};
