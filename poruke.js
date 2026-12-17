"use strict";
(()=>{
const box=document.getElementById('poruke');
if(!box)return;
const el=(t,x,c)=>{const n=document.createElement(t);if(x!=null)n.textContent=x;if(c)n.className=c;return n;};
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
 const wrap=el('div');wrap.style.cssText='margin:8px 0';
 const list=el('div');list.style.cssText='display:flex;flex-direction:column;max-height:360px;overflow-y:auto;padding:4px';
 const ta=document.createElement('textarea');ta.maxLength=500;ta.rows=3;ta.placeholder='Poruka za '+otherName+'…';ta.style.cssText='width:100%;max-width:520px;box-sizing:border-box;margin-top:8px';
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
async function inbox(sb){
 const {data,error}=await sb.rpc('my_conversations');
 if(error)return;
 const rows=data||[],nm=await names(sb);
 let total=rows.reduce((s,r)=>s+(r.unread||0),0);
 const d=document.createElement('details');d.style.margin='12px 0';
 const sum=el('summary','');sum.style.cssText='cursor:pointer;font-weight:700';
 const upd=()=>{sum.textContent='💬 Poruke'+(total?' ('+total+' '+(total===1?'nova':'nove')+')':'');};
 upd();d.append(sum);
 if(!rows.length)d.append(el('p','Nema poruka.','muted'));
 rows.forEach(r=>{
  const who=nm.get(String(r.other_member))||'Član';
  let unread=r.unread||0;
  const c=document.createElement('details');c.style.cssText='margin:8px 0;padding:8px 12px;border-radius:10px;background:rgba(255,255,255,.06);border-left:4px solid '+(unread?'#a78bfa':'rgba(255,255,255,.2)');
  const cs=el('summary','');cs.style.cursor='pointer';
  const prev=(r.last_from_me?'Ja: ':'')+String(r.last_body||'').replace(/\s+/g,' ');
  const draw=()=>{cs.textContent='';const s=el('strong',who+(unread?' ('+unread+')':''));cs.append(s,el('span',' · '+when(r.last_at)+' · '+(prev.length>60?prev.slice(0,60)+'…':prev),'muted'));};
  draw();c.append(cs);
  let panel=null;
  c.addEventListener('toggle',async()=>{
   if(!c.open||panel)return;
   panel=threadPanel(sb,r.other_member,who,()=>{total=Math.max(0,total-unread);unread=0;c.style.borderLeftColor='rgba(255,255,255,.2)';draw();upd();});
   c.append(panel.el);await panel.refresh();
  });
  d.append(c);
 });
 box.append(d);
 if(total&&rows.length===1){d.open=true;}
}
let run=0;
async function load(){
 const my=++run,sb=window.dkSb,u=window.DKUser;
 box.replaceChildren();
 if(!sb||!u)return;
 const clan=new URLSearchParams(location.search).get('clan');
 try{
  const link=await sb.from('member_accounts').select('member_id').eq('user_id',u.id).maybeSingle();
  if(link.error||!link.data||my!==run)return;
  const selfId=String(link.data.member_id);
  if(clan&&String(clan)!==selfId){
   const m=await sb.from('members').select('id,name').eq('id',clan).maybeSingle();
   if(m.error||!m.data||my!==run)return;
   const open=el('button','💬 Pošalji poruku');open.type='button';open.className='btn secondary';
   open.setAttribute('aria-label','Privatne poruke s: '+m.data.name);
   const holder=el('div');holder.hidden=true;
   let panel=null;
   open.onclick=async()=>{
    holder.hidden=!holder.hidden;
    if(!holder.hidden&&!panel){panel=threadPanel(sb,m.data.id,m.data.name);holder.append(panel.el);await panel.refresh();}
   };
   box.append(open,holder);
  }else{
   await inbox(sb);
  }
 }catch(e){console.warn(e);}
}
let tries=0;
(function wait(){
 if(window.dkSb&&window.DKUser!==undefined){load();window.addEventListener('dk-auth',load);}
 else if(tries++<100)setTimeout(wait,100);
})();
})();
