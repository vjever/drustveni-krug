"use strict";
(()=>{
const $=id=>document.getElementById(id);
const panel=$('app-panel'),tabs=document.querySelector('.tabs');
if(!panel||!tabs)return;
const mk=(t,x,c)=>{const n=document.createElement(t);if(x!=null)n.textContent=x;if(c)n.className=c;return n;};
const secs={};
[['stats','Statistika'],['attendance','Dolasci']].forEach(([k,label])=>{
 const b=mk('button',label,'btn secondary');b.dataset.tab=k;b.type='button';b.onclick=()=>open(k);tabs.append(b);
 const s=mk('section',null,'panel hidden');s.id=k+'-section';panel.append(s);secs[k]=s;
});
document.querySelectorAll('[data-tab]').forEach(b=>{if(!secs[b.dataset.tab])b.addEventListener('click',()=>Object.values(secs).forEach(s=>s.classList.add('hidden')));});
function open(k){
 document.querySelectorAll('[data-tab]').forEach(x=>{const on=x.dataset.tab===k;x.classList.toggle('active',on);x.classList.toggle('secondary',!on);});
 ['overview','games','events','requests'].forEach(id=>{const s=$(id+'-section');if(s)s.classList.add('hidden');});
 Object.keys(secs).forEach(id=>secs[id].classList.toggle('hidden',id!==k));
 if(k==='stats')loadStats();else loadAtt();
}
let charts=[];
const iso=d=>new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
const dm=d=>String(d).slice(8,10)+'.'+String(d).slice(5,7)+'.'+String(d).slice(0,4);
const num=v=>v.toLocaleString('hr-HR',{maximumFractionDigits:1});
const cut=(s,n)=>String(s).length>n?String(s).slice(0,n-1)+'…':String(s);
const ax={beginAtZero:true,ticks:{color:'#bac5e3',precision:0},grid:{color:'#394263'}};
const cat={ticks:{color:'#bac5e3'},grid:{display:false}};
const leg={labels:{color:'#bac5e3'}};
async function qa(t,c){const out=[];for(let o=0;;o+=1000){const r=await db.from(t).select(c).order('id').range(o,o+999);if(r.error)throw new Error(t+': '+r.error.message);out.push(...(r.data||[]));if(!r.data||r.data.length<1000)return out;}}
function kpi(val,label,sub){const d=mk('div',null,'kpi');d.append(mk('b',val),mk('span',label));if(sub)d.append(mk('small',sub));return d;}
function chartBox(title,id){const b=mk('div',null,'chart-box');b.append(mk('h3',title));const w=mk('div',null,'chart-wrap');w.id=id;b.append(w);return b;}
function draw(id,cfg){const w=$(id);if(!w)return;if(!window.Chart){w.textContent='Grafikon nije dostupan.';return;}const c=document.createElement('canvas');w.replaceChildren(c);charts.push(new Chart(c,cfg));}
function table(head,rows){
 const t=mk('table');t.style.cssText='width:100%;border-collapse:collapse';
 const th=mk('thead'),tr=mk('tr');head.forEach(h=>{const c=mk('th',h);c.style.cssText='text-align:left;padding:6px 8px;border-bottom:1px solid #343e61';tr.append(c);});th.append(tr);t.append(th);
 const tb=mk('tbody');rows.forEach(r=>{const x=mk('tr');r.forEach(v=>{const c=mk('td',String(v));c.style.cssText='padding:6px 8px;border-bottom:1px solid #262f4d';x.append(c);});tb.append(x);});t.append(tb);
 const w=mk('div');w.style.overflowX='auto';w.append(t);return w;
}
let busyS=false,busyA=false;
async function loadStats(){
 if(busyS)return;busyS=true;
 const s=secs.stats;s.replaceChildren(mk('h2','Statistika'),mk('p','Učitavam…','muted'));
 try{
  const [events,signups,matches,games]=await Promise.all([qa('events','id,title,event_date,capacity,is_private'),qa('event_signups','id,event_id,party_size'),qa('matches','id,game_id'),qa('games','id,name')]);
  charts.forEach(c=>c.destroy());charts=[];
  const today=iso(new Date());
  const taken={};signups.forEach(x=>{taken[x.event_id]=(taken[x.event_id]||0)+Number(x.party_size||1);});
  const past=events.filter(e=>String(e.event_date)<=today);
  const pubPast=past.filter(e=>!e.is_private);
  const capPast=pubPast.filter(e=>e.capacity);
  const fillOf=e=>Math.min(1,(taken[e.id]||0)/e.capacity);
  const avgFill=capPast.length?capPast.reduce((a,e)=>a+fillOf(e),0)/capPast.length:null;
  const avgSign=pubPast.length?pubPast.reduce((a,e)=>a+(taken[e.id]||0),0)/pubPast.length:null;
  const gname=new Map(games.map(g=>[String(g.id),g.name]));
  const cnt={};matches.forEach(m=>{cnt[m.game_id]=(cnt[m.game_id]||0)+1;});
  const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1]);
  const now=new Date(),months=[];
  for(let i=-11;i<=2;i++){const d=new Date(now.getFullYear(),now.getMonth()+i,1);months.push(d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'));}
  const label=m=>m.slice(5)+'.'+m.slice(0,4);
  const evPer=months.map(m=>events.filter(e=>String(e.event_date).slice(0,7)===m).length);
  const fillPer=months.map(m=>{const l=capPast.filter(e=>String(e.event_date).slice(0,7)===m);return l.length?Math.round(l.reduce((a,e)=>a+fillOf(e),0)/l.length*100):null;});
  const k=mk('div',null,'kpis');
  k.append(
   kpi(String(past.length),'Održanih događaja','od ukupno '+events.length+' u bazi'),
   kpi(avgFill==null?'—':Math.round(avgFill*100)+' %','Prosječna popunjenost','na '+capPast.length+' javnih događaja s ograničenim brojem mjesta'),
   kpi(avgSign==null?'—':num(avgSign),'Prosječno prijavljenih osoba','po javnom održanom događaju'),
   kpi(top.length?(gname.get(String(top[0][0]))||String(top[0][0])):'—','Najigranija igra',top.length?top[0][1]+' partija':'')
  );
  const grid=mk('div',null,'charts');
  grid.append(chartBox('Događaja po mjesecu','st-ev'),chartBox('Prosječna popunjenost po mjesecu (%)','st-fill'),chartBox('Najigranije igre (broj partija)','st-games'));
  s.replaceChildren(mk('h2','Statistika'),k,grid);
  draw('st-ev',{type:'bar',data:{labels:months.map(label),datasets:[{label:'Događaja',data:evPer,backgroundColor:'#7058e8'}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:leg},scales:{x:cat,y:ax}}});
  draw('st-fill',{type:'bar',data:{labels:months.map(label),datasets:[{label:'Popunjenost %',data:fillPer,backgroundColor:'#26d0a8'}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:leg},scales:{x:cat,y:{...ax,max:100}}}});
  if(!top.length){const w=$('st-games');if(w)w.textContent='Još nema unesenih partija.';}
  else{const t10=top.slice(0,10);draw('st-games',{type:'bar',data:{labels:t10.map(x=>cut(gname.get(String(x[0]))||x[0],24)),datasets:[{label:'Partije',data:t10.map(x=>x[1]),backgroundColor:'#7058e8'}]},options:{indexAxis:'y',responsive:true,maintainAspectRatio:false,plugins:{legend:leg},scales:{x:ax,y:cat}}});}
 }catch(e){s.replaceChildren(mk('h2','Statistika'),mk('p','Statistika nije učitana: '+e.message,'muted'));}
 finally{busyS=false;}
}
function download(name,text){const b=new Blob([text],{type:'text/csv;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
const cell=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';
async function loadAtt(){
 if(busyA)return;busyA=true;
 const s=secs.attendance;s.replaceChildren(mk('h2','Evidencija dolazaka'),mk('p','Učitavam…','muted'));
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
 finally{busyA=false;}
}
})();
