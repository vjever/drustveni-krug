"use strict";
(()=>{
const box=document.getElementById('poruke');
if(!box)return;
const NS='http://www.w3.org/2000/svg';
const el=(t,x,c)=>{const n=document.createElement(t);if(x!=null)n.textContent=x;if(c)n.className=c;return n;};
const sv=(t,a)=>{const n=document.createElementNS(NS,t);for(const k in a)n.setAttribute(k,a[k]);return n;};
const ERR={RATE_LIMIT:'Previše poruka u kratkom roku. Pokušaj kasnije.',TOO_LONG:'Poruka je predugačka (najviše 500 znakova).',EMPTY:'Upiši poruku.',NO_MEMBER:'Tvoj račun nije povezan s članom udruge.',NO_RECIPIENT:'Primatelj nije pronađen.',SELF:'Ne možeš poslati poruku samom sebi.'};
const human=m=>{for(const k in ERR)if(String(m).includes(k))return ERR[k];return 'Slanje nije uspjelo. Pokušaj ponovno.';};
const when=d=>new Date(d).toLocaleString('hr-HR',{dateStyle:'short',timeStyle:'short'});
async function names(sb){
 const r=await sb.from('members').select('id,name').limit(1000);
 return new Map((r.data||[]).map(m=>[String(m.id),m.name]));
}
function bubble(sb,m,otherName){
 const b=el('div');
 b.style.cssText='max-width:85%;margin:6px 0;padding:8px 12px;border-radius:12px;'+(m.from_me?'margin-left:auto;background:rgba(167,139,250,.28)':'margin-right:auto;background:rgba(255,255,255,.08)');
 const t=el('div',m.body);t.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere';
 const meta=el('div',(m.from_me?'Ja':otherName)+' · '+when(m.created_at)+(m.from_me&&m.read_at?' · ✓ pročitano':''),'muted');meta.style.fontSize='.8rem';
 const del=el('button','Obriši');del.type='button';del.className='btn secondary';del.style.cssText='padding:2px 8px;font-size:.75rem;margin-left:8px';
 del.onclick=async()=>{
  if(!confirm('Obrisati poruku? Bit će obrisana samo kod tebe.'))return;
  const {error}=await sb.rpc('delete_my_message',{p_id:m.id});
  if(!error)b.remove();
 };
 meta.append(del);b.append(t,meta);
 return b;
}
function threadPanel(sb,otherId,otherName,onRead){
 const wrap=el('div');
 const list=el('div');list.style.cssText='display:flex;flex-direction:column;max-height:45vh;overflow-y:auto;padding:4px';
 const ta=document.createElement('textarea');ta.maxLength=500;ta.rows=3;ta.placeholder='Poruka za '+otherName+'…';ta.style.cssText='width:100%;box-sizing:border-box;margin-top:10px';
 const cnt=el('span','0 / 500','muted');
 const send=el('button','Pošalji');send.type='button';send.className='btn';
 const st=el('p','','muted');
 ta.oninput=()=>{cnt.textContent=ta.value.length+' / 500';};
 async function refresh(){
  const {data,error}=await sb.rpc('my_thread',{p_other:String(otherId)});
  list.replaceChildren();
  if(error){list.append(el('p','Povijest poruka trenutno nije dostupna. Administrator treba pokrenuti poruke-povijest.sql u Supabaseu.','stats-error'));return;}
  if(!data.length)list.append(el('p','Još nema poruka. Napiši prvu.','muted'));
  data.forEach(m=>list.append(bubble(sb,m,otherName)));
  list.scrollTop=list.scrollHeight;
  if(data.some(m=>!m.from_me&&!m.read_at)){await sb.rpc('mark_thread_read',{p_other:String(otherId)});if(onRead)onRead();}
 }
 send.onclick=async()=>{
  const text=ta.value.trim();
  if(!text){st.textContent=ERR.EMPTY;return;}
  send.disabled=true;st.textContent='';
  const {error}=await sb.rpc('send_member_message',{p_to:String(otherId),p_body:text});
  send.disabled=false;
  if(error){st.textContent=human(error.message||error);return;}
  ta.value='';cnt.textContent='0 / 500';
  await refresh();
 };
 wrap.append(list,ta,el('br'),cnt,' ',send,st);
 return {el:wrap,refresh};
}
let parts=null;
function dialog(){
 if(parts)return parts;
 const dlg=document.createElement('dialog');
 dlg.setAttribute('aria-label','Poruke');
 dlg.style.cssText='width:min(560px,94vw);max-height:85vh;padding:0;border:1px solid rgba(167,139,250,.45);border-radius:16px;background:#141935;color:#e9e5ff;box-shadow:0 10px 40px rgba(0,0,0,.6);overflow:hidden';
 const head=el('div');head.style.cssText='display:flex;align-items:center;gap:10px;padding:12px 14px;border-bottom:1px solid rgba(255,255,255,.12)';
 const back=el('button','←');back.type='button';back.setAttribute('aria-label','Natrag na razgovore');
 const title=el('h2','Poruke');title.style.cssText='margin:0;font-size:1.1rem;flex:1';
 const close=el('button','✕');close.type='button';close.setAttribute('aria-label','Zatvori');
 [back,close].forEach(b=>{b.style.cssText='background:transparent;border:1px solid rgba(255,255,255,.2);color:inherit;border-radius:8px;width:34px;height:34px;cursor:pointer;font-size:1rem';});
 const body=el('div');body.style.cssText='padding:12px 14px;overflow-y:auto;max-height:calc(85vh - 62px)';
 head.append(back,title,close);dlg.append(head,body);document.body.append(dlg);
 close.onclick=()=>dlg.close();
 dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close();});
 parts={dlg,back,title,body};
 return parts;
}
const PILL='border:1px solid rgba(167,139,250,.6);background:linear-gradient(135deg,#2a2150,#1a1f3d);color:#e9e5ff;box-shadow:0 2px 10px rgba(0,0,0,.35)';
function membersLink(){
 const a=document.createElement('a');a.href='clanovi.html';a.title='Ostali članovi';
 a.style.cssText='height:46px;box-sizing:border-box;padding:0 14px;border-radius:23px;display:inline-flex;align-items:center;gap:8px;font-weight:600;font-size:.9rem;white-space:nowrap;text-decoration:none;'+PILL;
 const s=sv('svg',{viewBox:'0 0 24 24',width:'20',height:'20',fill:'none',stroke:'currentColor','stroke-width':'1.8','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'});
 s.append(sv('path',{d:'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2'}),sv('circle',{cx:'9',cy:'7',r:'4'}),sv('path',{d:'M23 21v-2a4 4 0 0 0-3-3.87'}),sv('path',{d:'M16 3.13a4 4 0 0 1 0 7.75'}));
 a.append(s,document.createTextNode('Ostali članovi'));
 return a;
}
function fab(label){
 const btn=document.createElement('button');btn.type='button';btn.title=label;btn.setAttribute('aria-label',label);
 btn.style.cssText='position:relative;width:46px;height:46px;border-radius:50%;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;'+PILL;
 const s=sv('svg',{viewBox:'0 0 24 24',width:'24',height:'24',fill:'none',stroke:'currentColor','stroke-width':'1.8','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'});
 s.append(sv('path',{d:'M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z'}));
 [8.5,12.5,16.5].forEach(x=>s.append(sv('circle',{cx:x,cy:'11.8',r:'0.9',fill:'currentColor',stroke:'none'})));
 btn.append(s);
 const bd=el('span','');bd.hidden=true;
 bd.style.cssText='position:absolute;top:-5px;right:-5px;min-width:19px;height:19px;padding:0 5px;box-sizing:border-box;border-radius:10px;background:#ef4444;color:#fff;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center';
 btn.append(bd);
 const setBadge=n=>{bd.hidden=!n;bd.textContent=n>9?'9+':String(n||'');btn.setAttribute('aria-label',label+(n?' ('+n+' nepročitanih)':''));};
 return {btn,setBadge};
}
const sumUnread=rows=>(rows||[]).reduce((s,r)=>s+(r.unread||0),0);
async function showList(ctx){
 const {sb,P,nm}=ctx;
 P.title.textContent='Poruke';P.back.hidden=true;P.body.replaceChildren(el('p','Učitavanje…','muted'));
 const {data,error}=await sb.rpc('my_conversations');
 P.body.replaceChildren();
 if(error){P.body.append(el('p','Poruke trenutno nisu dostupne. Administrator treba pokrenuti poruke-povijest.sql u Supabaseu.','stats-error'));return;}
 ctx.setBadge(sumUnread(data));
 if(!data.length){P.body.append(el('p','Nema poruka. Poruku možeš poslati s profila drugog člana.','muted'));return;}
 data.forEach(r=>{
  const who=nm.get(String(r.other_member))||'Član',unread=r.unread||0;
  const b=document.createElement('button');b.type='button';
  b.style.cssText='display:block;width:100%;text-align:left;margin:8px 0;padding:10px 12px;border-radius:10px;background:rgba(255,255,255,.06);color:inherit;cursor:pointer;border:1px solid rgba(255,255,255,.12);border-left:4px solid '+(unread?'#a78bfa':'rgba(255,255,255,.2)');
  const top=el('div');top.style.cssText='display:flex;justify-content:space-between;gap:8px';
  top.append(el('strong',who+(unread?' ('+unread+')':'')),el('span',when(r.last_at),'muted'));
  const prev=(r.last_from_me?'Ja: ':'')+String(r.last_body||'').replace(/\s+/g,' ');
  const pv=el('div',prev.length>80?prev.slice(0,80)+'…':prev,'muted');pv.style.marginTop='4px';
  b.append(top,pv);
  b.onclick=()=>showThread(ctx,r.other_member,who,true);
  P.body.append(b);
 });
}
async function showThread(ctx,id,who,fromList){
 const {sb,P}=ctx;
 P.title.textContent=who;P.back.hidden=!fromList;
 P.back.onclick=()=>showList(ctx);
 P.body.replaceChildren();
 const t=threadPanel(sb,id,who,()=>ctx.refresh());
 P.body.append(t.el);
 await t.refresh();
}
let run=0;
async function load(){
 const my=++run,sb=window.dkSb,u=window.DKUser;
 box.replaceChildren();
 if(!sb||!u)return;
 const main=box.parentElement;if(main)main.style.position='relative';
 box.style.cssText='position:absolute;top:14px;right:14px;z-index:5;display:flex;gap:10px;align-items:center';
 box.append(membersLink());
 const clan=new URLSearchParams(location.search).get('clan');
 try{
  const link=await sb.from('member_accounts').select('member_id').eq('user_id',u.id).maybeSingle();
  if(link.error||!link.data||my!==run)return;
  const selfId=String(link.data.member_id);
  if(clan&&String(clan)!==selfId){
   const m=await sb.from('members').select('id,name').eq('id',clan).maybeSingle();
   if(m.error||!m.data||my!==run)return;
   const f=fab('Pošalji poruku: '+m.data.name);
   const ctx={sb,nm:new Map(),setBadge:()=>{},refresh:()=>{}};
   f.btn.onclick=()=>{ctx.P=dialog();ctx.P.dlg.onclose=null;ctx.P.dlg.showModal();showThread(ctx,m.data.id,m.data.name,false);};
   box.append(f.btn);
  }else{
   const nm=await names(sb);
   if(my!==run)return;
   const f=fab('Poruke');
   const ctx={sb,nm,setBadge:f.setBadge};
   ctx.refresh=async()=>{const {data,error}=await sb.rpc('my_conversations');if(!error)f.setBadge(sumUnread(data));};
   f.btn.onclick=()=>{ctx.P=dialog();ctx.P.dlg.onclose=()=>ctx.refresh();ctx.P.dlg.showModal();showList(ctx);};
   box.append(f.btn);
   await ctx.refresh();
  }
 }catch(e){console.warn(e);}
}
let tries=0;
(function wait(){
 if(window.dkSb&&window.DKUser!==undefined){load();window.addEventListener('dk-auth',load);}
 else if(tries++<100)setTimeout(wait,100);
})();
})();
