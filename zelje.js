"use strict";
(()=>{
const main=document.querySelector('main'),games=document.getElementById('games'),toolbar=document.querySelector('.toolbar');
if(!main||!games||!toolbar)return;
const mk=(t,x,c)=>{const n=document.createElement(t);if(x!=null)n.textContent=x;if(c)n.className=c;return n;};
const st=document.createElement('style');st.textContent='details.zl>summary{list-style:none;display:inline-block;cursor:pointer;margin:0}details.zl>summary::-webkit-details-marker{display:none}';document.head.append(st);
const hideEls=[toolbar,document.querySelector('.results'),games,document.getElementById('error')].filter(Boolean);
const bar=mk('div',null,'tabs');
const bZ=mk('button','Zbirka','btn active'),bW=mk('button','Lista želja','btn secondary'),bA=mk('button','Alati za večer','btn secondary');
bZ.type='button';bW.type='button';bA.type='button';bar.append(bZ,bW,bA);bar.hidden=true;const toolsHost=document.getElementById('alati');if(toolsHost)toolsHost.before(bar);else toolbar.before(bar);
const sec=mk('section');sec.id='zelje';sec.hidden=true;main.append(sec);
const gl=n=>n+' '+(n%10===1&&n%100!==11?'glas':(n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?'glasa':'glasova'));
const ERR={NOT_LOGGED_IN:'Prijavi se za sudjelovanje.',BAD_TITLE:'Naziv mora imati 2 do 120 znakova.',BAD_URL:'Poveznica mora počinjati s http:// ili https://.',BAD_NOTE:'Napomena može imati najviše 300 znakova.',LIMIT:'Možeš imati najviše 3 aktivna prijedloga.',DUPLICATE:'Ta igra je već na listi. Glasaj za nju.',ALREADY_OWNED:'Tu igru već imamo u zbirci.',WISH_CLOSED:'Ova želja je već zatvorena.'};
const err=m=>{for(const k in ERR)if(String(m).includes(k))return ERR[k];return 'Nije uspjelo. Pokušaj ponovno.';};
let mode='collection',flash='',formOpen=false;
const tools=document.getElementById('alati');
if(tools)tools.style.display='none';
function show(next){
 mode=next;
 const collection=mode==='collection',wish=mode==='wish',evening=mode==='tools';
 [[bZ,collection],[bW,wish],[bA,evening]].forEach(([b,active])=>{b.classList.toggle('active',active);b.classList.toggle('secondary',!active);});
 hideEls.forEach(e=>{e.style.display=collection?'':'none';});
 sec.hidden=!wish;
 if(tools)tools.style.display=evening?'':'none';
 if(wish)load(true);
}
bZ.onclick=()=>show('collection');bW.onclick=()=>show('wish');bA.onclick=()=>show('tools');
async function load(first){
 const sb=window.dkSb;
 if(first)sec.replaceChildren(mk('h2','Lista želja'),mk('p','Učitavam…','muted'));
 const r=await sb.rpc('wish_list');
 if(r.error){sec.replaceChildren(mk('h2','Lista želja'),mk('p','Lista želja trenutno nije dostupna.','muted'));console.warn('Lista želja:',r.error);return;}
 render(r.data||[]);
}
function render(rows){
 const sb=window.dkSb;
 const open=rows.filter(w=>w.status==='open').sort((a,b)=>b.votes-a.votes||String(a.created_at).localeCompare(String(b.created_at)));
 const done=rows.filter(w=>w.status!=='open').sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at)));
 sec.replaceChildren(mk('h2','Lista želja'),mk('p','Predloži igru koju bi želio/željela vidjeti u zbirci i glasaj za tuđe prijedloge. Rezultati pomažu pri odluci što kupiti ili donirati. Lista je vidljiva samo prijavljenim članovima.','intro'));
 if(flash){const f=mk('div',flash,'status error');sec.append(f);flash='';}
 const det=mk('details');det.className='zl';det.style.margin='14px 0';det.open=formOpen;
 det.addEventListener('toggle',()=>{formOpen=det.open;});
 det.append(mk('summary','+ Predloži igru','btn'));
 const form=document.createElement('form');form.style.marginTop='12px';
 const inp=(type,o)=>Object.assign(document.createElement('input'),Object.assign({type},o||{}));
 const ti=inp('text',{required:true,minLength:2,maxLength:120,placeholder:'Naziv igre'});
 const ur=inp('url',{maxLength:300,placeholder:'https://boardgamegeek.com/…'});
 const nt=document.createElement('textarea');nt.maxLength=300;nt.rows=2;
 const lab=(t,i)=>{const l=mk('label',t);l.append(i);return l;};
 const go=mk('button','Dodaj prijedlog','btn');go.type='submit';
 form.append(lab('Naziv igre',ti),lab('Poveznica (neobavezno)',ur),lab('Napomena (neobavezno)',nt),go);
 form.onsubmit=async e=>{
  e.preventDefault();go.disabled=true;
  const r=await sb.rpc('wish_add',{p_title:ti.value,p_url:ur.value,p_note:nt.value});
  if(r.error){flash=err(r.error.message);formOpen=true;}else formOpen=false;
  await load(false);
 };
 det.append(form);sec.append(det);
 if(!open.length)sec.append(mk('p','Još nema prijedloga. Budi prvi!','muted'));
 open.forEach(w=>{
  const c=mk('div',null,'card');c.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap';
  const left=mk('div');left.style.minWidth='0';
  let t;
  if(w.bgg_url&&/^https?:\/\//i.test(w.bgg_url)){t=mk('a',w.title);t.href=w.bgg_url;t.target='_blank';t.rel='noopener noreferrer';}
  else t=mk('strong',w.title);
  t.style.cssText='font-size:1.05rem;overflow-wrap:anywhere';
  left.append(t);
  if(w.note){const n=mk('div',w.note,'muted');n.style.cssText='font-size:.9rem;overflow-wrap:anywhere';left.append(n);}
  const right=mk('div');right.style.cssText='display:flex;align-items:center;gap:8px;flex-wrap:wrap';
  right.append(mk('span',gl(Number(w.votes)||0),'muted'));
  const b=mk('button',w.voted?'✓ Tvoj glas':'Glasaj','btn'+(w.voted?'':' secondary'));b.type='button';b.style.margin='0';
  b.onclick=async()=>{b.disabled=true;const r=await sb.rpc('wish_vote',{p_wish_id:w.id,p_on:!w.voted});if(r.error)flash=err(r.error.message);await load(false);};
  right.append(b);
  if(w.mine){const d=mk('button','Ukloni','btn danger');d.type='button';d.style.margin='0';
   d.onclick=async()=>{if(!confirm('Ukloniti prijedlog „'+w.title+'”?'))return;d.disabled=true;const r=await sb.rpc('wish_delete',{p_wish_id:w.id});if(r.error)flash=err(r.error.message);await load(false);};
   right.append(d);}
  c.append(left,right);sec.append(c);
 });
 if(done.length){
  const dd=mk('details');dd.style.marginTop='18px';
  dd.append(mk('summary','Nabavljeno i donirano ('+done.length+')'));
  done.forEach(w=>{const p=mk('p',(w.status==='bought'?'🛒 Nabavljeno: ':'🎁 Donirano: ')+w.title+' · '+gl(Number(w.votes)||0),'muted');dd.append(p);});
  sec.append(dd);
 }
}
function apply(){
 const u=window.DKUser;
 if(u){bar.hidden=false;bW.hidden=false;if(!apply.done){apply.done=true;if(location.hash==='#zelje')show('wish');}}
 else{bar.hidden=false;bW.hidden=true;if(mode==='wish')show('collection');sec.replaceChildren();}
}
let tries=0;
(function wait(){
 if(window.dkSb&&window.DKUser!==undefined){apply();window.addEventListener('dk-auth',()=>{apply();if(window.DKUser&&mode==='wish')load(false);});}
 else if(tries++<100)setTimeout(wait,100);
})();
})();
