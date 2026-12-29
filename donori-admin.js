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
let editId=null,members=[],goals=[],goalsErr=null;
async function load(){
 s.replaceChildren(mk('h2','Donori'),mk('p','Učitavam…','muted'));
 const [r,m,gr]=await Promise.all([
  db.from('donors').select('*').order('donated_on',{ascending:false}).order('created_at',{ascending:false}),
  db.from('members').select('id,name').order('name'),
  db.from('donation_goals').select('*').order('created_at',{ascending:true})
 ]);
 members=m.error?[]:(m.data||[]);
 goals=gr.error?[]:(gr.data||[]);
 goalsErr=gr.error?gr.error.message:null;
 if(r.error){s.replaceChildren(mk('h2','Donori'),mk('p','Donori nisu dostupni ('+r.error.message+'). Pokreni donori.sql, donori-vrste.sql, donori-clan.sql i donori-puno-ime.sql u Supabase SQL Editoru.','muted'));return;}
 render(r.data||[]);
}
function renderGoals(rows){
 const wrap=mk('div');
 wrap.append(mk('h3','Cilj prikupljanja'));
 if(goalsErr){wrap.append(mk('p','Ciljevi nisu dostupni ('+goalsErr+'). Pokreni donori-ciljevi.sql u Supabase SQL Editoru.','stats-error'));return wrap;}
 wrap.append(mk('p','Na stranici Doniraj prikazuje se traka napretka. Napredak je zbroj novca donacija od odabranog datuma. Predmeti se ne računaju.','muted'));
 const f=document.createElement('form');
 const lab=(t,i)=>{const l=mk('label',t);l.append(i);return l;};
 const t=Object.assign(document.createElement('input'),{required:true,maxLength:120,placeholder:'npr. Wingspan'});
 const a=Object.assign(document.createElement('input'),{type:'number',required:true,min:'1',max:'1000000',step:'0.01',placeholder:'npr. 60'});
 a.inputMode='decimal';
 const d=Object.assign(document.createElement('input'),{type:'date',required:true,value:iso()});
 const b=mk('button','Dodaj cilj','btn');
 f.append(lab('Naziv cilja (igra)',t),lab('Ciljni iznos (€)',a),lab('Donacije se broje od',d),b);
 f.onsubmit=async e=>{
  e.preventDefault();b.disabled=true;
  const x=await db.from('donation_goals').insert({title:t.value.trim(),target_amount:Math.round(parseFloat(a.value)*100)/100,starts_on:d.value,active:true});
  if(x.error){message('Nije spremljeno: '+x.error.message,'error');b.disabled=false;return;}
  message('Cilj dodan.');load();
 };
 wrap.append(f);
 if(!goals.length)wrap.append(mk('p','Još nema ciljeva.','muted'));
 goals.forEach(g=>{
  const raised=Math.round(rows.filter(r=>r.kind==='money'&&String(r.donated_on)>=String(g.starts_on)).reduce((sum,r)=>sum+(Number(r.amount)||0),0)*100)/100;
  const row=mk('div',null,'item');
  row.append(mk('div',g.title+' · '+eurF(raised)+' / '+eurF(g.target_amount)+' · od '+fd(g.starts_on)+(g.active?'':' · neaktivno')));
  const act=mk('div');
  const tg=mk('button',g.active?'Sakrij':'Prikaži','btn secondary');tg.type='button';
  tg.onclick=async()=>{const x=await db.from('donation_goals').update({active:!g.active}).eq('id',g.id);if(x.error)message(x.error.message,'error');else load();};
  const del=mk('button','Ukloni','btn danger');del.type='button';
  del.onclick=async()=>{if(!confirm('Ukloniti cilj „'+g.title+'”?'))return;const x=await db.from('donation_goals').delete().eq('id',g.id);if(x.error)message(x.error.message,'error');else{message('Cilj uklonjen.');load();}};
  act.append(tg,del);row.append(act);wrap.append(row);
 });
 return wrap;
}
function render(rows){
 s.replaceChildren(mk('h2','Donori'),mk('p','Imena se javno prikazuju na stranici Doniraj. Upiši samo osobe koje su pristale na objavu. Donacije iste osobe se zbrajaju (novac), a na stranici se sortira po ukupnom iznosu. Prva tri donatora po novcu koji su članovi dobivaju značku Top donor.','muted'));
 // Sažetak donacija: izračunava se iz postojećih zapisa, bez promjena baze.
 const moneyRows=rows.filter(x=>x.kind==='money'&&Number(x.amount)>0);
 const itemRows=rows.filter(x=>x.kind==='item');
 const totalMoney=moneyRows.reduce((n,x)=>n+Number(x.amount||0),0);
 const donorKeys=new Set(rows.map(x=>x.member_id!=null?'member:'+x.member_id:'name:'+String(x.name||'').trim().toLocaleLowerCase('hr')).filter(x=>x!=='name:'));
 const stats=mk('section',null,'donation-stats');
 const style=mk('style',".donation-stats{margin:18px 0}.donation-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(155px,1fr));gap:10px;margin:12px 0}.donation-kpi{background:#0e1427;border:1px solid #343e61;border-radius:12px;padding:13px}.donation-kpi b{display:block;font-size:1.35rem;color:#fff}.donation-kpi span{font-size:.82rem;color:#aab5d4}.donation-months{display:grid;gap:8px;margin:12px 0}.donation-month{display:grid;grid-template-columns:72px minmax(40px,1fr) 92px;gap:10px;align-items:center;font-size:.86rem}.donation-track{height:10px;border-radius:20px;background:#28314e;overflow:hidden}.donation-track i{display:block;height:100%;background:#26a88c;border-radius:20px}@media(max-width:480px){.donation-month{grid-template-columns:58px minmax(30px,1fr) 78px;font-size:.78rem}}");
 stats.append(style,mk('h3','Statistika donacija'));
 const kpis=mk('div',null,'donation-kpis');
 const stat=(v,l)=>{const box=mk('div',null,'donation-kpi');box.append(mk('b',v),mk('span',l));kpis.append(box);};
 stat(eurF(totalMoney),'Ukupno prikupljeno');
 stat(String(moneyRows.length),'Novčanih donacija');
 stat(String(donorKeys.size),'Različitih donatora');
 stat(String(itemRows.length),'Doniranih predmeta');
 stats.append(kpis);
 const monthTotals=[];
 const now=new Date();
 for(let i=5;i>=0;i--){const d=new Date(now.getFullYear(),now.getMonth()-i,1),key=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');monthTotals.push({key,label:String(d.getMonth()+1).padStart(2,'0')+'.'+d.getFullYear(),amount:moneyRows.filter(x=>String(x.donated_on||'').slice(0,7)===key).reduce((n,x)=>n+Number(x.amount||0),0)});}
 const maxMonth=Math.max(0,...monthTotals.map(x=>x.amount));
 stats.append(mk('h4','Novčane donacije po mjesecima (zadnjih 6 mjeseci)'));
 const bars=mk('div',null,'donation-months');
 monthTotals.forEach(x=>{const line=mk('div',null,'donation-month');line.append(mk('span',x.label));const track=mk('div',null,'donation-track'),fill=mk('i');fill.style.width=(maxMonth?Math.round(x.amount/maxMonth*100):0)+'%';track.append(fill);line.append(track,mk('strong',eurF(x.amount)));bars.append(line);});
 stats.append(bars);
 const totalsByDonor=new Map();
 moneyRows.forEach(x=>{const key=x.member_id!=null?'member:'+x.member_id:'name:'+String(x.name||'').trim().toLocaleLowerCase('hr');const prev=totalsByDonor.get(key)||{name:x.full_name||x.name||'Nepoznato',amount:0};prev.amount+=Number(x.amount||0);if(x.full_name)prev.name=x.full_name;totalsByDonor.set(key,prev);});
 const top=[...totalsByDonor.values()].sort((a,b)=>b.amount-a.amount).slice(0,5);
 stats.append(mk('h4','Najveći donatori (novčane donacije)'));
 if(!top.length)stats.append(mk('p','Još nema novčanih donacija.','muted'));
 else top.forEach((x,i)=>{const line=mk('div',String(i+1)+'. '+x.name+' · '+eurF(x.amount),'item');stats.append(line);});
 s.append(stats);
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
 s.append(renderGoals(rows));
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
