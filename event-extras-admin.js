"use strict";
(()=>{
const $=id=>document.getElementById(id),form=$('event-form'),rep=$('event-repeat');
if(!form||!rep||typeof db==='undefined'||!db)return;
const el=(t,x,c)=>{const n=document.createElement(t);if(x!=null)n.textContent=x;if(c)n.className=c;return n;};
const lab=(text,ctrl)=>{const l=document.createElement('label');l.append(text+' ',ctrl);return l;};
const norm=s=>String(s||'').trim().toLowerCase().replace(/\s+/g,' ');
const fixLoc=()=>{const l=$('event-location');if(l&&l.value.indexOf('21000 Trogir')>-1)l.value=l.value.split('21000 Trogir').join('21220 Trogir');};
fixLoc();form.addEventListener('reset',()=>setTimeout(fixLoc,0));
const vis=document.createElement('select');vis.id='event-private';
[['public','Javni — članovi se prijavljuju na stranici'],['private','Privatni — društvo je dogovoreno, prijave nisu potrebne']].forEach(([v,t])=>{const o=el('option',t);o.value=v;vis.append(o);});
const det=document.createElement('details');det.style.margin='10px 0';
det.append(el('summary','Već prijavljeni (članovi i gosti) — neobavezno'));
const hint=el('p','Označeni članovi i broj gostiju upisuju se kao prijave na događaj. Kod uređivanja su označeni oni koji su već prijavljeni: ako makneš kvačicu, prijava se briše, a ako označiš novog člana, upisuje se. Kod ponavljajućih događaja upisuje se na svaki termin. Kapacitet vrijedi samo za javne događaje.','muted');
const info=el('p','','muted');
const box=document.createElement('div');box.style.cssText='display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:6px;margin:8px 0';
const guests=document.createElement('input');guests.type='number';guests.id='event-guests';guests.min='0';guests.max='50';guests.step='1';guests.placeholder='0';
det.append(hint,info,box,lab('Broj ostalih osoba (gosti koji nisu članovi)',guests));
rep.closest('label').before(lab('Vidljivost događaja',vis),det);
let members=[],loadP=null,state=null;
const emailOf={},nameOf={},memberOfEmail={};
async function loadMembers(){
 box.replaceChildren(el('span','Učitavam…','muted'));
 const {data,error}=await db.from('members').select('id,name').order('name');
 box.replaceChildren();
 if(error){box.append(el('span','Članovi nisu dostupni: '+error.message,'muted'));loadP=null;return;}
 members=data||[];
 try{
  const [ma,us]=await Promise.all([db.from('member_accounts').select('member_id,user_id'),db.rpc('admin_list_users')]);
  if(!ma.error&&!us.error){
   const byUser={};(us.data||[]).forEach(u=>{byUser[u.id]=u;});
   (ma.data||[]).forEach(a=>{const u=byUser[a.user_id];if(!u)return;const k=String(a.member_id),em=String(u.email||'').toLowerCase();emailOf[k]=em;nameOf[k]=u.full_name||'';memberOfEmail[em]=k;});
  }
 }catch(e){}
 if(!members.length)box.append(el('span','Nema članova.','muted'));
 members.forEach(m=>{const l=document.createElement('label');l.className='check';l.style.margin='0';const c=document.createElement('input');c.type='checkbox';c.value=String(m.id);c.dataset.name=m.name;l.append(c,document.createTextNode(' '+m.name));box.append(l);});
}
const ensureMembers=()=>loadP||(loadP=loadMembers());
det.addEventListener('toggle',()=>{if(det.open)ensureMembers();});
form.addEventListener('reset',()=>{state=null;info.textContent='';});
async function signup(id,name,size,contact){
 let {error}=await db.rpc('signup_for_event',{p_event_id:id,p_name:name,p_party_size:size,p_contact:contact,p_note:'Dodao admin'});
 if(!error)return 'ok';
 let m=String(error.message||error);
 if(m.includes('EVENT_PAST')){
  const a=await db.rpc('admin_add_signup',{p_event_id:id,p_name:name,p_party_size:size,p_contact:contact,p_note:'Dodao admin'});
  if(!a.error)return 'ok';
  m=String(a.error.message||a.error);
  if(m.includes('Could not find the function')||m.includes('admin_add_signup'))return 'past';
 }
 return m.includes('ALREADY_SIGNED')?'dup':(m.includes('EVENT_FULL')?'full':(m.includes('EVENT_PAST')?'past':'err:'+m));
}
const addMember=(id,p)=>signup(id,nameOf[p.id]||p.name,1,emailOf[p.id]||('admin:clan-'+p.id));
window.dkEventExtras={
 isPrivate:()=>vis.value==='private',
 async fill(e){
  fixLoc();
  vis.value=e&&e.is_private?'private':'public';
  state=null;info.textContent='';
  if(!e||!e.id)return;
  await ensureMembers();
  const r=await db.from('event_signups').select('id,name,contact,party_size').eq('event_id',e.id);
  if($('event-id').value!==String(e.id))return;
  if(r.error){info.textContent='Prijave nisu učitane: '+r.error.message;return;}
  const byMember=new Map(),guestRows=[],others=[];let guestCount=0;
  for(const s of r.data){
   const c=String(s.contact||'');
   if(c.startsWith('admin:gosti-')){guestRows.push(s.id);guestCount+=Number(s.party_size)||0;continue;}
   let mid=null;
   if(c.startsWith('admin:clan-'))mid=c.slice(11);
   else if(memberOfEmail[c.toLowerCase()])mid=memberOfEmail[c.toLowerCase()];
   else{const n=norm(s.name);const m=members.find(x=>{const mn=norm(x.name);return mn&&(n===mn||n.startsWith(mn+' '));});if(m)mid=String(m.id);}
   if(mid!==null){if(!byMember.has(mid))byMember.set(mid,[]);byMember.get(mid).push(s.id);}
   else others.push(s.name+(Number(s.party_size)>1?' ('+s.party_size+')':''));
  }
  box.querySelectorAll('input').forEach(c=>{c.checked=byMember.has(c.value);});
  guests.value=guestCount||'';
  state={eventId:String(e.id),byMember,guestRows,guestCount};
  info.textContent='Prijava na događaju: '+r.data.length+'. Prepoznato članova: '+byMember.size+(guestCount?', gostiju: '+guestCount:'')+'.'+(others.length?' Prijave koje nisu povezane s članom (brišu se u "Prijave"): '+others.join(', ')+'.':'');
  if(r.data.length)det.open=true;
 },
 async after(ids){
  const picked=[...box.querySelectorAll('input:checked')].map(c=>({id:c.value,name:c.dataset.name}));
  const g=Math.max(0,Math.min(50,parseInt(guests.value,10)||0));
  const edit=state&&ids.length===1&&String(ids[0])===state.eventId?state:null;
  if(!edit&&!picked.length&&!g)return '';
  const c={dup:0,full:0,past:0,err:0};let persons=0,removed=0,lastErr='';
  const note=(r,n)=>{if(r==='ok')persons+=n;else if(r.startsWith('err:')){c.err++;lastErr=r.slice(4);}else c[r]++;};
  const addGuests=async(id,total)=>{let left=total,k=0;while(left>0){const n=Math.min(left,5);note(await signup(id,'Gosti',n,'admin:gosti-'+(++k)),n);left-=n;}};
  const del=async rid=>{const d=await db.from('event_signups').delete().eq('id',rid);if(d.error){c.err++;lastErr=d.error.message;}else removed++;};
  if(edit){
   for(const p of picked)if(!edit.byMember.has(p.id))note(await addMember(ids[0],p),1);
   const keep=new Set(picked.map(p=>p.id));
   for(const [mid,rows] of edit.byMember)if(!keep.has(mid))for(const rid of rows)await del(rid);
   if(g!==edit.guestCount){for(const rid of edit.guestRows)await del(rid);await addGuests(ids[0],g);}
  }else{
   for(const id of ids){
    for(const p of picked)note(await addMember(id,p),1);
    await addGuests(id,g);
   }
  }
  const out=[];
  if(persons)out.push('Upisano osoba u prijave: '+persons+'.');
  if(removed)out.push('Uklonjeno prijava: '+removed+'.');
  if(c.dup)out.push('Već prijavljeno: '+c.dup+'.');
  if(c.full)out.push('Nema dovoljno mjesta za '+c.full+' prijava (kapacitet).');
  if(c.past)out.push('Događaj je već prošao: pokreni admin-add-signup.sql u Supabaseu da bi se prijave mogle dodavati i na prošle događaje.');
  if(c.err)out.push('Greška kod '+c.err+' prijava: '+lastErr);
  return out.length?' '+out.join(' '):'';
 }
};
})();
