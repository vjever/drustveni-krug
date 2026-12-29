"use strict";
(()=>{
 const panel=document.getElementById('app-panel'),tabs=document.querySelector('.tabs');
 if(!panel||!tabs)return;
 const $=id=>document.getElementById(id);
 const mk=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
 const section=mk('section',null,'panel hidden');section.id='activity-log-section';
 const btn=mk('button','Dnevnik aktivnosti','btn secondary');btn.type='button';btn.dataset.tab='activity-log';
 tabs.append(btn);panel.append(section);
 let rows=[];
 const style=document.createElement('style');
 style.textContent='#activity-log-filters{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin:14px 0}#activity-log-list .activity-row{border:1px solid #343e61;border-radius:12px;padding:12px;margin:8px 0;background:#0e1427}#activity-log-list summary{cursor:pointer;display:flex;flex-wrap:wrap;gap:8px;align-items:center}#activity-log-list pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#090f20;padding:12px;border-radius:8px;max-height:360px;overflow:auto;color:#dce4ff;font-size:.8rem}#activity-log-list .activity-meta{color:#aab5d4;font-size:.82rem}';
 document.head.append(style);
 const title=mk('h2','Dnevnik aktivnosti');
 const intro=mk('p','Evidencija administratorskih promjena u događajima, prijavama, igrama, članovima, partijama, rezultatima, zahtjevima i donacijama. Osobni i kontaktni podaci iz zapisa izostavljeni su iz dnevnika.','muted');
 const filters=mk('div');filters.id='activity-log-filters';
 const actor=mk('input');actor.type='search';actor.placeholder='Filtriraj po ID-u administratora…';
 const table=mk('select');['Sve tablice','events','event_signups','event_attendance','games','members','member_accounts','member_profiles','matches','match_results','event_requests','game_wishes','game_wish_votes','donors','donation_goals'].forEach(v=>table.append(Object.assign(mk('option',v),{value:v==='Sve tablice'?'':v})));
 const action=mk('select');[['Sve radnje',''],['Dodavanje','INSERT'],['Izmjena','UPDATE'],['Brisanje','DELETE']].forEach(([t,v])=>action.append(Object.assign(mk('option',t),{value:v})));
 const from=mk('input');from.type='date';from.setAttribute('aria-label','Od datuma');
 const to=mk('input');to.type='date';to.setAttribute('aria-label','Do datuma');
 [actor,table,action,from,to].forEach(x=>{x.style.cssText='width:100%;padding:10px;border-radius:8px;background:#0e1427;color:#fff;border:1px solid #343e61';filters.append(x);});
 const refresh=mk('button','Osvježi','btn secondary');refresh.type='button';
 const status=mk('p','Dnevnik se učitava kada ga otvoriš.','muted'),list=mk('div');list.id='activity-log-list';
 section.append(title,intro,filters,refresh,status,list);
 function fmt(v){return v?new Date(v).toLocaleString('hr-HR'):'—';}
 function render(){
  const q=actor.value.trim().toLowerCase(),t=table.value,a=action.value;
  const start=from.value?new Date(from.value+'T00:00:00'):null,end=to.value?new Date(to.value+'T23:59:59.999'):null;
  const filtered=rows.filter(r=>(!q||String(r.actor_user_id||'').toLowerCase().includes(q))&&(!t||r.table_name===t)&&(!a||r.action===a)&&(!start||new Date(r.created_at)>=start)&&(!end||new Date(r.created_at)<=end));
  list.replaceChildren();
  if(!filtered.length){list.append(mk('p','Nema aktivnosti za odabrane filtre.','muted'));status.textContent='Prikazano 0 od '+rows.length+' aktivnosti.';return;}
  filtered.forEach(r=>{
   const d=mk('details',null,'activity-row'),sum=mk('summary');
   const label=r.action==='INSERT'?'Dodano':r.action==='UPDATE'?'Izmijenjeno':'Obrisano';
   sum.append(mk('strong',label),mk('span',r.table_name),mk('span','· Admin: '+(r.actor_user_id||'nepoznat')),mk('span','· '+fmt(r.created_at)));
   const meta=mk('p','Identifikator zapisa: '+(r.record_id||'—'),'activity-meta');d.append(sum,meta);
   if(r.old_data){d.append(mk('h4','Prije'),mk('pre',JSON.stringify(r.old_data,null,2)));}
   if(r.new_data){d.append(mk('h4','Poslije'),mk('pre',JSON.stringify(r.new_data,null,2)));}
   list.append(d);
  });
  status.textContent='Prikazano '+filtered.length+' od '+rows.length+' aktivnosti (najviše 500 najnovijih).';
 }
 [actor,table,action,from,to].forEach(x=>x.addEventListener(x.tagName==='SELECT'?'change':'input',render));
 async function load(){
  status.textContent='Učitavanje…';refresh.disabled=true;
  try{
   const {data,error}=await db.from('admin_activity_log').select('id,actor_user_id,action,table_name,record_id,old_data,new_data,created_at').order('created_at',{ascending:false}).limit(500);
   if(error)throw error;
   rows=data||[];render();
  }catch(e){status.textContent='Dnevnik još nije dostupan. Potrebno je primijeniti SQL migraciju na Supabase prije korištenja. Detalj: '+e.message;list.replaceChildren();}
  finally{refresh.disabled=false;}
 }
 function open(){
  document.querySelectorAll('[data-tab]').forEach(x=>{const on=x===btn;x.classList.toggle('active',on);x.classList.toggle('secondary',!on);});
  panel.querySelectorAll(':scope > section[id$="-section"]').forEach(s=>s.classList.add('hidden'));
  section.classList.remove('hidden');load();
 }
 btn.addEventListener('click',open);refresh.addEventListener('click',load);
 document.querySelectorAll('[data-tab]').forEach(x=>{if(x!==btn)x.addEventListener('click',()=>section.classList.add('hidden'));});
})();
