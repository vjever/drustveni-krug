"use strict";
(()=>{
 const app=document.getElementById('app-panel');
 const tabs=app&&app.querySelector('.tabs');
 if(!app||!tabs)return;
 const $=id=>document.getElementById(id);
 const makeTab=(key,label)=>{
  const b=document.createElement('button');
  b.type='button';b.className='btn secondary';b.dataset.tab=key;b.textContent=label;
  tabs.append(b);return b;
 };
 const galleryLink=[...tabs.querySelectorAll('a')].find(a=>a.href.includes('galerija-admin.html'));
 if(galleryLink){
  const b=makeTab('gallery','Galerija');
  galleryLink.replaceWith(b);
 }
 const createFramePanel=(id,title,src)=>{
  const section=document.createElement('section');
  section.id=id;section.className='panel hidden';
  const frame=document.createElement('iframe');
  frame.title=title;frame.loading='lazy';frame.src='about:blank';
  frame.dataset.src=src;frame.dataset.loaded='false';
  frame.style.cssText='display:block;width:100%;min-height:850px;height:1100px;border:0;border-radius:10px;background:#0d1020';
  frame.addEventListener('load',()=>{
   if(frame.src==='about:blank')return;
   try{
    const doc=frame.contentDocument;
    if(!doc)return;
    doc.querySelectorAll('a[href="admin.html"]').forEach(a=>a.target='_top');
    // U ugrađenim prikazima glavna administracija već prikazuje navigaciju i prijavu.
    const compact=document.createElement('style');
    compact.textContent=frame.dataset.src.startsWith('galerija-admin.html')
     ? 'body>header,body>footer{display:none!important} main.wrap>h1{display:none!important} main.wrap{padding-top:0!important}'
     : '.stats-nav,.stats-wrap>h1,#app>.tabs,#members-tab-panel>p{display:none!important} .stats-wrap{padding-top:0!important}';
    doc.head.append(compact);
    if(active==='members'||active==='matches')syncInnerTab(active);
    const resize=()=>{
     const h=Math.max(850,doc.documentElement.scrollHeight,doc.body?doc.body.scrollHeight:0);
     frame.style.height=h+'px';
    };
    resize();
    if(typeof ResizeObserver!=='undefined'){
     const observer=new ResizeObserver(resize);
     observer.observe(doc.documentElement);
     if(doc.body)observer.observe(doc.body);
    }
    frame.contentWindow.addEventListener('resize',resize);
   }catch(e){console.warn('Ugrađeni admin okvir nije moguće prilagoditi:',e);}
  });
  section.append(frame);app.append(section);
  return {section,frame};
 };
 const members=createFramePanel('members-embed-section','Članovi','rezultati-admin.html#members');
 const matches=members;
 const gallery=createFramePanel('gallery-embed-section','Galerija','galerija-admin.html');
 const panels={
  overview:$('overview-section'),
  games:$('games-section'),
  events:$('events-section'),
  requests:$('requests-section'),
  'activity-log':$('activity-log-section'),
  members:members.section,
  matches:members.section,
  gallery:gallery.section
 };
 const frames={members:members.frame,matches:members.frame,gallery:gallery.frame};
 let active='';
 function syncInnerTab(key){
  if(key!=='members'&&key!=='matches')return;
  try{
   const frame=frames[key];
   const button=frame.contentDocument&&frame.contentDocument.querySelector('[data-admin-view="'+key+'"]');
   if(button)button.click();
  }catch(e){console.warn('Nije moguće promijeniti ugrađenu karticu:',e);}
 }
 function loadFrame(key){
  const frame=frames[key];
  if(!frame)return;
  const target=key==='matches'?'rezultati-admin.html#matches':frame.dataset.src;
  if(frame.dataset.loaded!=='true'){
   frame.dataset.loaded='true';frame.src=target;
  }else if(key==='matches'||key==='members'){
   syncInnerTab(key);
  }
 }
 function show(key){
  if(!panels[key])return;
  active=key;
  Object.values(panels).filter(Boolean).forEach(p=>p.classList.add('hidden'));
  const selected=panels[key];
  selected.classList.remove('hidden');
  tabs.querySelectorAll('[data-tab]').forEach(b=>{
   const on=b.dataset.tab===key;
   b.classList.toggle('active',on);b.classList.toggle('secondary',!on);
  });
  if(key==='members'||key==='matches'||key==='gallery')loadFrame(key);
  if(key==='overview'&&typeof window.dkAdminRefreshOverview==='function')window.dkAdminRefreshOverview();
 }
 tabs.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>{
  const key=b.dataset.tab;
  if(key!=='members'&&key!=='matches'&&key!=='gallery'){
   members.section.classList.add('hidden');
   gallery.section.classList.add('hidden');
  }
  show(key);
 }));
 const observer=new MutationObserver(()=>{
  if(app.classList.contains('hidden')){
   [members.frame,gallery.frame].forEach(frame=>{
    frame.dataset.loaded='false';frame.src='about:blank';
   });
  }
 });
 observer.observe(app,{attributes:true,attributeFilter:['class']});
 // Start with the existing default view, without changing its loading behavior.
 show('overview');
})();
