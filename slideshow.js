"use strict";
(async function(){
 const box=document.getElementById('slideshow');
 if(!box)return;
 try{
  const base=String(window.SUPABASE_URL||'').trim().replace(/\/+$/,'');
  const key=String(window.SUPABASE_PUBLISHABLE_KEY||'').trim();
  if(!base||!key)return;
  const r=await fetch(base+'/rest/v1/gallery_items?select=*&order=created_at.desc&limit=24',{headers:{apikey:key,Accept:'application/json'},signal:AbortSignal.timeout(15000)});
  if(!r.ok)return;
  const all=await r.json();
  const items=(Array.isArray(all)?all:[]).filter(i=>i.media_type!=='video'&&i.media_url).slice(0,8);
  if(!items.length)return;
  const css=document.createElement('style');
  css.textContent='#slideshow{margin:32px 0}#slideshow h2{margin-bottom:14px}.ss{position:relative;border-radius:14px;overflow:hidden;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.1)}.ss-view{position:relative;aspect-ratio:16/9;max-height:520px;width:100%}.ss-view a{position:absolute;inset:0;opacity:0;transition:opacity .6s;display:flex;align-items:center;justify-content:center}.ss-view a.on{opacity:1}.ss-view img{max-width:100%;max-height:100%;object-fit:contain;display:block}.ss-cap{position:absolute;left:0;right:0;bottom:0;padding:26px 16px 12px;background:linear-gradient(transparent,rgba(0,0,0,.7));color:#fff;font-weight:600;pointer-events:none}.ss-nav{position:absolute;top:50%;transform:translateY(-50%);width:44px;height:44px;border-radius:50%;border:0;background:rgba(0,0,0,.45);color:#fff;font-size:26px;cursor:pointer;z-index:2}.ss-nav:hover{background:rgba(0,0,0,.7)}.ss-prev{left:10px}.ss-next{right:10px}.ss-dots{display:flex;gap:8px;justify-content:center;padding:10px}.ss-dots button{width:10px;height:10px;border-radius:50%;border:0;background:rgba(255,255,255,.3);cursor:pointer;padding:0}.ss-dots button.on{background:#fff}';
  document.head.append(css);
  const wrap=document.createElement('div');wrap.className='ss';
  const view=document.createElement('div');view.className='ss-view';
  const dots=document.createElement('div');dots.className='ss-dots';
  const slides=[],dotEls=[];
  items.forEach((it,n)=>{
   const a=document.createElement('a');a.href='galerija.html';a.setAttribute('aria-label',it.title||'Fotografija');
   const im=document.createElement('img');im.src=it.media_url;im.alt=it.title||'Fotografija';im.loading=n?'lazy':'eager';a.append(im);
   if(it.title){const c=document.createElement('div');c.className='ss-cap';c.textContent=it.title;a.append(c)}
   view.append(a);slides.push(a);
   const d=document.createElement('button');d.type='button';d.setAttribute('aria-label','Slika '+(n+1));d.onclick=()=>{go(n);restart()};dots.append(d);dotEls.push(d);
  });
  let cur=0,timer=null;
  const go=n=>{cur=(n+items.length)%items.length;slides.forEach((s,i)=>s.classList.toggle('on',i===cur));dotEls.forEach((d,i)=>d.classList.toggle('on',i===cur))};
  const restart=()=>{clearInterval(timer);if(items.length>1&&!matchMedia('(prefers-reduced-motion: reduce)').matches)timer=setInterval(()=>go(cur+1),5000)};
  wrap.append(view);
  if(items.length>1){
   const p=document.createElement('button'),n=document.createElement('button');
   p.type=n.type='button';p.className='ss-nav ss-prev';n.className='ss-nav ss-next';p.innerHTML='&#8249;';n.innerHTML='&#8250;';
   p.setAttribute('aria-label','Prethodna');n.setAttribute('aria-label','Sljedeća');
   p.onclick=()=>{go(cur-1);restart()};n.onclick=()=>{go(cur+1);restart()};
   wrap.append(p,n,dots);
   wrap.addEventListener('mouseenter',()=>clearInterval(timer));wrap.addEventListener('mouseleave',restart);
  }
  box.append(wrap);box.hidden=false;go(0);restart();
 }catch(e){console.warn('Slideshow:',e)}
})();
