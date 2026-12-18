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
const eurF=v=>Number(v).toLocaleString('hr-HR',{minimumFractionDigits:2,maximumFractionDigits:2})+' €';
let editId=null,members=[];
async function load(){
 s.replaceChildren(mk('h2','Donori'),mk('p','Učitavam…','muted'));
 const [r,m]=await Promise.all([
  db.from('donors').select('*').order('donated_on',{ascending:false}).order('created_at',{ascending:false}),
  db.from('members').select('id,name').order('name')
 ]);
 members=m.error?[]:(m.data||[]);
 if(r.error){s.replaceChildren(mk('h2','Donori'),mk('p','Donori nisu dostupni ('+r.error.message+'). Pokreni donori.sql, donori-vrste.sql, donori-clan.sql i donori-puno-ime.sql u Supabase SQL Editoru.','muted'));return;}
 render(r.data||[]);
}
function render(rows){
 s.replaceChildren(mk('h2','Donori'),mk('p','Imena se javno prikazuju na stranici Doniraj. Upiši samo osobe koje su pristale na objavu. Donacije iste osobe se zbrajaju (novac), a na stranici se sortira po ukupnom iznosu. Prva tri donatora po novcu koji su članovi dobivaju značku Top donor.','muted'));
 if(rows.length&&rows.some(x=>!x.kind)){s.append(mk('p','Pokreni donori-vrste.sql u Supabase SQL Editoru da bi novac i predmeti radili.','stats-error'));}
 if(rows.length&&!('member_id' in rows[0])){s.append(mk('p','Pokreni donori-clan.sql u Supabase SQL Editoru da bi se mogao odabrati član.','stats-error'));}
 if(rows.length&&!('full_name' in rows[0])){s.append(mk('p','Pokreni donori-puno-ime.sql u Supabase SQL Editoru da bi se mogli upisati puna imena članova.','stats-error'));}
 const lastFull=new Map();
 rows.forEach(x=>{if(x.member_id!=null&&x.full_name&&!lastFull.has(String(x.member_id)))lastFull.set(String(x.member_id),x.full_name);});
 const cur=rows.find(x=>x.id===editId)||null;
 const form=document.createElement('form');
 const lab=(t,i)=>{const l=mk('label',t);l.append(i);return l;};
 const dl=document.createElement('datalist');dl.id='donor-names';
 [...new Set(rows.filter(x=>x.member_id==null).map(x=>x.name))].forEach(n=>{const o=document.createElement('option');o.value=n;dl.append(o);});
 const who=document.createElement('select');
 who.append(new Option('Nije član (upiši ime)',''));
 members.forEach(m=>who.append(new Option(m.name,String(m.id))));
 who.value=cur&&cur.member_id!=null?String(cur.member_id):'';
 const nm=Object.assign(document.createElement('input'),{maxLength:80,placeholder:'Ime i prezime donora',value:cur&&cur.member_id==null?cur.name:''});
 nm.setAttribute('list','donor-names');
 const lNm=lab('Ime i prezime donora',nm);
 const fn=Object.assign(document.createElement('input'),{maxLength:120,placeholder:'npr. Gordan Belas',value:cur&&cur.member_id!=null?(cur.full_name||lastFull.get(String(cur.member_id))||''):''});
 const lFn=lab('Puno ime i prezime (prikazuje se javno)',fn);
 const syncW=()=>{const isM=who.value!=='';lNm.style.display=isM?'none':'';lFn.style.display=isM?'':'none';nm.required=!isM;fn.required=isM;};
 who.onchange=()=>{if(who.value!=='')fn.value=lastFull.get(who.value)||'';syncW();};
 syncW();
 const kind=document.createElement('select');kind.append(new Option('Novac','money'),new Option('Predmet','item'));kind.value=cur&&cur.kind==='item'?'item':'money';
 const am=Object.assign(document.createElement('input'),{type:'number',min:'0.01',max:'1000000',step:'0.01',placeholder:'npr. 20,00',value:cur&&cur.kind==='money'&&cur.amount!=null?String(cur.amount):''});
 am.inputMode='decimal';
 const it=Object.assign(document.createElement('input'),{maxLength:200,placeholder:'npr. igra Wingspan',value:cur&&cur.kind==='item'&&cur.item?cur.item:''});
 const dt=Object.assign(document.createElement('input'),{type:'date',required:true,value:cur?String(cur.donated_on).slice(0,10):iso()});
 const lAm=lab('Iznos (€)',am),lIt=lab('Predmet (što se donira)',it);
 const sync=()=>{const m=kind.value==='money';lAm.style.display=m?'':'none';lIt.style.display=m?'none':'';am.required=m;it.required=!m;};
 kind.onchange=sync;sync();
 const save=mk('button',cur?'Spremi promjene':'Dodaj donora','btn');
 form.append(dl,lab('Donor (član udruge)',who),lNm,lFn,lab('Vrsta donacije',kind),lAm,lIt,lab('Datum',dt),save);
 if(cur){const c=mk('button','Odustani','btn secondary');c.type='button';c.onclick=()=>{editId=null;render(rows);};form.append(c);}
 form.onsubmit=async e=>{
  e.preventDefault();save.disabled=true;
  const money=kind.value==='money';
  const mem=who.value!==''?members.find(m=>String(m.id)===who.value):null;
  const payload={name:mem?mem.name:nm.value.trim(),member_id:mem?mem.id:null,full_name:mem?(fn.value.trim()||null):null,kind:kind.value,amount:money?Math.round(parseFloat(am.value)*100)/100:null,item:money?null:it.value.trim(),note:null,donated_on:dt.value};
  if(money&&!(payload.amount>0)){message('Upiši iznos veći od 0.','error');save.disabled=false;return;}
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
  const what=w.kind==='money'?eurF(w.amount):(w.kind==='item'?'Predmet: '+(w.item||''):(w.note||''));
  row.append(mk('div',(w.full_name||w.name)+(w.member_id!=null?' (član)':'')+' · '+what+' · '+fd(w.donated_on)));
  const act=mk('div');
  const ed=mk('button','Uredi','btn secondary');ed.type='button';ed.onclick=()=>{editId=w.id;render(rows);window.scrollTo({top:0,behavior:'smooth'});};
  const del=mk('button','Ukloni','btn danger');del.type='button';
  del.onclick=async()=>{if(!confirm('Ukloniti donora „'+(w.full_name||w.name)+'” s popisa?'))return;const x=await db.from('donors').delete().eq('id',w.id);if(x.error)message(x.error.message,'error');else{message('Donor uklonjen.');load();}};
  act.append(ed,del);row.append(act);s.append(row);
 });
}
})();
