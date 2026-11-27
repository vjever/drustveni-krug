"use strict";
(function(){
const host=document.getElementById('alati');
if(!host)return;
const st=document.createElement('style');
st.textContent=`
#alati{margin:36px 0}
#alati .tools{display:grid;gap:20px;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));align-items:start;margin-top:20px}
#alati .tool h2,#alati .tool h3{margin-top:0}
#alati .row{display:flex;gap:12px;flex-wrap:wrap;align-items:end;margin:14px 0}
#alati label{display:grid;gap:4px;font-size:.9rem}
#alati select,#alati input[type=text]{font:inherit;padding:9px 10px;border-radius:8px;border:1px solid rgba(255,255,255,.25);background:rgba(0,0,0,.25);color:inherit;min-width:0}
#alati .check{display:flex;gap:8px;align-items:center}
#alati .pick{margin-top:16px;padding:16px;border-radius:12px;background:rgba(0,0,0,.25);border:1px solid rgba(255,255,255,.12)}
#alati .pick h3{margin:0 0 6px}#alati .pick p{margin:6px 0}
#alati .chips{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}
#alati .chip{display:inline-flex;gap:6px;align-items:center;padding:6px 6px 6px 12px;border-radius:999px;background:rgba(255,255,255,.1)}
#alati .chip button{border:0;background:rgba(255,255,255,.15);color:inherit;width:22px;height:22px;border-radius:50%;cursor:pointer;line-height:1}
#alati .step h3{font-size:1rem;opacity:.85}
#alati .big{font-size:2rem;font-weight:800;min-height:2.6rem;margin:6px 0;overflow-wrap:anywhere}
#alati .big.spin{opacity:.7}
#alati .order{margin:8px 0 0;padding-left:22px}
#alati .muted{opacity:.7;font-size:.9rem}
#alati [hidden]{display:none!important}`;
document.head.append(st);
host.innerHTML=`<h2>Alati za večer</h2><p class="intro">Ne možete se dogovoriti što igrati ili tko počinje? Prepusti to slučaju.</p>
<div class="tools">
<section class="card tool">
<h3>Što igrati večeras?</h3>
<div class="row">
<label>Broj igrača<select id="pk-players"><option value="">Bilo koji</option></select></label>
<label>Težina<select id="pk-diff"><option value="">Bilo koja</option><option>Lagano</option><option>Srednje</option><option>Zahtjevno</option></select></label>
</div>
<label class="check"><input type="checkbox" id="pk-learn"> Preskoči igre čija pravila još učimo</label>
<div class="row"><button class="btn" id="pk-go" type="button">Predloži igru</button></div>
<div id="pk-out" class="pick" hidden aria-live="polite"></div>
<p id="pk-err" class="muted" hidden></p>
</section>
<section class="card tool">
<h3>Tko počinje?</h3>
<form id="pl-form" class="row"><label style="flex:1">Ime igrača<input type="text" id="pl-name" maxlength="30" autocomplete="off" placeholder="npr. Ana"></label><button class="btn secondary" type="submit">Dodaj</button></form>
<div id="pl-chips" class="chips" aria-label="Igrači"></div>
<p class="muted" id="pl-hint">Dodaj barem dva igrača.</p>
<label class="check"><input type="checkbox" id="pl-diff"> Prvi igrač ne smije biti isti kao onaj koji prvi bira</label>
<div class="row"><button class="btn" id="pl-go" type="button">Nasumično odaberi</button><button class="btn secondary" id="pl-clear" type="button">Očisti</button></div>
<div id="pl-out" hidden aria-live="polite">
<div class="step pick"><h3>1. Prvi bira rasu / fakciju / lika</h3><div class="big" id="pl-chooser"></div><p class="muted">Ostali biraju redom po ovom redoslijedu:</p><ol class="order" id="pl-choose-order"></ol></div>
<div class="step pick"><h3>2. Prvi igra</h3><div class="big" id="pl-first"></div><p class="muted">Redoslijed igranja:</p><ol class="order" id="pl-play-order"></ol></div>
</div>
</section>
</div>`;
const $=id=>host.querySelector('#'+id);
const rnd=n=>{const a=new Uint32Array(1),lim=Math.floor(4294967296/n)*n;let x;do{crypto.getRandomValues(a);x=a[0]}while(x>=lim);return x%n};
const shuffle=arr=>{const a=[...arr];for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
function mk(t,x,c){const n=document.createElement(t);if(x!==undefined)n.textContent=x;if(c)n.className=c;return n}
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

let games=[],lastId=null,names=[];
try{names=JSON.parse(localStorage.getItem('dk_players')||'[]').filter(x=>typeof x==='string').slice(0,12)}catch{}
const save=()=>{try{localStorage.setItem('dk_players',JSON.stringify(names))}catch{}};
function syncPlayers(){
 const sel=$('pk-players');
 if(names.length&&[...sel.options].some(o=>o.value==names.length)&&!sel.value)sel.value=String(names.length);
}
function pickGame(){
 const p=$('pk-players').value,d=$('pk-diff').value,skip=$('pk-learn').checked;
 let pool=games.filter(g=>(!p||g.players.includes(+p))&&(!d||g.difficulty===d)&&(!skip||!g.rules_learning));
 const out=$('pk-out');
 if(!pool.length){out.hidden=true;$('pk-err').hidden=false;$('pk-err').textContent='Nijedna igra ne odgovara tim uvjetima. Probaj promijeniti broj igrača ili težinu.';return}
 $('pk-err').hidden=true;
 if(pool.length>1&&lastId!==null)pool=pool.filter(g=>g.id!==lastId);
 const g=pool[rnd(pool.length)];lastId=g.id;
 out.replaceChildren();
 out.append(mk('h3',g.name));
 const tags=mk('div','','tags');tags.append(mk('span',g.category,'tag'),mk('span',g.difficulty,'tag'));out.append(tags);
 out.append(mk('p',g.description),mk('p','Broj igrača: '+g.players.join(', '),'muted'));
 if(g.rules_learning)out.append(mk('p','Pravila za ovu igru još učimo.','muted'));
 const a=mk('a','Detalji i pravila →');a.href='igra.html?id='+encodeURIComponent(g.id);out.append(a);
 out.hidden=false;$('pk-go').textContent='Drugi prijedlog';
}
(async()=>{
 try{
  const base=window.SUPABASE_URL.replace(/\/+$/,'');
  const r=await fetch(base+'/rest/v1/games?select=*&order=name.asc',{headers:{apikey:window.SUPABASE_PUBLISHABLE_KEY},cache:'no-store',signal:AbortSignal.timeout(20000)});
  const data=await r.json();if(!r.ok)throw Error(data.message||'HTTP '+r.status);
  games=data;
  [...new Set(games.flatMap(g=>g.players))].sort((a,b)=>a-b).forEach(n=>{const o=mk('option',String(n));o.value=n;$('pk-players').append(o)});
  syncPlayers();
 }catch(e){$('pk-err').hidden=false;$('pk-err').textContent='Igre se nisu mogle učitati: '+e.message;$('pk-go').disabled=true}
})();
$('pk-go').onclick=pickGame;
['pk-players','pk-diff','pk-learn'].forEach(id=>$(id).addEventListener('change',()=>{lastId=null;$('pk-go').textContent='Predloži igru'}));

function renderChips(){
 const box=$('pl-chips');box.replaceChildren();
 names.forEach((n,i)=>{const c=mk('span','','chip');c.append(mk('span',n));const b=mk('button','×');b.type='button';b.setAttribute('aria-label','Ukloni '+n);b.onclick=()=>{names.splice(i,1);save();renderChips();$('pl-out').hidden=true};c.append(b);box.append(c)});
 $('pl-hint').textContent=names.length<2?'Dodaj barem dva igrača.':names.length+' igrača';
 $('pl-go').disabled=names.length<2;
 syncPlayers();
}
$('pl-form').addEventListener('submit',e=>{
 e.preventDefault();
 const v=$('pl-name').value.trim();
 if(!v)return;
 if(names.length>=12){$('pl-hint').textContent='Najviše 12 igrača.';return}
 if(names.some(n=>n.toLocaleLowerCase('hr')===v.toLocaleLowerCase('hr'))){$('pl-hint').textContent='To ime je već dodano.';return}
 names.push(v);save();$('pl-name').value='';renderChips();$('pl-out').hidden=true;$('pl-name').focus();
});
$('pl-clear').onclick=()=>{names=[];save();renderChips();$('pl-out').hidden=true};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function spin(el,list,final){
 el.classList.add('spin');
 const steps=reduce?1:16;
 for(let i=0;i<steps;i++){el.textContent=list[rnd(list.length)];await sleep(60+i*12)}
 el.textContent=final;el.classList.remove('spin');
}
function fill(ol,arr){ol.replaceChildren(...arr.map(n=>mk('li',n)))}
$('pl-go').onclick=async()=>{
 if(names.length<2)return;
 const btn=$('pl-go');btn.disabled=true;
 const chooseOrder=shuffle(names);
 let playOrder=shuffle(names);
 if($('pl-diff').checked&&playOrder[0]===chooseOrder[0]){const k=1+rnd(playOrder.length-1);[playOrder[0],playOrder[k]]=[playOrder[k],playOrder[0]]}
 $('pl-out').hidden=false;
 $('pl-choose-order').replaceChildren();$('pl-play-order').replaceChildren();
 $('pl-first').textContent='…';
 await spin($('pl-chooser'),names,chooseOrder[0]);
 fill($('pl-choose-order'),chooseOrder);
 await sleep(300);
 await spin($('pl-first'),names,playOrder[0]);
 fill($('pl-play-order'),playOrder);
 btn.disabled=false;btn.textContent='Ponovno nasumično';
};
renderChips();
})();
