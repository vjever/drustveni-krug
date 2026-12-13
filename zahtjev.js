"use strict";
(()=>{const gid=new URLSearchParams(location.search).get('id');if(!gid)return;
const mk=(t,x,c)=>{const n=document.createElement(t);if(x!=null)n.textContent=x;if(c)n.className=c;return n;};
const inp=(type,attrs)=>{const i=document.createElement('input');i.type=type;Object.assign(i,attrs||{});return i;};
const field=(label,input)=>{const l=mk('label',label+' ');l.style.cssText='display:block;margin:10px 0';input.style.cssText='display:block;width:100%;max-width:420px;margin-top:4px';l.append(input);return l;};
window.addEventListener('load',async()=>{try{
const base=window.SUPABASE_URL.replace(/\/+$/,''),key=window.SUPABASE_PUBLISHABLE_KEY;
const r=await fetch(base+'/rest/v1/games?select=id,name&id=eq.'+encodeURIComponent(gid),{headers:{apikey:key},cache:'no-store'});
const d=await r.json();const g=d&&d[0];if(!g)return;
const anchor=document.getElementById('competitive');if(!anchor)return;
const box=mk('section',null,'stats-box');box.id='request-box';
box.append(mk('h2','Predloži termin za ovu igru'),mk('p','Pošalji prijedlog datuma i broja igrača. Termin postaje javni događaj tek kad ga administrator odobri.','muted'));
const form=document.createElement('form');
const iso=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
const date=inp('date',{required:true,min:iso}),time=inp('time',{required:true,value:'18:00'}),pl=inp('number',{required:true,min:1,max:12,step:1,value:4});
const nm=inp('text',{required:true,minLength:2,maxLength:80,autocomplete:'name'}),ct=inp('text',{required:true,minLength:3,maxLength:120,placeholder:'e-mail ili telefon'});
const note=document.createElement('textarea');note.maxLength=500;note.rows=3;
const hp=inp('text',{tabIndex:-1,autocomplete:'off'});hp.style.cssText='position:absolute;left:-9999px;width:1px;height:1px;opacity:0';hp.setAttribute('aria-hidden','true');
const btn=mk('button','Pošalji zahtjev','btn');btn.type='submit';
const msg=mk('p','');msg.setAttribute('role','status');
form.append(field('Datum',date),field('Vrijeme',time),field('Broj igrača',pl),field('Tvoje ime',nm),field('Kontakt (vidi samo administrator)',ct),field('Napomena (neobavezno)',note),hp,btn,msg);
form.addEventListener('submit',async e=>{e.preventDefault();if(hp.value)return;btn.disabled=true;msg.textContent='Šaljem…';
const body={game_id:g.id,game_name:g.name,requested_date:date.value,requested_time:time.value,players:Number(pl.value),name:nm.value.trim(),contact:ct.value.trim(),note:note.value.trim()||null};
try{const res=await fetch(base+'/rest/v1/event_requests',{method:'POST',headers:{apikey:key,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify(body)});
if(!res.ok){const j=await res.json().catch(()=>({}));throw Error(j.message||'HTTP '+res.status);}
form.reset();time.value='18:00';pl.value=4;msg.textContent='Zahtjev je poslan. Termin će biti objavljen kad ga administrator odobri.';}
catch(err){msg.textContent='Slanje nije uspjelo: '+err.message;}finally{btn.disabled=false;}});
box.append(form);anchor.before(box);
}catch(e){console.error(e);}});})();
