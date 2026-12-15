"use strict";
(async function(){
 const root=document.getElementById('event-banner');if(!root)return;
 const base=String(window.SUPABASE_URL||'').trim().replace(/\/+$/,'');
 const key=String(window.SUPABASE_PUBLISHABLE_KEY||'').trim();
 if(!base||!key||base.includes('PASTE_')||key.includes('PASTE_'))return;
 const css=document.createElement('style');
 css.textContent='#event-banner{margin:0 0 40px}.evb-head{display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap}.evb-head h2{margin:0 0 14px}.evb-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}.evb-card{position:relative;display:block;padding:18px 20px;border-radius:16px;text-decoration:none;color:inherit;background:linear-gradient(135deg,rgba(124,92,255,.24),rgba(38,208,168,.12));border:1px solid rgba(124,92,255,.45);transition:transform .15s,border-color .15s}.evb-card:hover{transform:translateY(-2px);border-color:#26d0a8}.evb-card h3{margin:6px 0 8px;font-size:1.15rem}.evb-card p{margin:2px 0;font-size:.92rem;color:#c3cee9}.evb-card .evb-date{color:#7ae3c6;font-size:.9rem}.evb-badge{display:inline-block;margin-bottom:6px;padding:2px 10px;border-radius:999px;background:#26d0a8;color:#07201a;font-size:.72rem;font-weight:700;letter-spacing:.04em;text-transform:uppercase}.evb-seats{margin-top:8px!important;font-weight:600;color:#eef1ff!important}';
 document.head.append(css);
 const mk=(t,x,c)=>{const n=document.createElement(t);if(x!=null)n.textContent=x;if(c)n.className=c;return n;};
 const slug=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 const H={apikey:key,Accept:'application/json'};
 try{
  const today=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
  const r=await fetch(base+'/rest/v1/events?select=*&event_date=gte.'+today+'&order=event_date.asc,event_time.asc&limit=10',{headers:H,cache:'no-store',signal:AbortSignal.timeout(15000)});
  if(!r.ok)return;
  const all=await r.json();if(!Array.isArray(all))return;
  const now=new Date();
  const up=all.filter(e=>new Date(e.event_date+'T'+String(e.event_time).slice(0,5)+':00')>=now).slice(0,3);
  if(!up.length)return;
  const counts={};
  try{const c=await fetch(base+'/rest/v1/rpc/event_signup_counts',{method:'POST',headers:{...H,'Content-Type':'application/json'},body:'{}',signal:AbortSignal.timeout(15000)});if(c.ok)(await c.json()).forEach(x=>{counts[x.event_id]=Number(x.taken)||0});}catch{}
  const head=mk('div',null,'evb-head');
  head.append(mk('h2','Nadolazeći događaji'));
  const all2=mk('a','Svi događaji →');all2.href='dogadaji.html';head.append(all2);
  const grid=mk('div',null,'evb-grid');
  up.forEach((e,i)=>{
   const id='d-'+slug(e.event_date+'T'+String(e.event_time)+'-'+e.title);
   const a=mk('a',null,'evb-card');a.href='dogadaji.html#'+id;
   const d0=new Date();d0.setHours(0,0,0,0);
   const d1=new Date(e.event_date+'T00:00:00');
   const diff=Math.round((d1-d0)/86400000);
   const label=diff===0?'Danas':diff===1?'Sutra':(i===0?'Sljedeći':'');
   if(label)a.append(mk('span',label,'evb-badge'));
   const when=new Date(e.event_date+'T12:00:00').toLocaleDateString('hr-HR',{weekday:'long',day:'numeric',month:'long'})+' · '+String(e.event_time).slice(0,5);
   a.append(mk('div',when,'evb-date'),mk('h3',e.title));
   if(e.location)a.append(mk('p','📍 '+e.location));
   const cap=e.capacity?Number(e.capacity):null,taken=counts[e.id]||0;
   if(e.is_private)a.append(mk('p','🔒 Privatni događaj','evb-seats'));
   else if(cap)a.append(mk('p','Slobodno mjesta: '+Math.max(cap-taken,0)+' / '+cap,'evb-seats'));
   else a.append(mk('p','Prijavljeno osoba: '+taken,'evb-seats'));
   grid.append(a);
  });
  root.replaceChildren(head,grid);
  root.hidden=false;
 }catch(e){console.warn('Banner događaja:',e);}
})();
