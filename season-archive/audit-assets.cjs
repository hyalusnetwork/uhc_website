const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.join(__dirname,'dist'),files=[];
function walk(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const absolute=path.join(dir,entry.name);if(entry.isDirectory())walk(absolute);else{const bytes=fs.readFileSync(absolute);files.push({path:path.relative(root,absolute).replaceAll('\\','/'),bytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex')});}}}
walk(root);
const hashes=new Map();for(const f of files){if(!hashes.has(f.sha256))hashes.set(f.sha256,[]);hashes.get(f.sha256).push(f.path);}
const duplicates=[...hashes.values()].filter(group=>group.length>1),missing=[];
const exists=url=>fs.existsSync(path.join(root,url.split(/[?#]/)[0]));
const local=url=>url&&!/^(?:[a-z]+:|\/|#)/i.test(url);
for(const file of files.filter(f=>/\.(html|css)$/.test(f.path))){
 const text=fs.readFileSync(path.join(root,file.path),'utf8');
 const urls=file.path.endsWith('.css')?[...text.matchAll(/url\(['"]?([^'"\s)]+)['"]?\)/g)].map(m=>m[1]):[...text.matchAll(/\b(?:src|href)="([^"]+)"/g)].map(m=>m[1]);
 for(const url of urls)if(local(url)&&!exists(url))missing.push({file:file.path,url});
}
const pageFiles=files.filter(f=>f.path.endsWith('.html'));
const report={files:files.length,totalBytes:files.reduce((n,f)=>n+f.bytes,0),pages:pageFiles.map(f=>({path:f.path,bytes:f.bytes,embeddedImageOccurrences:(fs.readFileSync(path.join(root,f.path),'utf8').match(/data:image/g)||[]).length})),duplicateFiles:duplicates,missingReferences:missing,largest:files.slice().sort((a,b)=>b.bytes-a.bytes).slice(0,20),inventory:files};
fs.writeFileSync(path.join(__dirname,'asset-audit.json'),JSON.stringify(report,null,2)+'\n');
assert.equal(duplicates.length,0,'Byte-identical production assets');assert.equal(missing.length,0,'Missing HTML/CSS assets: '+JSON.stringify(missing));
for(const p of report.pages){assert(p.bytes<100000,'Unexpectedly large hosted HTML: '+p.path);assert.equal(p.embeddedImageOccurrences,0,'Images embedded in hosted HTML: '+p.path);}
console.log(`Audited ${report.files} production files (${report.totalBytes} bytes); no byte-identical files, missing HTML/CSS references or embedded hosted images.`);
