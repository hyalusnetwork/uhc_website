const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.join(__dirname,'dist'),byHash=new Map();
const digest=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const mime={webp:'image/webp',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',svg:'image/svg+xml',woff:'font/woff',woff2:'font/woff2'};
function index(directory){
 for(const file of fs.readdirSync(directory,{withFileTypes:true})){
  const absolute=path.join(directory,file.name);
  if(file.isDirectory())index(absolute);
  else if(mime[path.extname(file.name).slice(1)]){
   const hash=digest(fs.readFileSync(absolute));
   if(!byHash.has(hash))byHash.set(hash,path.relative(root,absolute).replaceAll('\\','/'));
  }
 }
}
index(root);
function externalize(text){
 return text.replace(/data:(image\/(?:webp|png|jpeg|svg\+xml)|font\/woff2?);base64,([A-Za-z0-9+/=]+)/g,(original,type,data)=>{
  const bytes=Buffer.from(data,'base64'),hash=digest(bytes);
  if(!byHash.has(hash)){
   const extension=Object.keys(mime).find(key=>mime[key]===type);
   const relative=`assets/${hash.slice(0,24)}.${extension}`;
   fs.mkdirSync(path.join(root,'assets'),{recursive:true});fs.writeFileSync(path.join(root,relative),bytes);byHash.set(hash,relative);
  }
  return byHash.get(hash);
 });
}
function embedUrls(css){
 return css.replace(/url\((['"]?)([^)'"\s]+)\1\)/g,(original,quote,url)=>{
  if(/^(?:data:|https?:|#|\/)/.test(url))return original;
  const absolute=path.resolve(root,url),type=mime[path.extname(absolute).slice(1)];
  if(!absolute.startsWith(root+path.sep)||!type)throw Error('Unsupported offline CSS asset: '+url);
  return `url("data:${type};base64,${fs.readFileSync(absolute).toString('base64')}")`;
 });
}
module.exports={externalize,embedUrls};
