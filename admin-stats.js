"use strict";
(()=>{
const $=id=>document.getElementById(id);
const panel=$('app-panel'),tabs=document.querySelector('.tabs');
if(!panel||!tabs)return;
const mk=(t,x,c)=>{const n=document.createElement(t);if(x!=null)n.textContent=x;if(c)n.className=c;return n;};
const s=mk('section',null,'panel hidden');s.id='attendance-section';panel.append(s);
const btn=mk('button','Dolasci','btn secondary');btn.dataset.tab='attendance';btn.type='button';btn.onclick=()=>open();tabs.append(btn);
document.querySelectorAll('[data-tab]').forEach(b=>{if(b!==btn)b.addEventListener('click',()=>s.classList.add('hidden'));});
function open(){
 document.querySelectorAll('[data-tab]').forEach(x=>{const on=x===btn;x.classList.toggle('active',on);x.classList.toggle('secondary',!on);});
 ['overview','games','events','requests'].forEach(id=>{const e=$(id+'-section');if(e)e.classList.add('hidden');});
 s.classList.remove('hidden');
 loadAtt();
}
const dm=d=>String(d).slice(8,10)+'.'+String(d).slice(5,7)+'.'+String(d).slice(0,4);
function kpi(val,label,sub){const d=mk('div',null,'kpi');d.append(mk('b',val),mk('span',label));if(sub)d.append(mk('small',sub));return d;}
function table(head,rows){
 const t=mk('table');t.style.cssText='width:100%;border-collapse:collapse';
 const th=mk('thead'),tr=mk('tr');head.forEach(h=>{const c=mk('th',h);c.style.cssText='text-align:left;padding:6px 8px;border-bottom:1px solid #343e61';tr.append(c);});th.append(tr);t.append(th);
 const tb=mk('tbody');rows.forEach(r=>{const x=mk('tr');r.forEach(v=>{const c=mk('td',String(v));c.style.cssText='padding:6px 8px;border-bottom:1px solid #262f4d';x.append(c);});tb.append(x);});t.append(tb);
 const w=mk('div');w.style.overflowX='auto';w.append(t);return w;
}
function download(name,text){const b=new Blob([text],{type:'text/csv;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
const cell=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';
let busy=false;
async function loadAtt(){
 if(busy)return;busy=true;
 s.replaceChildren(mk('h2','Evidencija dolazaka'),mk('p','Učitavam…','muted'));
 try{
  const r=await db.rpc('admin_event_attendance');
  if(r.error){s.replaceChildren(mk('h2','Evidencija dolazaka'),mk('p','Evidencija nije dostupna ('+r.error.message+'). Pokreni evidencija-dolazaka.sql u Supabase SQL Editoru.','muted'));return;}
  const rows=r.data||[];
  const sign=rows.filter(x=>x.signup_id!=null);
  const counted=sign.filter(x=>x.attended!==null);
  const came=counted.filter(x=>x.attended).length,miss=counted.length-came;
  const unlinked=sign.filter(x=>!x.member_id).length;
  const noData=sign.filter(x=>x.member_id&&x.attended===null).length;
  const walk=rows.filter(x=>x.signup_id==null).length;
  s.replaceChildren(mk('h2','Evidencija dolazaka'));
  s.append(mk('p','Prijavljen na održani događaj, a nije upisan u partijama tog dana = nedolazak. Ako za taj dan nema nijedne unesene partije, dolazak se ne prosuđuje.','muted'));
  const k=mk('div',null,'kpis');
  k.append(
   kpi(counted.length?Math.round(came/counted.length*100)+' %':'—','Redovitost dolazaka',came+' došlo od '+counted.length+' prosuđenih prijava'),
   kpi(String(came),'Dolazaka'),
   kpi(String(miss),'Nedolazaka'),
   kpi(String(walk),'Došli bez prijave'),
   kpi(String(unlinked+noData),'Prijava bez prosudbe',unlinked+' nije povezano s članom, '+noData+' bez unesenih partija')
  );
  s.append(k);
  const ex=mk('button','Izvoz (CSV)','btn secondary');ex.type='button';
  ex.onclick=()=>{const head=['Datum','Događaj','Ime iz prijave','Kontakt','Osoba','Član','Povezano','Partije unesene','Došao','Igre'];
   const lines=[head,...rows.slice().sort((a,b)=>String(b.event_date).localeCompare(String(a.event_date))).map(x=>[x.event_date,x.event_title,x.signup_name,x.signup_contact,x.party_size,x.member_name,x.matched_by,x.matches_entered?'da':'ne',x.attended===null?'':(x.attended?'da':'ne'),x.games])];
   download('dolasci.csv','\ufeff'+lines.map(l=>l.map(cell).join(',')).join('\n'));};
  s.append(ex);
  const mem=new Map();
  rows.forEach(x=>{if(!x.member_id)return;let m=mem.get(x.member_id);if(!m){m={name:x.member_name||'?',n:0,c:0,m:0,w:0};mem.set(x.member_id,m);}
   if(x.signup_id==null){m.w++;return;}
   if(x.attended===true){m.n++;m.c++;}else if(x.attended===false){m.n++;m.m++;}});
  const list=[...mem.values()].filter(m=>m.n||m.w).sort((a,b)=>b.n-a.n||(b.c/(b.n||1))-(a.c/(a.n||1))||a.name.localeCompare(b.name,'hr'));
  s.append(mk('h3','Redovitost po članovima'));
  if(!list.length)s.append(mk('p','Još nema podataka.','muted'));
  else s.append(table(['Član','Prosuđene prijave','Došao','Nije došao','Redovitost','Bez prijave'],list.map(m=>[m.name,m.n,m.c,m.m,m.n?Math.round(m.c/m.n*100)+' %':'—',m.w])));
  s.append(mk('h3','Po događajima'));
  const byEv=new Map();
  rows.forEach(x=>{let e=byEv.get(x.event_id);if(!e){e={title:x.event_title,date:x.event_date,hm:x.matches_entered,rows:[]};byEv.set(x.event_id,e);}e.rows.push(x);});
  const evs=[...byEv.values()].sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  if(!evs.length)s.append(mk('p','Nema održanih događaja s prijavama ili partijama.','muted'));
  evs.forEach(e=>{
   const sg=e.rows.filter(x=>x.signup_id!=null),cn=sg.filter(x=>x.attended!==null),cm=cn.filter(x=>x.attended).length,wk=e.rows.filter(x=>x.signup_id==null).length;
   const d=mk('details');d.style.cssText='margin:8px 0;padding:8px 12px;border:1px solid #343e61;border-radius:10px';
   d.append(mk('summary',dm(e.date)+' · '+e.title+' — '+(e.hm?'došlo '+cm+' od '+cn.length+' prijavljenih':'partije nisu unesene')+(wk?' · bez prijave: '+wk:'')));
   const ul=mk('ul');ul.style.margin='8px 0 0';
   sg.concat(e.rows.filter(x=>x.signup_id==null)).forEach(x=>{
    let icon,txt;
    if(x.signup_id==null){icon='➕';txt=(x.member_name||'?')+' – igrao bez prijave'+(x.games?' ('+x.games+')':'');}
    else{
     icon=x.attended===true?'✅':(x.attended===false?'❌':'❓');
     const extra=x.attended===true?(x.games?' – '+x.games:''):(x.attended===false?' – nedolazak':(!x.member_id?' – nije povezano s članom ('+x.signup_contact+')':' – partije za taj dan nisu unesene'));
     txt=(x.member_name||x.signup_name)+(Number(x.party_size)>1?' (+'+(Number(x.party_size)-1)+')':'')+(x.matched_by==='ime'?' (povezano po imenu)':'')+extra;
    }
    ul.append(mk('li',icon+' '+txt));
   });
   d.append(ul);s.append(d);
  });
 }catch(e){s.replaceChildren(mk('h2','Evidencija dolazaka'),mk('p','Evidencija nije učitana: '+e.message,'muted'));}
 finally{busy=false;}
}
})();
