"use strict";
(async()=>{const $=id=>document.getElementById(id),D=window.DK;try{const id=new URLSearchParams(location.search).get('id');if(!id)throw Error('Nedostaje oznaka igre u adresi. Otvori igru kroz Igre.');const games=await D.request('games',{select:'*',id:'eq.'+id});if(!games.length)throw Error('Igra nije pronađena.');const game=games[0];document.title=game.name+' | Društveni krug';$('game').append(D.el('h1',game.name),D.el('p',game.description));if(game.rules_learning)$('game').append(D.el('p','Pravila još učimo'));if(game.expansions?.length){const ul=D.el('ul');game.expansions.forEach(x=>ul.append(D.el('li',x)));$('game').append(D.el('h2','Proširenja'),ul);}const [matches,members]=await Promise.all([D.request('matches',{select:'*',game_id:'eq.'+id,order:'played_on.desc,created_at.desc,id.desc'}),D.request('members',{select:'id,name',order:'name.asc'})]);let results=[];for(let i=0;i<matches.length;i+=50){results.push(...await D.request('match_results',{select:'*',order:'match_id.asc,member_id.asc',match_id:'in.('+matches.slice(i,i+50).map(m=>m.id).join(',')+')'}));}const names=new Map(members.map(m=>[m.id,m.name]));const byMatch=new Map(matches.map(m=>[m.id,results.filter(r=>r.match_id===m.id)]));const comp=matches.filter(m=>m.mode==='competitive'),coop=matches.filter(m=>m.mode==='cooperative');
if(comp.length){
$('competitive').hidden=false;
const stats=new Map();let max=0;
for(const m of comp)for(const r of byMatch.get(m.id)){
if(!stats.has(r.member_id))stats.set(r.member_id,{n:0,ranks:{}});
const s=stats.get(r.member_id);s.n++;s.ranks[r.rank]=(s.ranks[r.rank]||0)+1;max=Math.max(max,r.rank);}
const list=[...stats.entries()].map(([mid,s])=>{const wins=s.ranks[1]||0;return{name:names.get(mid)||'Nepoznat član',n:s.n,wins,pct:s.n?wins/s.n*100:0,ranks:s.ranks};});
const maxPlayed=Math.max(...list.map(x=>x.n));
const places=(a,b)=>{for(let k=1;k<=max;k++){const d=(b.ranks[k]||0)-(a.ranks[k]||0);if(d)return d;}return 0;};
const byName=(a,b)=>a.name.localeCompare(b.name,'hr');
const sorters={
wins:(a,b)=>places(a,b)||byName(a,b),
pct:(a,b)=>b.pct-a.pct||places(a,b)||byName(a,b),
played:(a,b)=>b.n-a.n||places(a,b)||byName(a,b)};
const sortSel=D.el('select');
[['wins','Broj pobjeda'],['pct','Postotak pobjeda'],['played','Broj odigranih partija']].forEach(([v,t])=>{const o=D.el('option',t);o.value=v;sortSel.append(o);});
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
const head=['#','Član','Pobjede','Odigrano','% pobjeda',...Array.from({length:Math.max(0,max-1)},(_,i)=>(i+2)+'. mjesto')];
holder.append(D.table(head,rows.map((x,i)=>[i+1,x.name,x.wins,x.n,Math.round(x.pct)+' %',...Array.from({length:Math.max(0,max-1)},(_,k)=>x.ranks[k+2]||0)])));};
sortSel.addEventListener('change',render);minInp.addEventListener('input',render);
$('ranking').append(controls,holder);render();
}
if(coop.length){$('cooperative').hidden=false;const wins=coop.filter(m=>m.outcome==='win').length;$('team-summary').textContent=`Partija: ${coop.length} · Zajedničkih pobjeda: ${wins} · Poraza: ${coop.length-wins}`;const stats=new Map();for(const m of coop)for(const r of byMatch.get(m.id)){if(!stats.has(r.member_id))stats.set(r.member_id,{win:0,loss:0});stats.get(r.member_id)[m.outcome]++;}const rows=[...stats.entries()].sort((a,b)=>(names.get(a[0])||'').localeCompare(names.get(b[0])||'','hr')).map(([id,s])=>[names.get(id),s.win,s.loss,s.win+s.loss]);$('coop-ranking').append(D.table(['Član','Pobjede','Porazi','Odigrano'],rows));}$('history-box').hidden=false;if(!matches.length)$('history').append(D.el('p','Za ovu igru još nema unesenih partija.'));for(const m of matches){const box=D.el('article',undefined,'history-entry');box.append(D.el('h3',D.date(m.played_on)+' · '+(m.mode==='competitive'?'Natjecateljska partija':m.outcome==='win'?'Zajednička pobjeda':'Zajednički poraz')));const list=[...byMatch.get(m.id)].sort((a,b)=>(a.rank||0)-(b.rank||0));box.append(D.table(m.mode==='competitive'?['Član','Poredak','Bodovi']:['Član','Bodovi'],list.map(r=>m.mode==='competitive'?[names.get(r.member_id),r.rank+'.',r.score??'—']:[names.get(r.member_id),r.score??'—'])));if(m.notes)box.append(D.el('p',m.notes));$('history').append(box);}$('status').textContent='';}catch(e){$('status').textContent='Nije moguće učitati statistiku: '+e.message;$('status').className='stats-error';console.error(e);}})();
