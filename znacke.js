"use strict";
(()=>{
const el=(t,x,c)=>{const n=document.createElement(t);if(x!=null)n.textContent=x;if(c)n.className=c;return n;};
const LV=['#a1887f','#90a4ae','#fbc02d','#42a5f5','#ab47bc'];
const UNIT={maxDur:' min'};
const FAM=[
 {k:'n',icon:'🎲',items:[[1,'Prva partija','Odigraj prvu partiju'],[10,'10 odigranih partija','Odigraj 10 partija'],[50,'50 odigranih partija','Odigraj 50 partija'],[100,'100 odigranih partija','Odigraj 100 partija']]},
 {k:'games',icon:'🧩',items:[[5,'5 različitih igara','Zaigraj 5 različitih igara'],[10,'10 različitih igara','Zaigraj 10 različitih igara'],[20,'20 različitih igara','Zaigraj 20 različitih igara'],[50,'50 različitih igara','Zaigraj 50 različitih igara']]},
 {k:'w',icon:'🏆',items:[[1,'Prva pobjeda','Pobijedi u partiji'],[10,'10 pobjeda','Pobijedi u 10 partija'],[25,'25 pobjeda','Pobijedi u 25 partija'],[50,'50 pobjeda','Pobijedi u 50 partija'],[100,'100 pobjeda','Pobijedi u 100 partija']]},
 {k:'days',icon:'📅',items:[[1,'Prvi događaj','Sudjeluj u partiji na igraonici'],[5,'5 događaja','Sudjeluj na 5 različitih igraonica'],[10,'10 događaja','Sudjeluj na 10 različitih igraonica'],[25,'25 događaja','Sudjeluj na 25 različitih igraonica'],[50,'50 događaja','Sudjeluj na 50 različitih igraonica']]},
 {k:'streak',icon:'🔥',items:[[3,'Hat-trick','Pobijedi u 3 partije zaredom'],[5,'Nezaustavljiv','Pobijedi u 5 partija zaredom']]},
 {k:'coopW',icon:'🤝',items:[[1,'Prva timska pobjeda','Pobijedi u kooperativnoj partiji'],[5,'Timski igrač','Pobijedi u 5 kooperativnih partija'],[25,'Kapetan ekipe','Pobijedi u 25 kooperativnih partija'],[50,'Gospodar saveza','Pobijedi u 50 kooperativnih partija']]},
 {k:'compN',icon:'⚔️',items:[[10,'Natjecatelj','Odigraj 10 natjecateljskih partija'],[25,'Veteran arene','Odigraj 25 natjecateljskih partija'],[50,'Gladijator','Odigraj 50 natjecateljskih partija'],[100,'Legenda arene','Odigraj 100 natjecateljskih partija']]},
 {k:'maxDur',icon:'⏳',items:[[180,'Maratonac','Odigraj partiju dugu barem 3 sata']]},
 {k:'hardW',icon:'🧠',items:[[5,'Hrabri strateg','Pobijedi u 5 partija zahtjevnih igara'],[25,'Majstor teških igara','Pobijedi u 25 partija zahtjevnih igara'],[50,'Veliki majstor','Pobijedi u 50 partija zahtjevnih igara'],[100,'Legenda strategije','Pobijedi u 100 partija zahtjevnih igara']]},
 {k:'firstDonor',icon:'🥇',items:[[1,'Prvi donator','Prvi si donirao udruzi']]},
 {k:'donor',icon:'🎁',items:[[1,'Donator','Podrži udrugu donacijom']]},
 {k:'topDonor',icon:'💜',items:[[1,'Top donor','Budi među 3 najveća donatora udruge']]}
];
function stats(es){
 const s={n:0,games:0,w:0,days:0,streak:0,coopW:0,compN:0,maxDur:0,hardW:0,firstDonor:0,donor:0,topDonor:0};
 const g=new Set(),d=new Set();let cur=0;
 const arr=[...es].sort((a,b)=>String(a.date||'').localeCompare(String(b.date||''))||String(a.id).localeCompare(String(b.id)));
 arr.forEach(e=>{
  s.n++;g.add(e.gameId);if(e.date)d.add(e.date);
  if(e.win){s.w++;cur++;if(cur>s.streak)s.streak=cur;if(!e.comp)s.coopW++;if(e.diff==='Zahtjevno')s.hardW++;}else cur=0;
  if(e.comp)s.compN++;
  if(e.dur&&e.dur>s.maxDur)s.maxDur=e.dur;
 });
 s.games=g.size;s.days=d.size;return s;
}
function compute(es,extra){
 const s=stats(es||[]);
 const x=extra||{};
 s.firstDonor=x.firstDonor?1:0;
 s.donor=x.donor&&!x.firstDonor?1:0;
 s.topDonor=x.topDonor?1:0;
 return FAM.map(f=>({k:f.k,icon:f.icon,value:s[f.k]||0,items:f.items.map(([goal,name,desc],i)=>({goal,name,desc,lvl:i,earned:(s[f.k]||0)>=goal}))}));
}
function compactEl(fams){
 const hi=[];
 fams.forEach(f=>{const e=f.items.filter(i=>i.earned);if(e.length)hi.push({f,t:e[e.length-1]});});
 if(!hi.length)return null;
 const row=el('div');row.style.cssText='display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:6px';
 hi.forEach(({f,t})=>{const b=el('span',f.icon);b.title=t.name+' – '+t.desc;b.style.cssText='font-size:.95rem;padding:2px 6px;border-radius:999px;border:1px solid '+LV[t.lvl%LV.length]+';background:rgba(255,255,255,.06)';row.append(b);});
 const total=fams.reduce((a,f)=>a+f.items.filter(i=>i.earned).length,0);
 const c=el('span',total+' '+(total%10===1&&total%100!==11?'značka':'značaka'),'muted');c.style.fontSize='.8rem';row.append(c);
 return row;
}
function card(f,i,value){
 const c=LV[i.lvl%LV.length],d=el('div');
 d.style.cssText='padding:12px;border-radius:12px;background:rgba(255,255,255,.06);border:1px solid '+(i.earned?c:'rgba(255,255,255,.12)')+';'+(i.earned?'':'opacity:.6');
 const top=el('div');top.style.cssText='display:flex;gap:10px;align-items:center';
 const ic=el('span',f.icon);ic.style.cssText='font-size:1.6rem;'+(i.earned?'':'filter:grayscale(1)');
 const tx=el('div');const nm=el('strong',i.name);nm.style.display='block';
 const ds=el('span',i.desc,'muted');ds.style.fontSize='.85rem';
 tx.append(nm,ds);top.append(ic,tx);d.append(top);
 if(i.earned){const ok=el('div','✓ Osvojeno');ok.style.cssText='margin-top:8px;font-size:.85rem;color:'+c;d.append(ok);}
 else if(f.k==='topDonor'||f.k==='donor'||f.k==='firstDonor'){const pr=el('div','Još nije osvojeno','muted');pr.style.cssText='margin-top:8px;font-size:.85rem';d.append(pr);}
 else{
  const v=Math.min(value,i.goal);
  const bar=el('div');bar.style.cssText='height:6px;border-radius:4px;background:rgba(255,255,255,.12);margin-top:10px;overflow:hidden';
  const fill=el('i');fill.style.cssText='display:block;height:100%;background:'+c+';width:'+Math.round(v/i.goal*100)+'%';
  bar.append(fill);
  const pr=el('div',v+' / '+i.goal+(UNIT[f.k]||''),'muted');pr.style.cssText='margin-top:4px;font-size:.85rem';
  d.append(bar,pr);
 }
 return d;
}
function profileEl(fams){
 const sec=el('section',null,'stats-box');
 const total=fams.reduce((a,f)=>a+f.items.length,0),got=fams.reduce((a,f)=>a+f.items.filter(i=>i.earned).length,0);
 const info=el('p','','muted');
 const grid=el('div');grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px';
 const btn=el('button','Prikaži sve značke','btn secondary');btn.type='button';btn.style.marginTop='12px';
 let all=false;
 const draw=()=>{
  grid.replaceChildren();
  const list=[];
  fams.forEach(f=>f.items.forEach(i=>{if(all||i.earned)list.push(card(f,i,f.value));}));
  if(list.length)grid.append(...list);else grid.append(el('p','Još nema osvojenih značaka.','muted'));
  info.textContent='Osvojeno '+got+' od '+total+'.'+(all?'':' Prikazane su samo osvojene značke.');
  btn.textContent=all?'Prikaži samo osvojene':'Prikaži sve značke';
 };
 btn.onclick=()=>{all=!all;draw();};
 draw();
 sec.append(el('h2','Značke'),info,grid,btn);
 return sec;
}
window.DKBadges={compute,compactEl,profileEl};

const box=document.getElementById('znacke');
if(!box)return;
async function page(build){const out=[];for(let o=0;;o+=500){const {data,error}=await build().range(o,o+499);if(error)throw error;out.push(...data);if(data.length<500)return out;}}
async function loadJson(name){try{const r=await fetch(name,{cache:'no-store'});return await r.json();}catch(e){return null;}}
async function donorStatus(sb,mid){
 const none={donor:false,topDonor:false,firstDonor:false};
 try{
  const r=await sb.from('donors').select('member_id,name,kind,amount,donated_on,created_at');
  if(r.error)return none;
  const rows=r.data||[];
  const map=new Map();
  let donor=false,first=null;
  rows.forEach(x=>{
   if(x.member_id!=null&&String(x.member_id)===String(mid))donor=true;
   if(!first||String(x.donated_on)+String(x.created_at||'')<String(first.donated_on)+String(first.created_at||''))first=x;
   if(x.kind!=='money')return;
   const k=x.member_id!=null?'m'+String(x.member_id):'n'+String(x.name||'').trim().toLowerCase();
   map.set(k,Math.round(((map.get(k)||0)+(Number(x.amount)||0))*100)/100);
  });
  const top=[...map.entries()].filter(e=>e[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,3);
  return {donor,topDonor:top.some(([k])=>k==='m'+String(mid)),firstDonor:!!(first&&first.member_id!=null&&String(first.member_id)===String(mid))};
 }catch(e){return none;}
}
let run=0;
async function load(){
 const my=++run,sb=window.dkSb,u=window.DKUser;
 box.replaceChildren();
 if(!sb||!u)return;
 try{
  let mid=new URLSearchParams(location.search).get('clan');
  if(!mid){
   const l=await sb.from('member_accounts').select('member_id').eq('user_id',u.id).maybeSingle();
   if(l.error||!l.data||my!==run)return;
   mid=String(l.data.member_id);
  }
  const res=await page(()=>sb.from('match_results').select('match_id,rank').eq('member_id',mid).order('match_id'));
  const ids=[...new Set(res.map(r=>String(r.match_id)))];
  const cols=['id,game_id,mode,outcome,played_on,duration_min','id,game_id,mode,outcome,played_on','id,game_id,mode,outcome'];
  const mm=new Map();
  for(let i=0;i<ids.length;i+=80){
   const chunk=ids.slice(i,i+80);let rows=null;
   for(const c of cols){const q=await sb.from('matches').select(c).in('id',chunk);if(!q.error){rows=q.data;break;}}
   (rows||[]).forEach(m=>mm.set(String(m.id),m));
  }
  const games=await page(()=>sb.from('games').select('id,name,difficulty').order('id'));
  const gd=new Map(games.map(g=>[String(g.id),g]));
  const bg=(await loadJson('bgg-data.json'))||{};
  const ds=await donorStatus(sb,mid);
  if(my!==run)return;
  const es=[];
  res.forEach(r=>{
   const m=mm.get(String(r.match_id));if(!m)return;
   const comp=m.mode==='competitive',g=gd.get(String(m.game_id)),b=g?bg[g.name]:null;
   es.push({id:String(m.id),date:m.played_on||null,comp,win:comp?r.rank===1:m.outcome==='win',gameId:String(m.game_id),dur:m.duration_min||(b?(b.min+b.max)/2:null),diff:g?g.difficulty:null});
  });
  box.replaceChildren(profileEl(compute(es,ds)));
 }catch(e){console.warn('Značke:',e);}
}
let tries=0;
(function wait(){
 if(window.dkSb&&window.DKUser!==undefined){load();window.addEventListener('dk-auth',load);}
 else if(tries++<100)setTimeout(wait,100);
})();
})();
