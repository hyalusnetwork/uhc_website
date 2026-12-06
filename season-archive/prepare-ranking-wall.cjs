const fs=require('node:fs'),path=require('node:path');
module.exports=html=>{
 const textures=[...html.matchAll(/--block-texture:url\(([^)]+)\)/g)].map(m=>m[1]);
 if(!textures.length)throw Error('Ranking wall has no textures');
 const defs=textures.map((file,i)=>{
  const absolute=path.resolve(__dirname,'dist',file);
  if(!absolute.startsWith(path.join(__dirname,'dist')+path.sep))throw Error('Ranking texture outside dist');
  return `<image id="t${i}" width="16" height="16" href="data:image/webp;base64,${fs.readFileSync(absolute).toString('base64')}"/>`;
 }).join('');
 const palette=[...textures.keys(),...textures.slice(0,11).keys()];let seed=329041,tiles='';
 for(let y=0;y<384;y+=16)for(let x=0;x<512;x+=16){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const texture=palette[Math.floor(seed/2**32*palette.length)];
  tiles+=`<use href="#t${texture}" x="${x}" y="${y}"/><rect x="${x}" y="${y+15}" width="16" height="1" fill="#111318" fill-opacity=".15"/><rect x="${x+15}" y="${y}" width="1" height="16" fill="#111318" fill-opacity=".15"/>`;
 }
 const file='images/ranking-wall.svg';
 fs.writeFileSync('dist/'+file,`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="384" shape-rendering="crispEdges"><defs>${defs}</defs>${tiles}</svg>`);
 return file;
};
