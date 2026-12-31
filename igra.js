"use strict";
(async()=>{const $=id=>document.getElementById(id),D=window.DK;try{const id=new URLSearchParams(location.search).get('id');if(!id)throw Error('Nedostaje oznaka igre u adresi. Otvori igru kroz Igre.');const games=await D.request('games',{select:'*',id:'eq.'+id});if(!games.length)throw Error('Igra nije pronađena.');const game=games[0];document.title=game.name+' | Društveni krug';const coverUrls= {};const key=game.name.toLocaleLowerCase('hr').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').replace(/đ/g,'d');const hero=D.el('div',undefined,'game-detail-hero');const copy=D.el('div',undefined,'game-detail-copy');copy.append(D.el('h1',game.name),D.el('p',game.description));hero.append(copy);const cover=coverUrls[key];if(cover){const img=document.createElement('img');img.className='game-detail-cover';img.src=cover;img.alt='Naslovnica igre '+game.name;img.loading='eager';img.decoding='async';img.addEventListener('error',()=>img.remove(),{once:true});hero.append(img);} $('game').append(hero);if(game.rules_learning)$('game').append(D.el('p','Pravila još učimo'));if(game.expansions?.length){const ul=D.el('ul');game.expansions.forEach(x=>ul.append(D.el('li',x)));$('game').append(D.el('h2','Proširenja'),ul);}const [matches,members]=await Promise.all([D.request('matches',{select:'*',game_id:'eq.'+id,order:'played_on.desc,created_at.desc,id.desc'}),D.request('members',{select:'id,name',order:'name.asc'})]);let results=[];for(let i=0;i<matches.length;i+=50){results.push(...await D.request('match_results',{select:'*',order:'match_id.asc,member_id.asc',match_id:'in.('+matches.slice(i,i+50).map(m=>m.id).join(',')+')'}));}const names=new Map(members.map(m=>[m.id,m.name]));const byMatch=new Map(matches.map(m=>[m.id,results.filter(r=>r.match_id===m.id)]));const comp=matches.filter(m=>m.mode==='competitive'),coop=matches.filter(m=>m.mode==='cooperative'&&m.outcome!=='continue'),contN=matches.filter(m=>m.mode==='cooperative'&&m.outcome==='continue').length;
const link=(mid,name)=>{const a=D.el('a',name);a.href='profil.html?clan='+encodeURIComponent(mid);return a;};
const table=(headers,rows)=>{const div=D.el('div',undefined,'stats-scroll');const t=D.el('table');const head=D.el('thead'),tr=D.el('tr');headers.forEach(x=>tr.append(D.el('th',x)));head.append(tr);t.append(head);const b=D.el('tbody');rows.forEach(row=>{const r=D.el('tr');row.forEach(x=>{const td=D.el('td');if(x instanceof Node)td.append(x);else td.textContent=String(x);r.append(td);});b.append(r);});t.append(b);div.append(t);return div;};
const byName=(a,b)=>a.name.localeCompare(b.name,'hr');
const pctText=x=>Math.round(x)+' %';
const board=(host,list,sorters,sortOptions,makeHead,makeRow)=>{
const maxPlayed=Math.max(...list.map(x=>x.n));
const sortSel=D.el('select');
sortOptions.forEach(([v,t])=>{const o=D.el('option',t);o.value=v;sortSel.append(o);});
const minInp=D.el('input');minInp.type='number';minInp.min='1';minInp.max=String(maxPlayed);minInp.value='1';minInp.step='1';
const lab=(text,ctrl)=>{const l=D.el('label',text);l.style.minWidth='200px';l.style.flex='1';l.append(ctrl);return l;};
const controls=D.el('div');controls.style.cssText='display:flex;gap:14px;flex-wrap:wrap;margin:10px 0';
controls.append(lab('Sortiraj po',sortSel),lab('Minimalno odigranih partija',minInp));
const holder=D.el('div');
const render=()=>{
const min=Math.max(1,parseInt(minInp.value,10)||1);
const rows=list.filter(x=>x.n>=min).sort(sorters[sortSel.value]);
holder.replaceChildren();
if(!rows.length){holder.append(D.el('p','Nijedan član nema toliko odigranih partija.','muted'));return;}
holder.append(table(makeHead(),rows.map(makeRow)));};
sortSel.addEventListener('change',render);minInp.addEventListener('input',render);
host.append(controls,holder);render();};
const sortOptions=[['wins','Broj pobjeda'],['pct','Postotak pobjeda'],['played','Broj odigranih partija']];
if(comp.length){
$('competitive').hidden=false;
const stats=new Map();let max=0;
for(const m of comp)for(const r of byMatch.get(m.id)){
if(!stats.has(r.member_id))stats.set(r.member_id,{n:0,ranks:{}});
const s=stats.get(r.member_id);s.n++;s.ranks[r.rank]=(s.ranks[r.rank]||0)+1;max=Math.max(max,r.rank);}
const list=[...stats.entries()].map(([mid,s])=>{const wins=s.ranks[1]||0;return{id:mid,name:names.get(mid)||'Nepoznat član',n:s.n,wins,pct:s.n?wins/s.n*100:0,ranks:s.ranks};});
const places=(a,b)=>{for(let k=1;k<=max;k++){const d=(b.ranks[k]||0)-(a.ranks[k]||0);if(d)return d;}return 0;};
const sorters={
wins:(a,b)=>places(a,b)||byName(a,b),
pct:(a,b)=>b.pct-a.pct||places(a,b)||byName(a,b),
played:(a,b)=>b.n-a.n||places(a,b)||byName(a,b)};
const extra=Math.max(0,max-1);
board($('ranking'),list,sorters,sortOptions,
()=>['#','Član','Pobjede','Odigrano','% pobjeda',...Array.from({length:extra},(_,i)=>(i+2)+'. mjesto')],
(x,i)=>[i+1,link(x.id,x.name),x.wins,x.n,pctText(x.pct),...Array.from({length:extra},(_,k)=>x.ranks[k+2]||0)]);
}
if(coop.length){
$('cooperative').hidden=false;
const teamWins=coop.filter(m=>m.outcome==='win').length;
$('team-summary').textContent=`Partija: ${coop.length} · Zajedničkih pobjeda: ${teamWins} · Poraza: ${coop.length-teamWins} · Uspješnost: ${pctText(teamWins/coop.length*100)}`+(contN?` · Nastavljamo: ${contN}`:'');
const stats=new Map();
for(const m of coop)for(const r of byMatch.get(m.id)){
if(!stats.has(r.member_id))stats.set(r.member_id,{wins:0,losses:0});
const s=stats.get(r.member_id);if(m.outcome==='win')s.wins++;else s.losses++;}
const list=[...stats.entries()].map(([mid,s])=>{const n=s.wins+s.losses;return{id:mid,name:names.get(mid)||'Nepoznat član',n,wins:s.wins,losses:s.losses,pct:n?s.wins/n*100:0};});
const sorters={
wins:(a,b)=>b.wins-a.wins||b.pct-a.pct||a.losses-b.losses||byName(a,b),
pct:(a,b)=>b.pct-a.pct||b.wins-a.wins||a.losses-b.losses||byName(a,b),
played:(a,b)=>b.n-a.n||b.wins-a.wins||a.losses-b.losses||byName(a,b)};
board($('coop-ranking'),list,sorters,sortOptions,
()=>['#','Član','Pobjede','Porazi','Odigrano','% pobjeda'],
(x,i)=>[i+1,link(x.id,x.name),x.wins,x.losses,x.n,pctText(x.pct)]);
}
$('history-box').hidden=false;if(!matches.length)$('history').append(D.el('p','Za ovu igru još nema unesenih partija.'));for(const m of matches){const box=D.el('article',undefined,'history-entry');box.append(D.el('h3',D.date(m.played_on)+' · '+(m.mode==='competitive'?'Natjecateljska partija':(m.outcome==='win'?'Zajednička pobjeda':(m.outcome==='continue'?'Nastavljamo':'Zajednički poraz'))+(m.chapter?' · '+m.chapter:''))));const list=[...byMatch.get(m.id)].sort((a,b)=>(a.rank||0)-(b.rank||0));const who=r=>link(r.member_id,names.get(r.member_id)||'Nepoznat član');box.append(table(m.mode==='competitive'?['Član','Poredak','Bodovi']:['Član','Bodovi'],list.map(r=>m.mode==='competitive'?[who(r),r.rank+'.',r.score??'—']:[who(r),r.score??'—'])));if(m.notes)box.append(D.el('p',m.notes));$('history').append(box);}$('status').textContent='';}catch(e){$('status').textContent='Nije moguće učitati statistiku: '+e.message;$('status').className='stats-error';console.error(e);}})();
