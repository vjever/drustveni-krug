"use strict";
(()=>{
const THEMES=[
 {id:'dark',name:'Tamna',sw:['#0d1020','#7058e8','#26d0a8'],g:0},
 {id:'light',name:'Svijetla',sw:['#f3f5fb','#6a50e0','#14b894'],g:0},
 {id:'neutral',name:'Neutralna (siva)',sw:['#1d1d1f','#5f6670','#b4bac2'],g:0},
 {id:'tm',name:'Terraforming Mars',sw:['#1a0f0a','#c2501d','#f2a65a'],g:1},
 {id:'si',name:'Spirit Island',sw:['#0b1a14','#23895a','#8fd16a'],g:1},
 {id:'brass',name:'Brass: Birmingham',sw:['#1c1712','#96592a','#d9a65a'],g:1},
 {id:'tg',name:'Tainted Grail',sw:['#0f1214','#4a7a66','#a9b8c8'],g:1},
 {id:'ti',name:'Twilight Imperium',sw:['#05061a','#3a63e0','#f2c14e'],g:1}
];
const KEY='dk_theme';
const valid=id=>THEMES.some(t=>t.id===id);
const root=document.documentElement;
let cur='dark';
try{const s=localStorage.getItem(KEY);if(valid(s))cur=s;}catch(e){}
const apply=id=>{if(id==='dark')root.removeAttribute('data-theme');else root.setAttribute('data-theme',id);};
apply(cur);
const bar=document.querySelector('header .nav');
if(!bar)return;
const wrap=document.createElement('div');wrap.className='theme-wrap';
const tb=document.createElement('button');tb.type='button';tb.className='theme-btn';tb.textContent='🎨';
tb.title='Tema stranice';tb.setAttribute('aria-label','Tema stranice');tb.setAttribute('aria-haspopup','true');tb.setAttribute('aria-expanded','false');
const panel=document.createElement('div');panel.className='theme-panel';panel.hidden=true;
const opts=new Map();
const head=t=>{const h=document.createElement('div');h.className='theme-head';h.textContent=t;return h;};
panel.append(head('Osnovne teme'));
let gameHead=false;
THEMES.forEach(t=>{
 if(t.g&&!gameHead){gameHead=true;panel.append(head('Teme po igrama'));}
 const b=document.createElement('button');b.type='button';b.className='theme-opt';
 const sw=document.createElement('span');sw.className='theme-sw';
 t.sw.forEach(c=>{const i=document.createElement('i');i.style.background=c;sw.append(i);});
 const nm=document.createElement('span');nm.textContent=t.name;nm.style.flex='1';
 const ck=document.createElement('span');ck.className='theme-ck';
 b.append(sw,nm,ck);
 b.onclick=()=>choose(t.id);
 opts.set(t.id,b);panel.append(b);
});
const mark=()=>opts.forEach((b,id)=>{b.setAttribute('aria-pressed',id===cur?'true':'false');b.lastChild.textContent=id===cur?'✓':'';});
const cloudGet=async()=>{
 try{
  const s=window.dkSb;if(!s||!window.DKUser)return null;
  const {data}=await s.auth.getSession();
  const m=data&&data.session&&data.session.user&&data.session.user.user_metadata;
  return (m&&m.dk_theme)||null;
 }catch(e){return null;}
};
const cloudSet=async id=>{
 try{
  const s=window.dkSb;if(!s||!window.DKUser)return;
  const {error}=await s.auth.updateUser({data:{dk_theme:id}});
  if(error)console.warn('Tema nije spremljena u račun:',error);
 }catch(e){console.warn('Tema nije spremljena u račun:',e);}
};
const choose=async id=>{
 cur=id;apply(id);
 try{localStorage.setItem(KEY,id);}catch(e){}
 mark();
 await cloudSet(id);
};
const sync=async()=>{
 if(!window.DKUser)return;
 const c=await cloudGet();
 if(valid(c)){
  if(c!==cur){cur=c;apply(c);try{localStorage.setItem(KEY,c);}catch(e){}mark();}
 }else if(cur!=='dark'){await cloudSet(cur);}
};
const setOpen=o=>{panel.hidden=!o;tb.setAttribute('aria-expanded',String(o));};
tb.onclick=e=>{e.stopPropagation();setOpen(panel.hidden);};
document.addEventListener('click',e=>{if(!wrap.contains(e.target))setOpen(false);});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){setOpen(false);tb.focus();}});
wrap.append(tb,panel);bar.append(wrap);mark();
let tries=0;
(function wait(){
 if(window.dkSb&&window.DKUser!==undefined){sync();window.addEventListener('dk-auth',sync);}
 else if(tries++<100)setTimeout(wait,100);
})();
})();
