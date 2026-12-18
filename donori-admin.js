"use strict";
(()=>{
const $=id=>document.getElementById(id);
const panel=$('app-panel'),tabs=document.querySelector('.tabs');
if(!panel||!tabs)return;
const mk=(t,x,c)=>{const n=document.createElement(t);if(x!=null)n.textContent=x;if(c)n.className=c;return n;};
const s=mk('section',null,'panel hidden');s.id='donors-section';panel.append(s);
document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>s.classList.add('hidden')));
const btn=mk('button','Donori','btn secondary');btn.dataset.tab='donors';btn.type='button';btn.onclick=()=>open();tabs.append(btn);
function open(){
 document.querySelectorAll('[data-tab]').forEach(x=>{const on=x===btn;x.classList.toggle('active',on);x.classList.toggle('secondary',!on);});
 ['overview','games','events','requests','attendance','wishes'].forEach(id=>{const e=$(id+'-section');if(e)e.classList.add('hidden');});
 s.classList.remove('hidden');
 load();
}
const iso=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
const fd=d=>String(d).slice(8,10)+'.'+String(d).slice(5,7)+'.'+String(d).slice(0,4)+'.';
let editId=null;
async function load(){
 s.replaceChildren(mk('h2','Donori'),mk('p','Učitavam…','muted'));
 const r=await db.from('donors').select('*').order('donated_on',{ascending:false}).order('created_at',{ascending:false});
 if(r.error){s.replaceChildren(mk('h2','Donori'),mk('p','Donori nisu dostupni ('+r.error.message+'). Pokreni donori.sql u Supabase SQL Editoru.','muted'));return;}
 render(r.data||[]);
}
function render(rows){
 s.replaceChildren(mk('h2','Donori'),mk('p','Imena se javno prikazuju na stranici Doniraj. Upiši samo osobe koje su pristale na objavu. Napomena je neobavezna (npr. naziv donirane igre).','muted'));
 const cur=rows.find(x=>x.id===editId)||null;
 const form=document.createElement('form');
 const lab=(t,i)=>{const l=mk('label',t);l.append(i);return l;};
 const nm=Object.assign(document.createElement('input'),{required:true,maxLength:80,placeholder:'Ime ili naziv donora',value:cur?cur.name:''});
 const nt=Object.assign(document.createElement('input'),{maxLength:200,placeholder:'npr. donirao igru Wingspan',value:cur&&cur.note?cur.note:''});
 const dt=Object.assign(document.createElement('input'),{type:'date',required:true,value:cur?String(cur.donated_on).slice(0,10):iso()});
 const save=mk('button',cur?'Spremi promjene':'Dodaj donora','btn');
 form.append(lab('Ime',nm),lab('Napomena (neobavezno)',nt),lab('Datum',dt),save);
 if(cur){const c=mk('button','Odustani','btn secondary');c.type='button';c.onclick=()=>{editId=null;render(rows);};form.append(c);}
 form.onsubmit=async e=>{
  e.preventDefault();save.disabled=true;
  const payload={name:nm.value.trim(),note:nt.value.trim()||null,donated_on:dt.value};
  const q=cur?db.from('donors').update(payload).eq('id',cur.id):db.from('donors').insert(payload);
  const x=await q;
  if(x.error){message('Nije spremljeno: '+x.error.message,'error');save.disabled=false;return;}
  message(cur?'Donor ažuriran.':'Donor dodan.');editId=null;load();
 };
 s.append(form);
 s.append(mk('h3','Popis ('+rows.length+')'));
 if(!rows.length)s.append(mk('p','Još nema upisanih donora.','muted'));
 rows.forEach(w=>{
  const row=mk('div',null,'item');
  row.append(mk('div',w.name+(w.note?' · '+w.note:'')+' · '+fd(w.donated_on)));
  const act=mk('div');
  const ed=mk('button','Uredi','btn secondary');ed.type='button';ed.onclick=()=>{editId=w.id;render(rows);window.scrollTo({top:0,behavior:'smooth'});};
  const del=mk('button','Ukloni','btn danger');del.type='button';
  del.onclick=async()=>{if(!confirm('Ukloniti donora „'+w.name+'” s popisa?'))return;const x=await db.from('donors').delete().eq('id',w.id);if(x.error)message(x.error.message,'error');else{message('Donor uklonjen.');load();}};
  act.append(ed,del);row.append(act);s.append(row);
 });
}
})();
