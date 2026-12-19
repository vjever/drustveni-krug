"use strict";
(()=>{
const root=document.getElementById('profil'),NS='http://www.w3.org/2000/svg';
const el=(t,x,c)=>{const n=document.createElement(t);if(x!=null)n.textContent=x;if(c)n.className=c;return n;};
const sv=(t,a,x)=>{const n=document.createElementNS(NS,t);for(const k in a)n.setAttribute(k,a[k]);if(x!=null)n.textContent=x;return n;};
const stl=document.createElement('style');stl.textContent='details.zl>summary{list-style:none;display:inline-block;cursor:pointer;margin:0}details.zl>summary::-webkit-details-marker{display:none}';document.head.append(stl);
const INK='#e9e5ff',MUTE='#aab5d4',GRID='rgba(255,255,255,.14)',ACC='#a78bfa',WIN='#34d399',OTH='#fb923c',OTHW='#fde047';
const pct=x=>Math.round(x)+' %';
const fmtN=v=>v.toLocaleString('hr-HR',{maximumFractionDigits:2});
const POS=['Fair play','Dobar učitelj pravila','Strpljiv','Duša društva','Taktičar','Dobar gubitnik','Skromni pobjednik','Diplomat','Majstor blefa','Brzi potezi','Domaćin','Mozak operacije'];
const NEG=['Cry baby','Predugo razmišlja','Svađalac','Kingmaker','Pravila-lawyer','Juda','Nije ga briga','Pametuje','Mobitel u ruci','Mijenja potez','Drama queen','Uvijek kasni','Pobjeda po svaku cijenu'];
const DIFFW={'Lagano':0.8,'Srednje':1,'Zahtjevno':1.25};
function matchXp(e){
 const b=e.bgg,mins=e.dur||(b?(b.min+b.max)/2:120);
 const h=Math.min(8,Math.max(0.5,mins/60)),ft=Math.sqrt(h/2),fd=b?0.55+0.2*b.weight:(DIFFW[e.diff]||1);
 let r;
 if(e.comp)r=(e.n>1&&e.rank)?0.2+0.8*(e.n-e.rank)/(e.n-1):(e.win?1:0.2);
 else r=e.win?0.75:0.2+0.55*Math.min(1,Math.max(0,(e.prog||0)/100));
 return 1.2*ft*fd*r;
}
let diffMap=null,bggMap=null;
async function loadDiff(){
 if(diffMap)return diffMap;
 diffMap=new Map();
 try{const r=await fetch('games.json',{cache:'no-store'});const j=await r.json();j.forEach(g=>diffMap.set(g.name,g.difficulty));}catch(e){}
 return diffMap;
}
async function loadBgg(){
 if(bggMap)return bggMap;
 bggMap={};
 try{const r=await fetch('bgg-data.json',{cache:'no-store'});bggMap=await r.json();}catch(e){}
 return bggMap;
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
function expCard(entries){
 const wins=entries.filter(e=>e.win).length,played=entries.filter(e=>!e.cont).length;
 const xp=entries.reduce((s,e)=>s+e.xp,0),fmt=v=>v.toLocaleString('hr-HR',{maximumFractionDigits:1});
 let idx=0;TIERS.forEach((t,i)=>{if(xp>=t.min)idx=i;});
 const t=TIERS[idx],next=TIERS[idx+1];
 const box=el('section',null,'stats-box');
 box.append(el('h2','Experience'));
 const head=el('div');head.style.cssText='display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin:8px 0 14px';
 const av=el('div',t.icon);av.style.cssText='width:76px;height:76px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:40px;background:rgba(0,0,0,.3);border:3px solid '+t.color+';box-shadow:0 0 14px '+t.color+'66';
 av.setAttribute('role','img');av.setAttribute('aria-label','Avatar: '+t.name);
 const info=el('div');
 const nm=el('div',t.name);nm.style.cssText='font-size:1.4rem;font-weight:700;color:'+t.color;
 info.append(nm,el('p','Razina '+(idx+1)+' od '+TIERS.length+' · '+fmt(xp)+' XP','muted'));
 head.append(av,info);box.append(head);
 const bar=el('div');bar.style.cssText='height:12px;border-radius:999px;background:rgba(255,255,255,.12);overflow:hidden';
 const fill=el('div'),p=next?Math.min(100,(xp-t.min)/(next.min-t.min)*100):100;
 fill.style.cssText='height:100%;width:'+p.toFixed(1)+'%;background:'+t.color;
 bar.append(fill);box.append(bar);
 box.append(el('p',next?fmt(next.min-xp)+' XP do razine '+next.name+' ('+fmt(next.min)+' XP)':'Najviša razina dosegnuta. Živio kralj!','muted'));
 box.append(el('p','Pobjede: '+wins+' · Odigrane partije: '+played+' · Prosjek: '+fmt(played?xp/played:0)+' XP po partiji'));
 box.append(el('p','XP partije = 1,2 × √(trajanje u satima ÷ 2) × (0,55 + 0,2 × BGG weight igre) × rezultat. Trajanje i weight uzimaju se s BoardGameGeeka (sredina raspona trajanja), osim ako je za partiju upisano stvarno trajanje. Rezultat: natjecateljska partija 0,2 do 1,0 prema mjestu; kooperativna pobjeda 0,75, a poraz 0,2 do 0,75 prema napretku. Kooperativna partija s ishodom „Nastavljamo” ne nosi XP; XP se dobiva tek kad partija završi pobjedom ili porazom.','muted'));
 const track=el('div');track.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin-top:12px';
 TIERS.forEach((x,i)=>{const c=el('div',x.icon+' '+x.name+' · '+x.min);c.style.cssText='padding:6px 10px;border-radius:999px;font-size:.82rem;border:1px solid '+(i<=idx?x.color:'rgba(255,255,255,.18)')+';opacity:'+(i<=idx?1:.5)+(i===idx?';background:'+x.color+'33;font-weight:700':'');c.title=x.min+' XP';track.append(c);});
 box.append(track);
 return box;
}
async function receivedBox(sb,viewId,own){
 const {data,error}=await sb.rpc('member_notes',{p_member:String(viewId)});
 if(error)return null;
 const box=el('section',null,'stats-box');
 box.append(el('h2',own?'Što drugi kažu o tebi':'Dojmovi suigrača'));
 const rows=data||[];
 if(!rows.length){box.append(el('p','Još nema oznaka ni komentara.','muted'));return box;}
 const cnt=new Map();
 rows.forEach(r=>{if(r.tag)cnt.set(r.tag,(cnt.get(r.tag)||0)+1);});
 const chips=el('div');chips.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 14px';
 [...cnt.entries()].sort((a,b)=>b[1]-a[1]).forEach(([t,n])=>{
  const pos=POS.includes(t),c=el('span',t+' × '+n);
  c.style.cssText='padding:6px 12px;border-radius:999px;font-size:.9rem;font-weight:600;border:1px solid '+(pos?WIN:OTH)+';background:'+(pos?'rgba(52,211,153,.15)':'rgba(251,146,60,.15)');
  chips.append(c);
 });
 box.append(chips);
 const cm=rows.filter(r=>r.comment).slice(0,15);
 if(cm.length){
  const list=el('div');
  cm.forEach(r=>list.append(el('p','„'+r.comment+'” · '+window.DK.date(String(r.created_at).slice(0,10)),'muted')));
  box.append(el('h3','Komentari'),list);
 }
 box.append(el('p','Oznake i komentari su anonimni i vide ih samo prijavljeni članovi.','muted'));
 return box;
}
function notesPanel(sb,entries,members,mid){
 const box=el('section',null,'stats-box');
 box.append(el('h2','Ocijeni suigrače'),el('p','Nakon partije možeš ostaviti oznaku i/ili komentar o suigračima (komentar može biti i šala). Ocjene su anonimne, vide ih samo prijavljeni članovi, a možeš ih kasnije promijeniti ili obrisati (ostavi prazno).','muted'));
 const names=new Map(members.map(m=>[String(m.id),m.name]));
 entries.slice(0,10).forEach(e=>{
  const others=(e.players||[]).filter(p=>String(p)!==String(mid));
  if(!others.length)return;
  const d=document.createElement('details');d.className='zl';d.style.margin='8px 0';
  d.append(el('summary',window.DK.date(e.date)+' · '+e.game,'btn secondary'));
  const body=el('div');body.style.marginTop='8px';d.append(body);
  let loaded=false;
  d.addEventListener('toggle',async()=>{
   if(!d.open||loaded)return;
   loaded=true;
   body.append(el('p','Učitavanje…','muted'));
   const {data,error}=await sb.rpc('my_match_notes',{p_match_id:String(e.id)});
   body.replaceChildren();
   if(error){body.append(el('p','Ocjene trenutno nisu dostupne. Administrator treba pokrenuti ocjene-suigraca.sql u Supabaseu.','stats-error'));return;}
   const mine=new Map((data||[]).map(r=>[String(r.target_member),r]));
   others.forEach(pid=>{
    const prev=mine.get(String(pid))||{};
    const row=el('div');row.style.cssText='display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0';
    const nm=el('strong',names.get(String(pid))||'Član');nm.style.minWidth='110px';
    const sel=document.createElement('select');sel.setAttribute('aria-label','Oznaka za '+nm.textContent);
    sel.append(new Option('— bez oznake —',''));
    const gp=document.createElement('optgroup');gp.label='Pozitivne';POS.forEach(t=>gp.append(new Option(t,t)));
    const gn=document.createElement('optgroup');gn.label='Negativne';NEG.forEach(t=>gn.append(new Option(t,t)));
    sel.append(gp,gn);sel.value=prev.tag||'';
    const inp=document.createElement('input');inp.maxLength=300;inp.placeholder='Komentar (neobavezno)';inp.value=prev.comment||'';inp.style.cssText='flex:1;min-width:180px';
    const btn=el('button','Spremi');btn.type='button';btn.className='btn secondary';
    const st=el('span','','muted');
    btn.onclick=async()=>{
     btn.disabled=true;st.textContent='';
     const {error:err}=await sb.rpc('save_match_note',{p_match_id:String(e.id),p_target:String(pid),p_tag:sel.value||null,p_comment:inp.value||null});
     btn.disabled=false;
     st.textContent=err?'Greška: '+(err.message||err):'Spremljeno.';
    };
    row.append(nm,sel,inp,btn,st);body.append(row);
   });
  });
  box.append(d);
 });
 return box;
}
async function page(build){const out=[];for(let o=0;;o+=500){const {data,error}=await build().range(o,o+499);if(error)throw error;out.push(...data);if(data.length<500)return out;}}
async function byIds(sb,table,col,ids,sel,orders){const out=[];for(let i=0;i<ids.length;i+=50){const part=ids.slice(i,i+50);out.push(...await page(()=>orders.reduce((q,c)=>q.order(c),sb.from(table).select(sel).in(col,part))));}return out;}
async function entriesFor(sb,mid,games){
 const res=await page(()=>sb.from('match_results').select('match_id,member_id,rank,score').eq('member_id',mid).order('match_id'));
 const myRes=new Map(res.map(r=>[r.match_id,r]));
 const dm=await loadDiff(),bg=await loadBgg();
 let matches;
 try{matches=await byIds(sb,'matches','id',[...myRes.keys()],'id,game_id,played_on,mode,outcome,duration_min,progress',['id']);}
 catch(e){matches=await byIds(sb,'matches','id',[...myRes.keys()],'id,game_id,played_on,mode,outcome',['id']);}
 const others=await byIds(sb,'match_results','match_id',matches.map(m=>m.id),'match_id,member_id',['match_id','member_id']);
 const gm=new Map(games.map(g=>[g.id,g])),parts=new Map();
 others.forEach(r=>{if(!parts.has(r.match_id))parts.set(r.match_id,[]);parts.get(r.match_id).push(r.member_id);});
 return matches.map(m=>{
  const r=myRes.get(m.id),g=gm.get(m.game_id),comp=m.mode==='competitive',pl=parts.get(m.id)||[],n=comp?pl.length:0;
  const cont=!comp&&m.outcome==='continue';
  const win=comp?r.rank===1:m.outcome==='win';
  const score=comp?(n>1&&r.rank?(n-r.rank)/(n-1)*100:(win?100:0)):(win?100:0);
  const e={id:m.id,players:pl,date:m.played_on,game:g?g.name:'Nepoznata igra',cat:(g&&g.category)||'Ostalo',comp,rank:r.rank,n,win,cont,score,dur:m.duration_min||null,prog:m.progress==null?null:Number(m.progress),diff:g?dm.get(g.name):undefined,bgg:g?bg[g.name]:undefined};
  e.xp=cont?0:matchXp(e);
  return e;
 }).sort((a,b)=>b.date.localeCompare(a.date));
}
function catStats(entries,catNames){
 return catNames.map(name=>{const es=entries.filter(e=>e.cat===name&&!e.cont);return {name,n:es.length,wins:es.filter(e=>e.win).length,score:es.length?es.reduce((s,e)=>s+e.score,0)/es.length:0};});
}
function monthSeries(entries,other){
 const now=new Date(),dates=entries.concat(other||[]).map(e=>e.date).sort();
 let start=new Date(now.getFullYear(),now.getMonth()-11,1);
 if(dates.length){const f=new Date(dates[0]+'T12:00:00');if(f>start)start=new Date(f.getFullYear(),f.getMonth(),1);}
 const out=[];
 for(let d=new Date(start);d<=now;d=new Date(d.getFullYear(),d.getMonth()+1,1)){const mm=String(d.getMonth()+1).padStart(2,'0');out.push({k:d.getFullYear()+'-'+mm,label:mm+'/'+String(d.getFullYear()).slice(2),n:0,w:0,n2:0,w2:0});}
 for(const e of entries){const s=out.find(x=>x.k===e.date.slice(0,7));if(s){s.n++;if(e.win)s.w++;}}
 for(const e of (other||[])){const s=out.find(x=>x.k===e.date.slice(0,7));if(s){s.n2++;if(e.win)s.w2++;}}
 return out;
}
function bars(data,cmpName,me){
 const W=640,H=300,L=34,R=10,T=cmpName?56:34,B=36,iw=W-L-R,ih=H-T-B;
 const svg=sv('svg',{viewBox:'0 0 '+W+' '+H,width:'100%',role:'img','aria-label':'Graf partija i pobjeda po mjesecima'});
 const series=cmpName
  ?[['n',ACC,me+': partije'],['w',WIN,me+': pobjede'],['n2',OTH,cmpName+': partije'],['w2',OTHW,cmpName+': pobjede']]
  :[['n',ACC,'Partije'],['w',WIN,'Pobjede']];
 const k=series.length;
 const max=Math.max(1,...data.map(d=>Math.max(d.n,cmpName?d.n2:0))),step=max<=5?1:Math.ceil(max/5),top=Math.ceil(max/step)*step;
 for(let v=0;v<=top;v+=step){const y=T+ih-v/top*ih;svg.append(sv('line',{x1:L,x2:W-R,y1:y,y2:y,stroke:GRID}),sv('text',{x:L-6,y:y+4,'text-anchor':'end','font-size':11,fill:MUTE},v));}
 const gw=iw/data.length,bw=Math.min(22,(gw-6)/k);
 data.forEach((d,i)=>{
  const cx=L+gw*i+gw/2;
  series.forEach(([key,c,nm],j)=>{
   const v=d[key],h=v/top*ih,x=cx-k*bw/2+j*bw;
   const r=sv('rect',{x:x,y:T+ih-h,width:bw-1,height:h,fill:c,rx:2});
   r.append(sv('title',{},d.label+' · '+nm+': '+v));svg.append(r);
   if(v>0)svg.append(sv('text',{x:x+(bw-1)/2,y:T+ih-h-3,'text-anchor':'middle','font-size':k>2?8:10,fill:INK},v));
  });
  svg.append(sv('text',{x:cx,y:H-B+16,'text-anchor':'middle','font-size':11,fill:MUTE},d.label));
 });
 series.forEach(([key,c,nm],i)=>{const x=L+(i%2)*210,y=8+Math.floor(i/2)*18;svg.append(sv('rect',{x:x,y:y,width:12,height:12,fill:c,rx:2}),sv('text',{x:x+18,y:y+10,'font-size':12,fill:INK},nm));});
 return svg;
}
function radar(cats,cmp,cmpName,me){
 const W=600,H=470,cx=W/2,cy=H/2+4,R=150,n=cats.length;
 const svg=sv('svg',{viewBox:'0 0 '+W+' '+H,width:'100%',role:'img','aria-label':'Spider dijagram uspješnosti po kategorijama igara'});
 const pt=(i,f)=>{const a=-Math.PI/2+i*2*Math.PI/n;return [cx+Math.cos(a)*R*f,cy+Math.sin(a)*R*f];};
 const poly=list=>list.map((c,i)=>pt(i,c.score/100).map(v=>v.toFixed(1)).join(',')).join(' ');
 [.25,.5,.75,1].forEach(f=>svg.append(sv('polygon',{points:cats.map((_,i)=>pt(i,f).map(v=>v.toFixed(1)).join(',')).join(' '),fill:'none',stroke:GRID})));
 [25,50,75,100].forEach(v=>svg.append(sv('text',{x:cx+4,y:cy-R*v/100-2,'font-size':9,fill:MUTE},v+'%')));
 cats.forEach((c,i)=>{
  const [x,y]=pt(i,1);svg.append(sv('line',{x1:cx,y1:cy,x2:x,y2:y,stroke:GRID}));
  const [lx,ly]=pt(i,1.14),anchor=Math.abs(lx-cx)<8?'middle':(lx>cx?'start':'end');
  const words=c.name.split(' ');let lines=[c.name];
  if(c.name.length>13&&words.length>1){const mid=Math.ceil(words.length/2);lines=[words.slice(0,mid).join(' '),words.slice(mid).join(' ')];}
  lines.push(cmp?'('+c.n+' / '+cmp[i].n+')':'('+c.n+')');
  const t=sv('text',{x:lx,y:ly-(lines.length-1)*6,'text-anchor':anchor,'font-size':11,fill:(c.n||(cmp&&cmp[i].n))?INK:MUTE});
  lines.forEach((ln,k)=>t.append(sv('tspan',{x:lx,dy:k?13:0},ln)));svg.append(t);
 });
 if(cmp){
  svg.append(sv('polygon',{points:poly(cmp),fill:'rgba(251,146,60,.2)',stroke:OTH,'stroke-width':2}));
  cmp.forEach((c,i)=>{const [x,y]=pt(i,c.score/100),d=sv('circle',{cx:x,cy:y,r:4,fill:c.n?OTH:MUTE});d.append(sv('title',{},cmpName+' · '+c.name+': '+(c.n?pct(c.score)+', '+c.n+' partija':'nema partija')));svg.append(d);});
 }
 svg.append(sv('polygon',{points:poly(cats),fill:'rgba(167,139,250,.35)',stroke:ACC,'stroke-width':2}));
 cats.forEach((c,i)=>{const [x,y]=pt(i,c.score/100),d=sv('circle',{cx:x,cy:y,r:4,fill:c.n?ACC:MUTE});d.append(sv('title',{},me+' · '+c.name+': '+(c.n?pct(c.score)+', '+c.n+' partija':'nema partija')));svg.append(d);});
 svg.append(sv('rect',{x:10,y:10,width:12,height:12,fill:ACC,rx:2}),sv('text',{x:28,y:20,'font-size':12,fill:INK},me));
 if(cmp)svg.append(sv('rect',{x:10,y:30,width:12,height:12,fill:OTH,rx:2}),sv('text',{x:28,y:40,'font-size':12,fill:INK},cmpName));
 return svg;
}
let run=0;
async function load(){
 const my=++run,sb=window.dkSb,u=window.DKUser;
 root.replaceChildren();
 const clan=new URLSearchParams(location.search).get('clan');
 if(!clan&&!u){root.append(el('p','Prijavi se (gumb Prijava gore) da vidiš svoj profil.'));return;}
 root.append(el('p','Učitavanje…'));
 try{
  let selfId=null;
  if(u){
   const link=await sb.from('member_accounts').select('member_id').eq('user_id',u.id).maybeSingle();
   if(link.error){if(!clan)throw link.error;}
   else if(link.data)selfId=link.data.member_id;
  }
  if(my!==run)return;
  if(!clan&&selfId===null){root.replaceChildren(el('p','Tvoj račun još nije povezan s članom udruge, pa nema partija za prikaz. Javi administratoru pod kojim imenom igraš u evidenciji partija.'));return;}
  const viewId=clan||selfId;
  const [mem,members,games]=await Promise.all([
   sb.from('members').select('id,name').eq('id',viewId).maybeSingle(),
   page(()=>sb.from('members').select('id,name').order('name').order('id')),
   page(()=>sb.from('games').select('id,name,category').order('id'))
  ]);
  if(my!==run)return;
  if(mem.error||!mem.data){root.replaceChildren(el('p','Član nije pronađen.'));return;}
  const mid=mem.data.id,own=String(mid)===String(selfId),me=own?'Ja':mem.data.name;
  const h1=document.querySelector('main h1');if(h1)h1.textContent=own?'Moj profil':'Profil člana';
  document.title=(own?'Moj profil':mem.data.name)+' | Društveni krug';
  const entries=await entriesFor(sb,mid,games);
  if(my!==run)return;
  root.replaceChildren();
  if(!own){const back=el('button','← Natrag');back.type='button';back.className='btn secondary';back.onclick=()=>history.back();root.append(back);}
  const total=entries.length,wins=entries.filter(e=>e.win).length,real=entries.filter(e=>!e.cont).length;
  const box1=el('section',null,'stats-box');
  box1.append(el('h2',mem.data.name));
  if(!total){box1.append(el('p','Za '+(own?'tebe':'ovog člana')+' još nema upisanih partija.'));root.append(box1);root.append(expCard(entries));return;}
  const comp=entries.filter(e=>e.comp),coop=entries.filter(e=>!e.comp);
  box1.append(el('p','Odigrano partija: '+total+' · Pobjeda: '+wins+' · Postotak pobjeda: '+pct(wins/Math.max(1,real)*100)),el('p','Natjecateljske: '+comp.length+' (pobjeda '+comp.filter(e=>e.win).length+') · Kooperativne: '+coop.length+' (pobjeda '+coop.filter(e=>e.win).length+')'+(total>real?' · U tijeku (Nastavljamo): '+(total-real):''),'muted'));
  root.append(box1);
  root.append(expCard(entries));
  if(u){const rb=await receivedBox(sb,mid,own);if(my!==run)return;if(rb)root.append(rb);}
  const catNames=[...new Set(games.map(g=>g.category).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'hr'));
  const cats=catStats(entries,catNames);
  const boxC=el('section',null,'stats-box');
  boxC.append(el('h2','Usporedba s drugim članom'),el('p','Odaberi člana i oba grafa ispod prikazat će '+(own?'tebe':mem.data.name)+' i njega zajedno.','muted'));
  const sel=document.createElement('select');
  sel.setAttribute('aria-label','Usporedi s članom');
  sel.append(new Option('— bez usporedbe —',''));
  members.filter(m=>String(m.id)!==String(mid)).forEach(m=>sel.append(new Option(m.name,String(m.id))));
  const lab=el('label','Član: ');lab.style.cssText='display:block;margin:10px 0';lab.append(sel);
  const note=el('p',null,'muted');
  if(!own&&selfId!==null){const b=el('button','Usporedi sa mnom');b.type='button';b.className='btn';b.onclick=()=>{sel.value=String(selfId);sel.onchange();};boxC.append(b);}
  else if(!own)boxC.append(el('p','Prijavi se i povezi račun s članom da se možeš usporediti.','muted'));
  boxC.append(lab,note);root.append(boxC);
  const box2=el('section',null,'stats-box'),h2=el('div');
  box2.append(el('h2','Partije i pobjede po mjesecima'),el('p','Pobjeda je 1. mjesto u natjecateljskoj partiji ili zajednička pobjeda u kooperativnoj.','muted'),h2);
  root.append(box2);
  const box3=el('section',null,'stats-box'),h3=el('div');
  box3.append(el('h2','Uspješnost po kategorijama igara'),el('p','Uspješnost jedne partije: pobjeda je 100 %, zadnje mjesto 0 %, a ostala mjesta su razmjerno između. U kooperativnim partijama pobjeda je 100 %, a poraz 0 %. Partije s ishodom „Nastavljamo” ne ulaze u izračun. Kategorija prikazuje prosjek partija; broj u zagradi je broj odigranih partija.','muted'),h3);
  root.append(box3);
  const draw=(otherName,otherEntries)=>{
   h2.replaceChildren(bars(monthSeries(entries,otherEntries),otherName,me));
   const otherCats=otherEntries?catStats(otherEntries,catNames):null;
   h3.replaceChildren();
   if(cats.length>=3)h3.append(radar(cats,otherCats,otherName,me));
   h3.append(otherCats
    ?window.DK.table(['Kategorija',me+': partije',me+': uspješnost',otherName+': partije',otherName+': uspješnost'],cats.map((c,i)=>[c.name,c.n,c.n?pct(c.score):'—',otherCats[i].n,otherCats[i].n?pct(otherCats[i].score):'—']))
    :window.DK.table(['Kategorija','Partije','Pobjede','Uspješnost'],cats.map(c=>[c.name,c.n,c.wins,c.n?pct(c.score):'—'])));
  };
  const cache=new Map();
  sel.onchange=async()=>{
   const v=sel.value;note.textContent='';
   if(!v){draw(null,null);return;}
   sel.disabled=true;
   try{
    const other=members.find(m=>String(m.id)===v);
    let oe=cache.get(v);
    if(!oe){oe=await entriesFor(sb,other.id,games);cache.set(v,oe);}
    if(my!==run)return;
    if(!oe.length)note.textContent='Taj član nema upisanih partija.';
    draw(other.name,oe);
   }catch(e){note.textContent='Usporedba nije uspjela: '+(e.message||e);}
   finally{sel.disabled=false;}
  };
  draw(null,null);
  const box4=el('section',null,'stats-box');
  box4.append(el('h2','Posljednje partije'),window.DK.table(['Datum','Igra','Ishod','XP'],entries.slice(0,10).map(e=>[window.DK.date(e.date),e.game,e.comp?(e.rank?e.rank+'. mjesto od '+e.n:'—'):(e.cont?'Nastavljamo':(e.win?'Zajednička pobjeda':'Zajednički poraz')),fmtN(e.xp)])));
  root.append(box4);
  if(own&&u)root.append(notesPanel(sb,entries,members,mid));
 }catch(e){
  if(my!==run)return;
  root.replaceChildren(el('p','Profil se nije mogao učitati: '+(e.message||e)+' Ako se ovo ponavlja, administrator treba pokrenuti povezivanje-clanova.sql u Supabaseu.','stats-error'));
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
