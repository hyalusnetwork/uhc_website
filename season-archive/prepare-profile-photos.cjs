const fs=require('node:fs');
const photos=require('./current-player-names.cjs').currentNames(JSON.parse(fs.readFileSync('references/profile-photos.json','utf8')));
const ids=new Set();
for(const photo of photos){
 if(!Number.isInteger(photo.season)||photo.season<1)throw Error('Missing photo season '+photo.id);
 if(ids.has(photo.id)||photo.id===26||!photo.players.length)throw Error('Invalid photo '+photo.id);
 if(photo.hero!==undefined&&typeof photo.hero!=='boolean')throw Error('Invalid hero setting '+photo.id);
 ids.add(photo.id);
 photo.src=`images/hero-season-${photo.id}.webp`;
 if(!fs.existsSync('dist/'+photo.src))throw Error('Missing photo '+photo.id);
}
fs.writeFileSync('dist/profile-photos-data.js','window.UHC_PROFILE_PHOTOS = '+JSON.stringify(photos)+';');
let html=fs.readFileSync('dist/index.html','utf8');
const duplicate='data:image/webp;base64,'+fs.readFileSync('source-assets/retired/images/hero-season-26.webp').toString('base64');
html=html.replace(/<img\b[^>]*>/g,img=>img.includes('src="'+duplicate+'"')||img.includes('src="images/hero-season-26.webp"')?'':img);
// Explicit selections share the bio asset; omitted hero settings preserve older selections.
const managed=photos.filter(photo=>photo.hero!==undefined);
html=html.replace(/(<div class="hero-photo-group">)([\s\S]*?)(<\/div>)/g,(_,open,images,close)=>{
 images=images.replace(/<img\b[^>]*>/g,img=>managed.some(photo=>img.includes('="'+photo.src+'"'))?'':img);
 const additions=managed.filter(photo=>photo.hero).map(photo=>`<img src="${photo.src}" alt="" width="${photo.width}" height="${photo.height}" decoding="async" draggable="false">`).join('');
 return open+(images+additions).replace(/(?:data-hero|src)="images\/hero-season-/g,'data-hero="images/hero-season-')+close;
});
if(!/src="profile-photos-data\.js(?:\?[^"\s]*)?"/.test(html))html=html.replace(/<script defer src="players\.js(?:\?[^"\s]*)?"><\/script>/,'<script defer src="profile-photos-data.js"></script><script defer src="players.js"></script>');
fs.writeFileSync('dist/index.html',html);
module.exports=photos;
