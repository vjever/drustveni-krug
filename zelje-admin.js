"use strict";
(()=>{
const $=id=>document.getElementById(id);
const panel=$('app-panel'),tabs=document.querySelector('.tabs');
if(!panel||!tabs)return;
const mk=(t,x,c)=>{const n=document.createElement(t);if(x!=null)n.textContent=x;if(c)n.className=c;return n;};
const s=mk('section',null,'panel hidden');s.id='wishes-section';panel.append(s);
document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>s.classList.add('hidden')));
const btn=mk('button','Želje','btn secondary');btn.dataset.tab='wishes';btn.type='button';btn.onclick=()=>open();tabs.append(btn);
function open(){
 document.querySelectorAll('[data-tab]').forEach(x=>{const on=x===btn;x.classList.toggle('active',on);x.classList.toggle('secondary',!on);});
 ['overview','games','events','requests','attendance'].forEach(id=>{const e=$(id+'-section');if(e)e.classList.add('hidden');});
 s.classList.remove('hidden');
 load();
}
const gl=n=>n+' '+(n%10===1&&n%100!==11?'glas':(n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?'glasa':'glasova'));
const LBL=[['open','Otvoreno'],['bought','Nabavljeno'],['donated','Donirano']];
async function load(){
 s.replaceChildren(mk('h2','Lista želja'),mk('p','Učitavam…','muted'));
 const r=await db.rpc('wish_list');
 if(r.error){s.replaceChildren(mk('h2','Lista želja'),mk('p','Lista želja nije dostupna ('+r.error.message+'). Pokreni lista-zelja.sql u Supabase SQL Editoru.','muted'));return;}
 const rows=(r.data||[]).slice().sort((a,b)=>(a.status==='open'?0:1)-(b.status==='open'?0:1)||b.votes-a.votes||String(a.created_at).localeCompare(String(b.created_at)));
 s.replaceChildren(mk('h2','Lista želja'),mk('p','Glasovi članova za nove igre. Označi igru kao nabavljenu ili doniranu da nestane s aktivne liste.','muted'));
 if(!rows.length){s.append(mk('p','Još nema prijedloga.','muted'));return;}
 rows.forEach(w=>{
  const row=mk('div',null,'item');
  const info=mk('div');
  let t;
  if(w.bgg_url&&/^https?:\/\//i.test(w.bgg_url)){t=mk('a',w.title);t.href=w.bgg_url;t.target='_blank';t.rel='noopener noreferrer';}
  else t=mk('strong',w.title);
  info.append(t,mk('span',' · '+gl(Number(w.votes)||0)+(w.note?' · '+w.note:''),'muted'));
  const act=mk('div');
  const sel=document.createElement('select');sel.style.cssText='width:auto;margin:0 8px 0 0';
  LBL.forEach(([v,l])=>sel.append(Object.assign(mk('option',l),{value:v})));
  sel.value=w.status;
  sel.onchange=async()=>{const x=await db.rpc('wish_set_status',{p_wish_id:w.id,p_status:sel.value});if(x.error)message(x.error.message,'error');load();};
  const del=mk('button','Ukloni','btn danger');del.type='button';
  del.onclick=async()=>{if(!confirm('Ukloniti „'+w.title+'”?'))return;const x=await db.rpc('wish_delete',{p_wish_id:w.id});if(x.error)message(x.error.message,'error');load();};
  act.append(sel,del);row.append(info,act);s.append(row);
 });
}
})();
