"use strict";
(()=>{
const root=document.getElementById('clanovi');
const el=(t,x,c)=>{const n=document.createElement(t);if(x!=null)n.textContent=x;if(c)n.className=c;return n;};
const fmt=v=>v.toLocaleString('hr-HR',{maximumFractionDigits:1});
const DIFFW={'Lagano':0.8,'Srednje':1,'Zahtjevno':1.25};
function matchXp(e){
 const b=e.bgg,mins=e.dur||(b?(b.min+b.max)/2:120);
 const h=Math.min(8,Math.max(0.5,mins/60)),ft=Math.sqrt(h/2),fd=b?0.55+0.2*b.weight:(DIFFW[e.diff]||1);
 let r;
 if(e.comp)r=(e.n>1&&e.rank)?0.2+0.8*(e.n-e.rank)/(e.n-1):(e.win?1:0.2);
 else r=e.win?0.75:0.2+0.55*Math.min(1,Math.max(0,(e.prog||0)/100));
 return 1.2*ft*fd*r;
}
const TIERS=[
 {name:'Filthy Peasant',min:0,icon:'\u{1F9D1}\u200D\u{1F33E}',color:'#8d6e63'},
 {name:'Serf',min:20,icon:'\u26CF\uFE0F',color:'#a1887f'},
 {name:'Yeoman',min:40,icon:'\u{1F3F9}',color:'#7cb342'},
 {name:'Squire',min:65,icon:'\u{1F5E1}\uFE0F',color:'#26a69a'},
 {name:'Man-at-Arms',min:95,icon:'\u{1F6E1}\uFE0F',color:'#42a5f5'},
 {name:'Feudal Lord',min:130,icon:'\u{1F3F0}',color:'#5c6bc0'},
 {name:'Knight',min:170,icon:'\u2694\uFE0F',color:'#7e57c2'},
 {name:'Baron',min:215,icon:'\u{1F40E}',color:'#ab47bc'},
 {name:'Count',min:265,icon:'\u{1F985}',color:'#ec407a'},
 {name:'Duke',min:325,icon:'\u269C\uFE0F',color:'#ef5350'},
 {name:'Prince',min:400,icon:'\u{1F934}',color:'#ff9800'},
 {name:'King',min:500,icon:'\u{1F451}',color:'#fbc02d'}
];
const tierOf=xp=>{let t=TIERS[0];TIERS.forEach(x=>{if(xp>=x.min)t=x;});return t;};
async function page(build){const out=[];for(let o=0;;o+=500){const {data,error}=await build().range(o,o+499);if(error)throw error;out.push(...data);if(data.length<500)return out;}}
async function loadJson(name){try{const r=await fetch(name,{cache:'no-store'});return await r.json();}catch(e){return null;}}
async function donorSets(sb){
 const out={top:new Set(),donors:new Set(),first:null};
 try{
  const r=await sb.from('donors').select('member_id,name,kind,amount,donated_on,created_at');
  if(r.error)return out;
  const map=new Map();
  let first=null;
  (r.data||[]).forEach(x=>{
   if(x.member_id!=null)out.donors.add('m'+String(x.member_id));
   if(!first||String(x.donated_on)+String(x.created_at||'')<String(first.donated_on)+String(first.created_at||''))first=x;
   if(x.kind!=='money')return;
   const k=x.member_id!=null?'m'+String(x.member_id):'n'+String(x.name||'').trim().toLowerCase();
   map.set(k,Math.round(((map.get(k)||0)+(Number(x.amount)||0))*100)/100);
  });
  [...map.entries()].filter(e=>e[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,3).forEach(e=>out.top.add(e[0]));
  if(first&&first.member_id!=null)out.first='m'+String(first.member_id);
  return out;
 }catch(e){return out;}
}
let run=0;
async function load(){
 const my=++run,sb=window.dkSb,u=window.DKUser;
 root.replaceChildren();
 if(!u){root.append(el('p','Prijavi se (gumb Prijava gore) da vidiš ostale članove.'));return;}
 root.append(el('p','Učitavanje…'));
 try{
  const [members,games,res,link]=await Promise.all([
   page(()=>sb.from('members').select('id,name').order('name').order('id')),
   page(()=>sb.from('games').select('id,name').order('id')),
   page(()=>sb.from('match_results').select('match_id,member_id,rank').order('match_id').order('member_id')),
   sb.from('member_accounts').select('member_id').eq('user_id',u.id).maybeSingle()
  ]);
  let matches;
  try{matches=await page(()=>sb.from('matches').select('id,game_id,mode,outcome,played_on,duration_min,progress').order('id'));}
  catch(e){
   try{matches=await page(()=>sb.from('matches').select('id,game_id,mode,outcome,duration_min,progress').order('id'));}
   catch(e2){matches=await page(()=>sb.from('matches').select('id,game_id,mode,outcome').order('id'));}
  }
  const gj=await loadJson('games.json'),bg=(await loadJson('bgg-data.json'))||{};
  const ds=await donorSets(sb);
  if(my!==run)return;
  const selfId=link&&link.data?String(link.data.member_id):null;
  const diff=new Map((Array.isArray(gj)?gj:[]).map(g=>[g.name,g.difficulty]));
  const gm=new Map(games.map(g=>[String(g.id),g.name])),mm=new Map(matches.map(m=>[String(m.id),m]));
  const cnt=new Map();res.forEach(r=>{const k=String(r.match_id);cnt.set(k,(cnt.get(k)||0)+1);});
  const st=new Map(members.map(m=>[String(m.id),{m,n:0,c:0,w:0,xp:0,e:[]}]));
  res.forEach(r=>{
   const s=st.get(String(r.member_id)),m=mm.get(String(r.match_id));
   if(!s||!m)return;
   const name=gm.get(String(m.game_id)),comp=m.mode==='competitive',n=comp?(cnt.get(String(m.id))||0):0;
   const cont=!comp&&m.outcome==='continue';
   const win=comp?r.rank===1:m.outcome==='win';
   s.n++;if(win)s.w++;if(cont)s.c++;
   if(!cont)s.xp+=matchXp({comp,rank:r.rank,n,win,dur:m.duration_min||null,prog:m.progress==null?null:Number(m.progress),diff:diff.get(name),bgg:bg[name]});
   const b=bg[name];
   s.e.push({id:String(m.id),date:m.played_on||null,comp,win,cont,gameId:String(m.game_id),dur:m.duration_min||(b?(b.min+b.max)/2:null),diff:diff.get(name)||null});
  });
  const rows=[...st.values()].sort((a,b)=>b.xp-a.xp||b.n-a.n||a.m.name.localeCompare(b.m.name,'hr'));
  root.replaceChildren();
  root.append(el('p','Poredano po iskustvu (XP). Klik na člana otvara njegov profil.','muted'));
  const grid=el('div');grid.style.cssText='display:grid;gap:10px;margin-top:10px';
  rows.forEach((s,i)=>{
   const t=tierOf(s.xp),own=String(s.m.id)===selfId;
   const a=document.createElement('a');a.href='profil.html?clan='+encodeURIComponent(s.m.id);
   a.setAttribute('aria-label','Profil: '+s.m.name);
   a.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding:12px 14px;border-radius:12px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);border-left:4px solid '+t.color+';color:inherit;text-decoration:none';
   const left=el('div');
   const nm=el('strong',(i+1)+'. '+s.m.name+(own?' (ti)':''));nm.style.fontSize='1.05rem';
   const tr=el('div',t.icon+' '+t.name);tr.style.cssText='color:'+t.color+';font-size:.9rem;margin-top:2px';
   left.append(nm,tr);
   if(window.DKBadges){try{const key='m'+String(s.m.id);const bl=window.DKBadges.compactEl(window.DKBadges.compute(s.e,{donor:ds.donors.has(key),topDonor:ds.top.has(key),firstDonor:ds.first===key}));if(bl)left.append(bl);}catch(e){console.warn('Značke:',e);}}
   const right=el('div');right.style.textAlign='right';
   const xp=el('strong',fmt(s.xp)+' XP');xp.style.fontSize='1.05rem';
   const real=s.n-s.c;
   const sub=el('div',s.n+' '+(s.n===1?'partija':'partija')+' · '+(real?Math.round(s.w/real*100)+' % pobjeda':'nema pobjeda'),'muted');
   right.append(xp,sub);
   a.append(left,right);grid.append(a);
  });
  root.append(grid);
  if(!rows.length)root.append(el('p','Nema članova za prikaz.','muted'));
 }catch(e){
  if(my!==run)return;
  root.replaceChildren(el('p','Članovi se nisu mogli učitati: '+(e.message||e),'stats-error'));
  console.error(e);
 }
}
let tries=0;
(function wait(){
 if(window.dkSb&&window.DKUser!==undefined){load();window.addEventListener('dk-auth',load);}
 else if(tries++<100)setTimeout(wait,100);
 else root.textContent='Prijava nije dostupna. Osvježi stranicu.';
})();
})();
