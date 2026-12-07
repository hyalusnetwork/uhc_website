// Store each bitmap/font once, sharing its local Blob URL across markup, CSS and JS.
// The resulting document is still self-contained and makes no asset requests.
function deduplicateOfflineAssets(html){
 const assets=[],ids=new Map();
 const compact=html.replace(/data:(?:image\/[a-z0-9.+-]+|font\/woff2?);base64,[A-Za-z0-9+/=]+/gi,url=>{
  if(!ids.has(url)){ids.set(url,assets.length);assets.push(url);}
  return 'uhc-local-asset:'+ids.get(url);
 });
 const mainStart=compact.lastIndexOf('<script>'),mainEnd=compact.indexOf('</script>',mainStart);
 if(mainStart<0||mainEnd<0)throw Error('Offline application script not found');
 const main=compact.slice(mainStart+8,mainEnd);
 let document=compact.slice(0,mainStart)+compact.slice(mainEnd+9);
 document=document.replace(/url\((['"]?)uhc-local-asset:(\d+)\1\)/g,'var(--uhc-local-asset-$2)')
  .replace(/url\(&quot;uhc-local-asset:(\d+)&quot;\)/g,'var(--uhc-local-asset-$1)')
  .replace(/\b(src|href)="uhc-local-asset:(\d+)"/g,'data-uhc-$1="$2"');
 if(document.includes('uhc-local-asset:'))throw Error('Unhandled offline media reference');
 const registry=`<script>window.UHC_LOCAL_ASSETS=${JSON.stringify(assets)}.map(data=>{const comma=data.indexOf(','),raw=atob(data.slice(comma+1)),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);return URL.createObjectURL(new Blob([bytes],{type:data.slice(5,data.indexOf(';'))}));});window.UHC_LOCAL_ASSETS.forEach((url,id)=>document.documentElement.style.setProperty('--uhc-local-asset-'+id,'url("'+url+'")'));</script>`;
 const boot=`<script>for(const element of document.querySelectorAll('[data-uhc-src],[data-uhc-href]')){for(const attribute of ['src','href']){const id=element.getAttribute('data-uhc-'+attribute);if(id!==null){element.setAttribute(attribute,window.UHC_LOCAL_ASSETS[Number(id)]);element.removeAttribute('data-uhc-'+attribute);}}}const application=document.createElement('script');application.textContent=${JSON.stringify(main).replaceAll('<','\\u003c')}.replace(/uhc-local-asset:(\\d+)/g,(_,id)=>window.UHC_LOCAL_ASSETS[Number(id)]);document.body.appendChild(application);</script>`;
 return document.replace('<head>','<head>'+registry).replace('</body>',boot+'</body>');
}
module.exports={deduplicateOfflineAssets};
