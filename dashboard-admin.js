"use strict";
(()=>{
const $=id=>document.getElementById(id),sec=$('overview-section');
if(!sec)return;
const st=document.createElement('style');
st.textContent='.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:14px;margin:14px 0 22px}.kpi{background:#0e1427;border:1px solid #343e61;border-radius:14px;padding:16px}.kpi b{display:block;font-size:1.6rem;line-height:1.25;color:#fff;overflow-wrap:anywhere}.kpi span{color:#aab5d4;font-size:.85rem}.kpi small{display:block;color:#7ae3c6;margin-top:4px}.kpi.click{cursor:pointer}.kpi.click:hover{border-color:#7058e8}.charts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin-bottom:22px}.chart-box{background:#0e1427;border:1px solid #343e61;border-radius:14px;padding:14px}.chart-box h3{margin:0 0 10px;font-size:1rem}.chart-wrap{position:relative;height:280px}.chart-empty{color:#aab5d4;margin:0}@media(max-width:800px){.charts{grid-template-columns:1fr}}';
document.head.append(st);
let loaded=false,busy=false,charts=[];
const iso=d=>new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
const fmt=d=>String(d).slice(8,10)+'.'+String(d).slice(5,7)+'.';
const cut=(s,n)=>String(s).length>n?String(s).slice(0,n-1)+'…':String(s);
async function q(t,c){const r=await db.from(t).select(c);if(r.error)throw new Error(t+': '+r.error.message);return r.data||[];}
function kpi(val,label,sub,click){const d=document.createElement('div');d.className='kpi'+(click?' click':'');const b=document.createElement('b');b.textContent=val;const s=document.createElement('span');s.textContent=label;d.append(b,s);if(sub){const m=document.createElement('small');m.textContent=sub;d.append(m);}if(click)d.onclick=click;return d;}
function none(id,t){const w=$(id);if(!w)return;const p=document.createElement('p');p.className='chart-empty';p.textContent=t;w.replaceChildren(p);}
function draw(id,cfg){const w=$(id);if(!w)return;if(!window.Chart){w.textContent='Grafikon nije dostupan (biblioteka nije učitana).';return;}const c=document.createElement('canvas');w.replaceChildren(c);charts.push(new Chart(c,cfg));}
const ax={beginAtZero:true,ticks:{color:'#bac5e3',precision:0},grid:{color:'#394263'}};
const cat={ticks:{color:'#bac5e3'},grid:{display:false}};
const leg={labels:{color:'#bac5e3'}};
async function load(){
if(busy)return;busy=true;
const kp=$('kpis');
if(!loaded)kp.textContent='Učitavam…';
try{
const [events,signups,requests,matches,members,games]=await Promise.all([q('events','id,title,event_date,event_time,capacity,is_private'),q('event_signups','event_id,party_size'),q('event_requests','game_id,game_name,status,requested_date'),q('matches','id,game_id,played_on'),q('members','id'),q('games','id,name')]);
let acc=null,usr=null;try{acc=await q('member_accounts','member_id,user_id');const ur=await db.rpc('admin_list_users');if(ur.error)throw ur.error;usr=ur.data||[];}catch(e){acc=null;usr=null;}
charts.forEach(c=>c.destroy());charts=[];
const now=new Date(),today=iso(now);
const evAt=e=>new Date(e.event_date+'T'+String(e.event_time).slice(0,5)+':00');
const sorted=[...events].sort((a,b)=>evAt(a)-evAt(b));
const upcoming=sorted.filter(e=>evAt(e)>=now);
const taken={};signups.forEach(s=>{taken[s.event_id]=(taken[s.event_id]||0)+Number(s.party_size||1);});
const gname=new Map(games.map(g=>[g.id,g.name]));
const pending=requests.filter(r=>r.status==='pending').length;
const limit=new Date(now.getTime()+30*864e5);
const pub30=upcoming.filter(e=>!e.is_private&&evAt(e)<=limit).length;
const month=today.slice(0,7);
const mMonth=matches.filter(m=>String(m.played_on).slice(0,7)===month).length;
const cnt={};matches.forEach(m=>{cnt[m.game_id]=(cnt[m.game_id]||0)+1;});
const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0];
const next=upcoming[0];
const linkedIds=new Set((acc||[]).map(a=>String(a.member_id)));
const linked=members.filter(m=>linkedIds.has(String(m.id))).length,waiting=members.length-linked;
const linkedUsers=new Set((acc||[]).map(a=>a.user_id));
const freeUsers=usr?usr.filter(u=>!linkedUsers.has(u.id)).length:0;
kp.replaceChildren(
kpi(String(pending),'Zahtjeva na čekanju',pending?'Otvori zahtjeve →':'',()=>{const b=document.querySelector('[data-tab="requests"]');if(b)b.click();}),
kpi(next?fmt(next.event_date):'—','Sljedeći događaj',next?cut(next.title,28)+' · '+(taken[next.id]||0)+' / '+(next.capacity||'∞')+' prijavljeno':'Nema nadolazećih događaja'),
kpi(String(pub30),'Javnih događaja u 30 dana',pub30===0?'Vrijeme je za unos novih':''),
kpi(String(games.length),'Igara u zbirci'),
kpi(String(members.length),'Članova',acc?linked+' povezano s računom':'Povezivanje računa nije postavljeno'),
kpi(acc?String(waiting):'—','Članova čeka račun',acc?(waiting?'Poveži u Rezultati →':'Svi su povezani'):'Pokreni povezivanje-clanova.sql',acc&&waiting?()=>{location.href='rezultati-admin.html';}:null),
kpi(usr?String(usr.length):'—','Registriranih računa',usr?(freeUsers+' bez člana'):''),
kpi(String(mMonth),'Partija ovaj mjesec'),
kpi(top?(gname.get(top[0])||top[0]):'—','Najigranija igra',top?top[1]+' partija':''));
const show=upcoming.length?upcoming.slice(0,8):sorted.slice(-8);
if(!show.length)none('ch-signups','Nema događaja.');else draw('ch-signups',{type:'bar',data:{labels:show.map(e=>fmt(e.event_date)+' '+cut(e.title,18)),datasets:[{label:'Prijavljeno osoba',data:show.map(e=>taken[e.id]||0),backgroundColor:'#7058e8'},{label:'Kapacitet',data:show.map(e=>e.capacity||null),backgroundColor:'#26806f'}]},options:{indexAxis:'y',responsive:true,maintainAspectRatio:false,plugins:{legend:leg},scales:{x:ax,y:cat}}});
const score={};
matches.forEach(m=>{const k=m.game_id;score[k]=score[k]||{n:gname.get(k)||k,p:0,r:0};score[k].p++;});
requests.forEach(r=>{const k=r.game_id||r.game_name;score[k]=score[k]||{n:gname.get(k)||r.game_name||k,p:0,r:0};score[k].r++;});
const tg=Object.values(score).sort((a,b)=>(b.p+b.r)-(a.p+a.r)).slice(0,8);
if(!tg.length)none('ch-games','Još nema partija ni zahtjeva.');else draw('ch-games',{type:'bar',data:{labels:tg.map(x=>cut(x.n,22)),datasets:[{label:'Partije',data:tg.map(x=>x.p),backgroundColor:'#7058e8'},{label:'Zahtjevi za termin',data:tg.map(x=>x.r),backgroundColor:'#26d0a8'}]},options:{indexAxis:'y',responsive:true,maintainAspectRatio:false,plugins:{legend:leg},scales:{x:{...ax,stacked:true},y:{...cat,stacked:true}}}});
const months=[];for(let i=5;i>=0;i--){const d=new Date(now.getFullYear(),now.getMonth()-i,1);months.push(d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'));}
if(!matches.length)none('ch-months','Još nema unesenih partija.');else draw('ch-months',{type:'bar',data:{labels:months.map(m=>m.slice(5)+'.'+m.slice(0,4)),datasets:[{label:'Partije',data:months.map(m=>matches.filter(x=>String(x.played_on).slice(0,7)===m).length),backgroundColor:'#7058e8'}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:leg},scales:{x:cat,y:ax}}});
const wd=['Pon','Uto','Sri','Čet','Pet','Sub','Ned'],dow=d=>(new Date(d+'T12:00:00').getDay()+6)%7;
const ec=wd.map(()=>0),rc=wd.map(()=>0);
events.forEach(e=>{ec[dow(e.event_date)]++;});requests.forEach(r=>{rc[dow(r.requested_date)]++;});
if(!events.length&&!requests.length)none('ch-days','Nema podataka.');else draw('ch-days',{type:'bar',data:{labels:wd,datasets:[{label:'Događaji',data:ec,backgroundColor:'#7058e8'},{label:'Zahtjevi za termin',data:rc,backgroundColor:'#26d0a8'}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:leg},scales:{x:cat,y:ax}}});
loaded=true;
}catch(e){kp.textContent='Pregled nije učitan: '+e.message;}
finally{busy=false;}
}
function download(name,text,type){const b=new Blob([text],{type});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
const cell=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';
const csv=rows=>'\ufeff'+rows.map(r=>r.map(cell).join(',')).join('\n');
async function run(btn,fn){btn.disabled=true;try{await fn();}catch(e){message('Izvoz nije uspio: '+e.message,'error');}finally{btn.disabled=false;}}
$('backup-json').onclick=e=>run(e.currentTarget,async()=>{const out={exported_at:new Date().toISOString()};for(const t of ['games','events','event_signups','event_requests','members','matches','match_results','gallery_items']){const r=await db.from(t).select('*');out[t]=r.error?{error:r.error.message}:r.data;}download('drustveni-krug-backup-'+iso(new Date())+'.json',JSON.stringify(out,null,2),'application/json');message('Sigurnosna kopija preuzeta.');});
$('export-events').onclick=e=>run(e.currentTarget,async()=>{const [ev,su]=await Promise.all([q('events','*'),q('event_signups','event_id,party_size')]);const t={};su.forEach(s=>{t[s.event_id]=(t[s.event_id]||0)+Number(s.party_size||1);});const rows=[['Naziv','Datum','Vrijeme','Lokacija','Broj mjesta','Prijavljeno osoba','Privatni'],...ev.sort((a,b)=>String(a.event_date).localeCompare(String(b.event_date))).map(x=>[x.title,x.event_date,String(x.event_time).slice(0,5),x.location,x.capacity||'',t[x.id]||0,x.is_private?'da':'ne'])];download('dogadaji.csv',csv(rows),'text/csv;charset=utf-8');});
$('export-matches').onclick=e=>run(e.currentTarget,async()=>{const [m,r,mem,g]=await Promise.all([q('matches','*'),q('match_results','*'),q('members','id,name'),q('games','id,name')]);const mn=new Map(mem.map(x=>[x.id,x.name])),gn=new Map(g.map(x=>[x.id,x.name]));const rows=[['Datum','Igra','Način','Ishod','Poglavlje','Sudionici'],...m.sort((a,b)=>String(b.played_on).localeCompare(String(a.played_on))).map(x=>[x.played_on,gn.get(x.game_id)||x.game_id,x.mode==='competitive'?'Natjecateljska':'Kooperativna',x.mode==='cooperative'?(x.outcome==='win'?'Pobjeda':'Poraz'):'',x.chapter||'',r.filter(y=>y.match_id===x.id).sort((a,b)=>(a.rank||0)-(b.rank||0)).map(y=>(y.rank?y.rank+'. ':'')+(mn.get(y.member_id)||'?')).join(', ')])];download('partije.csv',csv(rows),'text/csv;charset=utf-8');});
const panel=$('app-panel');
function maybe(){if(!panel.classList.contains('hidden')&&!sec.classList.contains('hidden')&&typeof db!=='undefined'&&db)load();}
new MutationObserver(maybe).observe(panel,{attributes:true,attributeFilter:['class']});
document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>{const on=b.dataset.tab==='overview';sec.classList.toggle('hidden',!on);if(on)maybe();}));
maybe();
})();
