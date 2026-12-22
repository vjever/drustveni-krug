"use strict";
(()=>{
const $=id=>document.getElementById(id),form=$('event-form'),rep=$('event-repeat');
if(!form||!rep||typeof db==='undefined'||!db)return;
const el=(t,x,c)=>{const n=document.createElement(t);if(x!=null)n.textContent=x;if(c)n.className=c;return n;};
const lab=(text,ctrl)=>{const l=document.createElement('label');l.append(text+' ',ctrl);return l;};
const vis=document.createElement('select');vis.id='event-private';
[['public','Javni — članovi se prijavljuju na stranici'],['private','Privatni — društvo je dogovoreno, prijave nisu potrebne']].forEach(([v,t])=>{const o=el('option',t);o.value=v;vis.append(o);});
const det=document.createElement('details');det.style.margin='10px 0';
det.append(el('summary','Već prijavljeni (članovi i gosti) — neobavezno'));
const hint=el('p','Označeni članovi i broj gostiju upisuju se kao prijave na događaj. Kod ponavljajućih događaja upisuju se na svaki termin. Kapacitet (broj mjesta) vrijedi samo za javne događaje.','muted');
const box=document.createElement('div');box.style.cssText='display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:6px;margin:8px 0';
const guests=document.createElement('input');guests.type='number';guests.id='event-guests';guests.min='0';guests.max='50';guests.step='1';guests.placeholder='0';
det.append(hint,box,lab('Broj ostalih osoba (gosti koji nisu članovi)',guests));
rep.closest('label').before(lab('Vidljivost događaja',vis),det);
let loaded=false;
det.addEventListener('toggle',async()=>{
 if(!det.open||loaded)return;
 loaded=true;
 box.replaceChildren(el('span','Učitavam…','muted'));
 const {data,error}=await db.from('members').select('id,name').order('name');
 box.replaceChildren();
 if(error){box.append(el('span','Članovi nisu dostupni: '+error.message,'muted'));loaded=false;return;}
 if(!data.length)box.append(el('span','Nema članova.','muted'));
 data.forEach(m=>{const l=document.createElement('label');l.className='check';l.style.margin='0';const c=document.createElement('input');c.type='checkbox';c.value=String(m.id);c.dataset.name=m.name;l.append(c,document.createTextNode(' '+m.name));box.append(l);});
});
async function signup(id,name,size,contact){
 const {error}=await db.rpc('signup_for_event',{p_event_id:id,p_name:name,p_party_size:size,p_contact:contact,p_note:'Dodao admin'});
 if(!error)return 'ok';
 const m=String(error.message||error);
 return m.includes('ALREADY_SIGNED')?'dup':(m.includes('EVENT_FULL')?'full':(m.includes('EVENT_PAST')?'past':'err:'+m));
}
window.dkEventExtras={
 isPrivate:()=>vis.value==='private',
 fill(e){vis.value=e&&e.is_private?'private':'public';},
 async after(ids){
  const picked=[...box.querySelectorAll('input:checked')].map(c=>({id:c.value,name:c.dataset.name}));
  const g=Math.max(0,Math.min(50,parseInt(guests.value,10)||0));
  if(!picked.length&&!g)return '';
  const c={dup:0,full:0,past:0,err:0};let persons=0,lastErr='';
  const note=(r,n)=>{if(r==='ok')persons+=n;else if(r.startsWith('err:')){c.err++;lastErr=r.slice(4);}else c[r]++;};
  for(const id of ids){
   for(const p of picked)note(await signup(id,p.name,1,'admin:clan-'+p.id),1);
   let left=g,k=0;
   while(left>0){const n=Math.min(left,5);note(await signup(id,'Gosti',n,'admin:gosti-'+(++k)),n);left-=n;}
  }
  const out=[' Upisano osoba u prijave: '+persons+'.'];
  if(c.dup)out.push('Već prijavljeno: '+c.dup+'.');
  if(c.full)out.push('Nema dovoljno mjesta za '+c.full+' prijava (kapacitet).');
  if(c.past)out.push('Događaj je već prošao pa prijave nisu upisane.');
  if(c.err)out.push('Greška kod '+c.err+' prijava: '+lastErr);
  return out.join(' ');
 }
};
})();
