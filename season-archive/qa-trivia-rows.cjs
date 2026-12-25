const assert=require('node:assert/strict'),path=require('node:path');
const {spawn}=require('node:child_process'),{pathToFileURL}=require('node:url');
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
(async()=>{
 const browser=spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',[
  '--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=9356',
  '--user-data-dir='+path.join(__dirname,'.trivia-rows-qa'),'about:blank'
 ],{windowsHide:true,stdio:'ignore'});
 let ws;
 try{
  let pages;
  for(let i=0;i<50;i++){try{pages=await fetch('http://127.0.0.1:9356/json').then(r=>r.json());break;}catch{await pause(200);}}
  assert(pages,'Headless Edge started');
  ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
  await new Promise(resolve=>ws.addEventListener('open',resolve,{once:true}));
  let id=0;const pending=new Map(),errors=[];
  ws.addEventListener('message',event=>{
   const m=JSON.parse(event.data);
   if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails);
   if(pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);}
  });
  const send=(method,params={})=>new Promise((resolve,reject)=>{
   const n=++id,timer=setTimeout(()=>reject(Error(method+' timed out')),15000);
   pending.set(n,m=>{clearTimeout(timer);m.error?reject(Error(m.error.message)):resolve(m.result);});
   ws.send(JSON.stringify({id:n,method,params}));
  });
  const evaluate=async expression=>{
   const r=await send('Runtime.evaluate',{expression,returnByValue:true});
   assert(!r.exceptionDetails,JSON.stringify(r.exceptionDetails));return r.result.value;
  };
  await send('Page.enable');await send('Runtime.enable');
  for(const file of ['dist/trivia.html','../UHC.html']){
   const url=pathToFileURL(path.resolve(__dirname,file)).href+(file.endsWith('UHC.html')?'#trivia':'');
   await send('Page.navigate',{url});
   for(let i=0;i<80;i++){
    await pause(100);
    if(await evaluate("!!document.querySelector('.trivia-row')"))break;
   }
   assert(await evaluate(`!document.querySelector('#trivia-summary')&&
    document.querySelectorAll('.trivia-record').length===UHC_TRIVIA.records.length&&
    document.querySelectorAll('.trivia-fact').length===UHC_TRIVIA.facts.length&&
    [...document.querySelectorAll('#trivia-view img')].every(img=>img.complete&&img.naturalWidth)`));
   assert(await evaluate(`(()=>{
    const toggle=getComputedStyle(document.querySelector('#trivia-toggle-all'),'::before');
    const bevel=getComputedStyle(document.querySelector('.trivia-controls .ore-select-bevel'),'::before');
    return toggle.bottom==='6px'&&toggle.backgroundImage===bevel.backgroundImage&&toggle.boxShadow===bevel.boxShadow;
   })()`),'Collapse all uses the shared OreUI face and trim');
   assert(await evaluate(`(()=>{
    const heads=id=>[...document.getElementById('trivia-detail-'+id).previousElementSibling.querySelectorAll('.trivia-head')].map(head=>head.dataset.chartTip).join(',');
    return heads('last-first')==='Axel__,k0ntraband,ButterDuckys,Karova'&&
     heads('overpowered-record')==='Axel__,Karova'&&
     heads('the-end')==='Happy_Guy555,Misrok,Caenum_,Nickitar,OyGod,Uncomfy_'&&
     [...document.querySelectorAll('.trivia-instances')].every(list=>{
      const rows=[...list.querySelectorAll('li')].map(li=>({
       season:Number(li.querySelector('.trivia-season-links a')?.textContent.slice(1)??Infinity),
       name:li.querySelector('.trivia-person')?.textContent??''
      }));
      return rows.every(({season,name},i)=>!i||season>rows[i-1].season||
       (season===rows[i-1].season&&name.localeCompare(rows[i-1].name,'en',{sensitivity:'base'})>=0));
     });
   })()`),'Preview heads and expanded lists follow season and player name order');
   for(const width of [1440,1280,1100,1050,940,850,768,740,700,600,430,390,375,360,320]){
    await send('Emulation.setDeviceMetricsOverride',{width,height:950,deviceScaleFactor:1,mobile:width<700});
    await pause(50);
    const metrics=await evaluate(`(()=>{
     const rows=[...document.querySelectorAll('.trivia-row')];
     return {
      heights:[...new Set(rows.map(r=>r.offsetHeight))],
      fonts:[...new Set(rows.map(r=>getComputedStyle(r.querySelector('button')).fontSize))],
      overlap:rows.some((r,i)=>i&&r.getBoundingClientRect().top<rows[i-1].getBoundingClientRect().bottom),
      overflow:document.documentElement.scrollWidth>innerWidth||rows.some(r=>r.scrollWidth>r.clientWidth)
     };
    })()`);
    assert(metrics.heights.length===1&&metrics.fonts.length===1&&!metrics.overlap&&!metrics.overflow,
     file+' at '+width+'px '+JSON.stringify(metrics));
    assert(await evaluate(`UHC_TRIVIA.records.filter(r=>r.holders.length>1&&r.holders.some(h=>h.name)).every(record=>{
     const row=document.getElementById('trivia-detail-'+record.id).previousElementSibling;
     const heads=[...row.querySelectorAll('.trivia-head')];
     const box=row.querySelector('.trivia-preview').getBoundingClientRect();
     return !row.querySelector('.trivia-more')&&record.holders.every(h=>[h.name,h.victim].filter(Boolean).every(name=>
      heads.some(head=>{
       const face=head.querySelector('img').getBoundingClientRect();
       return head.getAttribute('aria-label')===name&&head.dataset.chartTip===name&&
        face.width>=16&&face.left>=box.left-1&&face.right<=box.right+1&&face.top>=box.top&&face.bottom<=box.bottom;
      })
     ));
    })`),'All tied holders and victims visible at '+width);
    assert(await evaluate(`(()=>{
     const row=document.getElementById('trivia-detail-shortest-gap').previousElementSibling;
     const preview=row.querySelector('.trivia-preview').getBoundingClientRect();
     const links=[...row.querySelectorAll('.trivia-season-pairs a')];
     return row.querySelector('.trivia-result').textContent==='Same day'&&
      links.map(a=>a.hash).join(',')==='#season-24,#season-25,#season-38,#season-39'&&
      links.every(a=>{const r=a.getBoundingClientRect();return r.width>0&&r.left>=preview.left-1&&r.right<=preview.right+1});
    })()`),'Both tied season pairs visible at '+width);
    if(width!==1440&&width!==390&&width!==320)continue;
    assert(await evaluate(`(()=>{
     const first=document.querySelector('.trivia-group-toggle');
     scrollTo({top:500,behavior:'instant'});
     const top=first.getBoundingClientRect().top;
     const navBottom=innerWidth>=1100?0:document.querySelector('.nav').getBoundingClientRect().bottom;
     first.click();
     const collapsed=first.getAttribute('aria-expanded')==='false'&&document.getElementById(first.getAttribute('aria-controls')).hidden;
     first.click();
     scrollTo({top:0,behavior:'instant'});
     return top>=navBottom&&top<=navBottom+2&&collapsed;
    })()`),'Topic controls clear the navigation at '+width);
    assert(await evaluate(`(()=>{
     const buttons=[...document.querySelectorAll('.trivia-disclosure')];
     const sources=[...document.querySelectorAll('.trivia-sources,.trivia-sources details')];
     const before=buttons[0].closest('.trivia-row').offsetHeight;
     buttons.forEach(b=>b.click());
     sources.forEach(s=>s.open=true);
     const ordered=UHC_TRIVIA.records.filter(r=>r.id.startsWith('deadliest-')).every(record=>{
      const panel=document.getElementById('trivia-detail-'+record.id);
      const lists=panel.querySelectorAll('.trivia-deaths');
      return lists.length===record.holders.length&&record.holders.every(({season,deaths},i)=>{
       const rows=lists[i].querySelectorAll('li');
       return rows.length===deaths.length&&lists[i].ariaLabel.includes('Season '+season+' ')&&deaths.every((event,j)=>{
        const row=rows[j],name=row.querySelector('.trivia-person'),message=row.querySelector('.trivia-death-message');
        const person=name.getBoundingClientRect(),text=message.getBoundingClientRect();
        return row.querySelector('time').textContent===duration(event.seconds)&&name.textContent===event.name&&
         message.textContent===event.message&&text.height>0&&(innerWidth>=1000?text.left>=person.right:text.top>=person.bottom)&&
         (!j||row.getBoundingClientRect().top>=rows[j-1].getBoundingClientRect().bottom);
       });
      });
     });
     const seasonLinks=[...document.querySelectorAll('#trivia-detail-no-debuts > .trivia-season-links a')];
     const compact=seasonLinks.map(a=>a.textContent).join(',')==='S10,S15,S24,S25,S28,S31,S39'&&
      seasonLinks.every((a,i)=>a.offsetTop===seasonLinks[0].offsetTop&&(!i||a.offsetLeft-seasonLinks[i-1].offsetLeft<=48));
     const readable=buttons.every(b=>{
      const panel=document.getElementById(b.getAttribute('aria-controls'));
      return b.getAttribute('aria-expanded')==='true'&&!panel.hidden&&panel.innerText.trim()&&
       panel.scrollWidth<=panel.clientWidth&&b.closest('.trivia-row').offsetHeight===before;
     })&&document.documentElement.scrollWidth<=innerWidth&&
      document.querySelectorAll('#trivia-detail-community li').length===UHC_TRIVIA.facts.find(f=>f.id==='community').instances.length;
     buttons.forEach(b=>b.click());
     sources.forEach(s=>s.open=false);
     return readable&&ordered&&compact;
    })()`),'All expanded details readable at '+width);
   }
   assert(await evaluate(`(()=>{
    const search=document.querySelector('#trivia-search'),subject=document.querySelector('#trivia-subject');
    const filter=q=>{search.value=q;search.dispatchEvent(new Event('input'))};
    const toggle=document.querySelector('#trivia-toggle-all');
    toggle.click();
    if(toggle.textContent!=='Expand all'||document.querySelector('.trivia-group-items:not([hidden])'))return false;
    subject.value='seasons';subject.dispatchEvent(new Event('change'));
    if(!document.querySelector('#trivia-detail-most-players')||!document.querySelector('#trivia-detail-most-debuts'))return false;
    filter('Season 39');
    if(!document.querySelector('#trivia-detail-shortest-gap')||document.querySelector('#trivia-detail-longest-gap'))return false;
    filter('iRubarb');
    if(!document.querySelector('#trivia-detail-deadliest-minute'))return false;
    filter('was slain by KatieLAZ');
    if(!document.querySelector('#trivia-detail-deadliest-5-minutes'))return false;
    filter('');
    subject.value='ironman';subject.dispatchEvent(new Event('change'));
    if(document.querySelectorAll('.trivia-subject-group').length!==1||!document.querySelector('[data-subject=ironman] .trivia-row').offsetHeight)return false;
    subject.value='all';filter('unmatched-search-987');
    if(document.querySelector('#trivia-empty').hidden||!toggle.disabled)return false;
    filter('Season 27');
    if(!document.querySelector('#trivia-detail-most-distinct-pvp-killers'))return false;
    filter('half a heart');
    if(document.querySelectorAll('.trivia-entry').length!==1)return false;
    filter('Happy_Guy555');
    if(!document.querySelector('.trivia-preview a[href="#player-Happy_Guy555"]'))return false;
    filter('');
    return ['.trivia-preview a[href^="#player-"]','.trivia-result a','.trivia-preview a[href^="#season-"]'].every(selector=>{
     const link=document.querySelector(selector);
     link.scrollIntoView({block:'center',behavior:'instant'});
     const box=link.getBoundingClientRect();
     return document.elementFromPoint(box.left+box.width/2,box.top+box.height/2)===link;
    });
   })()`),'Search, filters, topic toggles and direct player/season links');
   console.log(file+' passed uniform row sizes, expanded details, links, controls and search from 320 to 1440px.');
  }
  assert.deepEqual(errors,[]);
  await send('Browser.close');
 }finally{ws?.close();browser.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});
