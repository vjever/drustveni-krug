"use strict";
(()=>{
const root=document.getElementById('doniraj');
if(!root)return;
const IBAN='HR6023400091111368695',NAME='Društveni krug',ADDR='Put malog Balana 6',CITY='21220 Trogir',DESC='Donacija Društveni krug';
const AMOUNTS=[5,10,20,50];
const el=(t,x,c)=>{const n=document.createElement(t);if(x!=null)n.textContent=x;if(c)n.className=c;return n;};
const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\u0111/g,'d').replace(/\u0110/g,'Dj');
const eur=v=>v.toLocaleString('hr-HR',{minimumFractionDigits:2,maximumFractionDigits:2})+' €';
const eurS=v=>v.toLocaleString('hr-HR',{minimumFractionDigits:Number.isInteger(v)?0:2,maximumFractionDigits:2})+' €';
const ibanFmt=IBAN.replace(/(.{4})/g,'$1 ').trim();
function hub3(cents){
 const f=['HRVHUB30','EUR',String(cents).padStart(15,'0'),'','','',fold(NAME).slice(0,25),fold(ADDR).slice(0,25),fold(CITY).slice(0,27),IBAN,'HR99','','OTHR',fold(DESC).slice(0,35)];
 return f.join('\n')+'\n';
}
const box=el('section',null,'panel');
box.append(el('h2','Odaberi iznos'));
const row=el('div');row.style.cssText='display:flex;flex-wrap:wrap;gap:10px;margin:10px 0';
const out=el('div');out.setAttribute('aria-live','polite');
const btns=[];
function select(btn){btns.forEach(b=>{const on=b===btn;b.className=on?'btn':'btn secondary';b.setAttribute('aria-pressed',on?'true':'false');});}
AMOUNTS.forEach(a=>{
 const b=el('button',a+' €','btn secondary');b.type='button';b.setAttribute('aria-pressed','false');
 b.onclick=()=>{select(b);inp.value='';show(a);};
 btns.push(b);row.append(b);
});
box.append(row);
const lab=el('label','Ili upiši drugi iznos (€): ');
const inp=document.createElement('input');inp.type='text';inp.inputMode='decimal';inp.placeholder='npr. 15,50';inp.style.cssText='width:9em';
lab.append(inp);
const go=el('button','Prikaži uplatnicu','btn');go.type='button';go.style.marginLeft='8px';
const err=el('p','','stats-error');
go.onclick=()=>{
 err.textContent='';
 const v=parseFloat(String(inp.value).trim().replace(/\s/g,'').replace(',','.'));
 if(!(v>=1)||v>100000){err.textContent='Upiši iznos između 1 i 100.000 €.';return;}
 select(null);show(Math.round(v*100)/100);
};
inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();go.click();}});
box.append(lab,go,err,out);
root.append(box);
(async()=>{
 try{
  const base=String(window.SUPABASE_URL||'').trim().replace(/\/+$/,''),key=String(window.SUPABASE_PUBLISHABLE_KEY||'').trim();
  if(!base||!key||base.includes('PASTE_')||key.includes('PASTE_'))return;
  const get=async path=>{try{const r=await fetch(base+'/rest/v1/'+path,{headers:{apikey:key,Accept:'application/json'},cache:'no-store',signal:AbortSignal.timeout(15000)});return r.ok?await r.json():null;}catch(e){return null;}};
  const getD=sel=>get('donors?select='+sel+'&order=donated_on.desc,created_at.desc&limit=1000');
  let d=null;
  for(const sel of ['name,kind,amount,item,member_id,full_name,donated_on','name,kind,amount,item,member_id,donated_on','name,kind,amount,item,donated_on']){d=await getD(sel);if(d)break;}
  if(!d){
   const o=await getD('name,note,donated_on');
   d=Array.isArray(o)?o.map(x=>{const m=String(x.note||'').match(/(\d+(?:[.,]\d+)?)\s*(?:€|eur)/i);return m?{name:x.name,kind:'money',amount:parseFloat(m[1].replace(',','.')),donated_on:x.donated_on}:{name:x.name,kind:'item',item:x.note,donated_on:x.donated_on};}):[];
  }
  if(!Array.isArray(d))d=[];
  const goals=await get('donation_goals?select=id,title,target_amount,starts_on&active=eq.true&order=created_at.asc');
  if(Array.isArray(goals)&&goals.length){
   const gs=el('section',null,'panel');
   gs.append(el('h2','Cilj prikupljanja'));
   goals.forEach(g=>{
    const target=Number(g.target_amount)||0;
    const raised=Math.round(d.filter(x=>x.kind==='money'&&String(x.donated_on)>=String(g.starts_on)).reduce((s,x)=>s+(Number(x.amount)||0),0)*100)/100;
    const pct=target>0?Math.min(100,Math.round(raised/target*100)):0;
    const wrap=el('div');wrap.style.margin='12px 0';
    const top=el('div');top.style.cssText='display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap';
    top.append(el('strong',g.title),el('span',eurS(raised)+' od '+eurS(target),'muted'));
    const bar=el('div');bar.style.cssText='height:10px;border-radius:6px;background:rgba(255,255,255,.12);margin-top:8px;overflow:hidden';
    bar.setAttribute('role','progressbar');bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax','100');bar.setAttribute('aria-valuenow',String(pct));bar.setAttribute('aria-label','Napredak cilja: '+g.title);
    const fill=el('i');fill.style.cssText='display:block;height:100%;background:#a78bfa;width:'+pct+'%';
    bar.append(fill);
    const note=el('p',raised>=target?'Cilj postignut! Hvala svima koji su pridonijeli. 🎉':'Još '+eurS(Math.round((target-raised)*100)/100)+' do cilja ('+pct+' %).','muted');
    wrap.append(top,bar,note);gs.append(wrap);
   });
   root.append(gs);
  }
  if(!d.length)return;
  const map=new Map();
  d.forEach(x=>{
   const nm=String(x.name||'').trim();if(!nm)return;
   const k=x.member_id!=null?'m'+String(x.member_id):'n'+nm.toLowerCase();
   let g=map.get(k);
   if(!g){g={name:nm,full:'',sum:0,items:[],last:''};map.set(k,g);}
   const fn=String(x.full_name||'').trim();
   if(fn&&!g.full)g.full=fn;
   if(x.kind==='money')g.sum=Math.round((g.sum+(Number(x.amount)||0))*100)/100;
   else if(x.item&&!g.items.includes(x.item))g.items.push(x.item);
   if(String(x.donated_on)>g.last)g.last=String(x.donated_on);
  });
  const list=[...map.values()].sort((a,b)=>b.sum-a.sum||b.last.localeCompare(a.last));
  const sec=el('section',null,'panel');
  sec.append(el('h2','Hvala našim donatorima'),el('p','Zahvaljujemo svima koji podržavaju rad udruge.','muted'));
  const ul=el('ul');ul.style.cssText='list-style:none;margin:12px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px';
  list.forEach(g=>{
   const li=el('li');li.style.cssText='padding:10px 14px;border-radius:12px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);overflow-wrap:anywhere';
   li.append(el('strong',g.full||g.name));
   if(g.sum>0){const n=el('div',eurS(g.sum),'muted');n.style.fontSize='.9rem';li.append(n);}
   if(g.items.length){const n=el('div','Donirao: '+g.items.join(', '),'muted');n.style.fontSize='.85rem';li.append(n);}
   ul.append(li);
  });
  sec.append(ul);root.append(sec);
 }catch(e){console.warn('Donori:',e);}
})();
function show(amount){
 out.replaceChildren();
 const cents=Math.round(amount*100);
 const h=el('h3','Uplata: '+eur(cents/100));
 out.append(h);
 if(window.bwipjs){
  const c=document.createElement('canvas');
  try{
   window.bwipjs.toCanvas(c,{bcid:'pdf417',text:hub3(cents),columns:9,eclevel:4,rowmult:3,scale:2,padding:10,backgroundcolor:'FFFFFF',includetext:false});
   c.style.cssText='max-width:100%;height:auto;background:#fff;border-radius:8px;display:block;margin:8px 0';
   c.setAttribute('role','img');c.setAttribute('aria-label','HUB3 2D barkod za uplatu '+eur(cents/100));
   out.append(c,el('p','U aplikaciji svoje banke odaberi skeniranje 2D barkoda (HUB3) i skeniraj kod.','muted'));
  }catch(e){out.append(el('p','Barkod se nije mogao izraditi. Uplati ručno prema podacima ispod.','stats-error'));}
 }else{
  out.append(el('p','Barkod se nije učitao. Uplati ručno prema podacima ispod.','stats-error'));
 }
 const dl=el('dl');dl.style.cssText='display:grid;grid-template-columns:max-content 1fr;gap:6px 14px;margin:12px 0';
 [['Primatelj',NAME+', '+ADDR+', '+CITY],['IBAN',ibanFmt],['Iznos',eur(cents/100)],['Model','HR99'],['Opis plaćanja',DESC]].forEach(([k,v])=>{const dt=el('dt',k);dt.style.fontWeight='700';const dd=el('dd',v);dd.style.cssText='margin:0;overflow-wrap:anywhere';dl.append(dt,dd);});
 out.append(dl);
 const cp=el('button','Kopiraj IBAN','btn secondary');cp.type='button';
 cp.onclick=async()=>{try{await navigator.clipboard.writeText(IBAN);cp.textContent='Kopirano';}catch(e){cp.textContent='Kopiranje nije uspjelo';}setTimeout(()=>{cp.textContent='Kopiraj IBAN';},2000);};
 out.append(cp);
 out.append(el('p','Donacija je dobrovoljna i za nju ne dobivaš protuuslugu. Hvala na podršci!','muted'));
}
})();
