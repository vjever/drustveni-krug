"use strict";
(()=>{
const $=id=>document.getElementById(id),gl=$('game-list'),el=$('event-list');
if(!gl||!el)return;
function field(ph){const i=document.createElement('input');i.type='search';i.placeholder=ph;i.setAttribute('aria-label',ph);i.style.marginBottom='10px';return i;}
const gs=field('Traži igre…'),es=field('Traži događaje…');
const past=document.createElement('input');past.type='checkbox';
const pl=document.createElement('label');pl.className='check';pl.append(past,document.createTextNode(' Prikaži prošle događaje'));
gl.before(gs);el.before(es,pl);
function filt(list,input,showPast){
const q=input.value.trim().toLowerCase(),now=new Date();
[...list.children].forEach(it=>{
if(!it.classList.contains('item'))return;
let ok=!q||it.textContent.toLowerCase().includes(q);
if(ok&&showPast&&!showPast.checked){const m=/(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})/.exec(it.textContent);if(m&&new Date(m[1]+'T'+m[2]+':00')<now)ok=false;}
it.style.display=ok?'':'none';});}
function dup(){
[...el.children].forEach(it=>{
if(it.dataset.dup||!it.classList.contains('item'))return;
const acts=it.lastElementChild,edit=acts&&[...acts.querySelectorAll('button')].find(b=>b.textContent==='Uredi');
if(!edit)return;
it.dataset.dup='1';
const d=document.createElement('button');d.type='button';d.className='btn secondary';d.textContent='Dupliciraj';
d.onclick=()=>{edit.click();$('event-id').value='';$('event-date').value='';$('event-form-title').textContent='Dodaj događaj (kopija)';};
acts.insertBefore(d,edit);});}
const applyG=()=>filt(gl,gs),applyE=()=>{dup();filt(el,es,past);};
gs.addEventListener('input',applyG);es.addEventListener('input',applyE);past.addEventListener('change',applyE);
new MutationObserver(applyG).observe(gl,{childList:true});
new MutationObserver(applyE).observe(el,{childList:true});
applyG();applyE();
})();
