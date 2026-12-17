"use strict";
(()=>{
const mk=(t,x,c)=>{const n=document.createElement(t);if(x!=null)n.textContent=x;if(c)n.className=c;return n;};
const inp=(type,attrs)=>{const i=document.createElement('input');i.type=type;Object.assign(i,attrs||{});return i;};
const field=(label,input)=>{const l=mk('label',label+' ');l.style.cssText='display:block;margin:10px 0';input.style.cssText='display:block;width:100%;margin-top:4px;box-sizing:border-box';l.append(input);return l;};
const pill="display:inline-flex;align-items:center;gap:6px;padding:7px 14px;border:1px solid rgba(167,139,250,.55);border-radius:999px;background:rgba(124,92,255,.14);color:#e9e5ff;cursor:pointer;font:600 .78rem/1 'Trebuchet MS','Segoe UI',system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase";
let dlg,form,title,msg,send,date,time,pl,nm,ct,note,hp,cur,vis,have,haveField,sync;
function build(){
dlg=document.createElement('dialog');
const st=document.createElement('style');st.textContent='dialog input[type=date]::-webkit-calendar-picker-indicator,dialog input[type=time]::-webkit-calendar-picker-indicator{filter:invert(1) brightness(1.4);opacity:1;cursor:pointer;padding:4px;border-radius:6px}dialog input[type=date]::-webkit-calendar-picker-indicator:hover,dialog input[type=time]::-webkit-calendar-picker-indicator:hover{background:rgba(255,255,255,.18)}';document.head.append(st);
dlg.style.cssText='max-width:480px;width:calc(100% - 32px);padding:0;border:1px solid rgba(167,139,250,.4);border-radius:16px;background:#161b3a;color:#e9e5ff';
const inner=mk('div');inner.style.padding='24px';
title=mk('h2','');
const intro=mk('p','Pošalji prijedlog datuma i broja igrača. Termin postaje javni događaj tek kad ga administrator odobri.','muted');
form=document.createElement('form');
const iso=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
vis=document.createElement('select');[['public','Javni – otvoren za prijave drugih'],['private','Privatni – samo moje društvo']].forEach(([v,t])=>{const o=mk('option',t);o.value=v;vis.append(o);});
date=inp('date',{required:true,min:iso});time=inp('time',{required:true,value:'18:00'});pl=inp('number',{required:true,min:1,max:12,step:1,value:4});
have=inp('number',{required:true,min:1,max:12,step:1,value:1});haveField=field('Koliko igrača već imaš (uključujući sebe)?',have);
sync=()=>{haveField.style.display=vis.value==='private'?'none':'block';};vis.addEventListener('change',sync);sync();
nm=inp('text',{required:true,minLength:2,maxLength:80,autocomplete:'name'});ct=inp('email',{required:true,minLength:5,maxLength:120,placeholder:'ime@primjer.hr',autocomplete:'email'});
note=document.createElement('textarea');note.maxLength=500;note.rows=3;
hp=inp('text',{tabIndex:-1,autocomplete:'off'});hp.style.cssText='position:absolute;left:-9999px;width:1px;height:1px;opacity:0';hp.setAttribute('aria-hidden','true');
send=mk('button','Pošalji zahtjev','btn');send.type='submit';
const close=mk('button','Zatvori','btn secondary');close.type='button';close.style.marginLeft='8px';close.onclick=()=>dlg.close();
msg=mk('p','');msg.setAttribute('role','status');
form.append(field('Vrsta događaja',vis),field('Datum',date),field('Vrijeme',time),field('Broj igrača (ukupno)',pl),haveField,field('Tvoje ime',nm),field('E-mail (vidi samo administrator)',ct),field('Napomena (neobavezno)',note),hp,send,close,msg);
form.addEventListener('submit',async e=>{e.preventDefault();if(hp.value)return;
const total=Number(pl.value),priv=vis.value==='private',h=priv?total:Number(have.value);
if(h>total){msg.textContent='Broj igrača koje već imaš ne može biti veći od ukupnog broja.';return;}
if(!priv&&h>=total){msg.textContent='Za javni događaj mora ostati barem jedno slobodno mjesto. Ako već imaš sve igrače, odaberi privatni događaj.';return;}
send.disabled=true;msg.textContent='Šaljem…';
const base=window.SUPABASE_URL.replace(/\/+$/,''),key=window.SUPABASE_PUBLISHABLE_KEY;
const body={game_id:cur.id,game_name:cur.name,requested_date:date.value,requested_time:time.value,players:total,visibility:vis.value,players_have:h,name:nm.value.trim(),contact:ct.value.trim(),note:note.value.trim()||null};
try{const res=await fetch(base+'/rest/v1/event_requests',{method:'POST',headers:{apikey:key,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify(body)});
if(!res.ok){const j=await res.json().catch(()=>({}));throw Error(j.message||'HTTP '+res.status);}
form.reset();time.value='18:00';pl.value=4;have.value=1;sync();msg.textContent='Zahtjev je poslan. Termin će biti objavljen kad ga administrator odobri.';}
catch(err){msg.textContent='Slanje nije uspjelo: '+err.message;}finally{send.disabled=false;}});
inner.append(title,intro,form);dlg.append(inner);
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close();});
document.body.append(dlg);}
function open(id,name){if(!dlg)build();cur={id,name};title.textContent='Predloži termin: '+name;msg.textContent='';const u=window.DKUser;if(u){if(!nm.value)nm.value=u.name||'';if(!ct.value)ct.value=u.email||'';}dlg.showModal();}
function btnFor(id,name){const b=mk('button','Predloži termin');b.type='button';b.style.cssText=pill;b.addEventListener('click',e=>{e.stopPropagation();open(id,name);});return b;}
const list=document.getElementById('games');
if(list){
const decorate=()=>{list.querySelectorAll('article.game').forEach(a=>{if(a.dataset.req)return;const l=a.querySelector('a[href*="igra.html?id="]');if(!l)return;
const id=decodeURIComponent(new URL(l.href,location.href).searchParams.get('id')||'');if(!id)return;a.dataset.req='1';
const name=(a.querySelector('h2')||l).textContent.trim();
let w=a.querySelector('div[style*="border-top"]');
if(!w){w=document.createElement('div');w.style.cssText='margin-top:22px;padding-top:16px;border-top:1px solid rgba(255,255,255,.1);display:flex;flex-wrap:wrap;gap:8px';a.append(w);}
w.append(btnFor(id,name));});};
new MutationObserver(decorate).observe(list,{childList:true});decorate();}
const gid=new URLSearchParams(location.search).get('id');
if(gid&&document.getElementById('competitive')){
window.addEventListener('load',async()=>{try{
const base=window.SUPABASE_URL.replace(/\/+$/,''),key=window.SUPABASE_PUBLISHABLE_KEY;
const r=await fetch(base+'/rest/v1/games?select=id,name&id=eq.'+encodeURIComponent(gid),{headers:{apikey:key},cache:'no-store'});
const d=await r.json();const g=d&&d[0];if(!g)return;
const p=mk('p','');p.style.margin='20px 0';p.append(btnFor(g.id,g.name));
document.getElementById('competitive').before(p);
}catch(e){console.error(e);}});}
const rq=document.getElementById('request-event');
if(rq){(async()=>{try{
const base=String(window.SUPABASE_URL||'').trim().replace(/\/+$/,''),key=String(window.SUPABASE_PUBLISHABLE_KEY||'').trim();
if(!base||!key||base.includes('PASTE_')||key.includes('PASTE_'))return;
const r=await fetch(base+'/rest/v1/games?select=id,name&order=name.asc',{headers:{apikey:key,Accept:'application/json'},cache:'no-store',signal:AbortSignal.timeout(15000)});
if(!r.ok)return;const games=await r.json();if(!Array.isArray(games)||!games.length)return;
rq.append(mk('h2','Zatraži novi događaj'),mk('p','Odaberi igru koju bi želio/željela igrati i predloži termin. Termin postaje javni događaj tek kad ga administrator odobri.','intro'));
const row=document.createElement('div');row.style.cssText='display:flex;gap:12px;flex-wrap:wrap;align-items:center';
const sel=document.createElement('select');sel.setAttribute('aria-label','Odaberi igru');sel.style.cssText='flex:1;min-width:220px;width:auto;margin:0';
sel.append(Object.assign(mk('option','Odaberi igru…'),{value:''}));
games.forEach(g=>sel.append(Object.assign(mk('option',g.name),{value:g.id})));
const go=mk('button','Predloži termin','btn');go.type='button';go.disabled=true;go.style.margin='0';
sel.addEventListener('change',()=>{go.disabled=!sel.value;});
go.addEventListener('click',()=>{if(!sel.value)return;open(sel.value,sel.options[sel.selectedIndex].textContent);});
row.append(sel,go);rq.append(row);rq.hidden=false;
}catch(e){console.warn('Zatraži događaj:',e);}})();}
})();
