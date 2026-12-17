"use strict";
(()=>{
const box=document.getElementById('poruke');
if(!box)return;
const el=(t,x,c)=>{const n=document.createElement(t);if(x!=null)n.textContent=x;if(c)n.className=c;return n;};
const ERR={RATE_LIMIT:'Previše poruka u kratkom roku. Pokušaj kasnije.',TOO_LONG:'Poruka je predugačka (najviše 500 znakova).',EMPTY:'Upiši poruku.',NO_MEMBER:'Tvoj račun nije povezan s članom udruge.',NO_RECIPIENT:'Primatelj nije pronađen.',SELF:'Ne možeš poslati poruku samom sebi.'};
const human=m=>{for(const k in ERR)if(String(m).includes(k))return ERR[k];return 'Slanje nije uspjelo. Pokušaj ponovno.';};
function composer(sb,toId,toName,compact){
 const wrap=el('div');
 const form=el('div');form.hidden=true;form.style.cssText='margin-top:8px';
 const ta=document.createElement('textarea');ta.maxLength=500;ta.rows=3;ta.placeholder='Poruka za '+toName+'…';ta.style.cssText='width:100%;max-width:520px;box-sizing:border-box';
 const cnt=el('span','0 / 500','muted');
 const send=el('button','Pošalji');send.type='button';send.className='btn';
 const st=el('p','','muted');
 ta.oninput=()=>{cnt.textContent=ta.value.length+' / 500';};
 send.onclick=async()=>{
  const text=ta.value.trim();
  if(!text){st.textContent=ERR.EMPTY;return;}
  send.disabled=true;st.textContent='';
  const {error}=await sb.rpc('send_member_message',{p_to:String(toId),p_body:text});
  send.disabled=false;
  if(error){st.textContent=human(error.message||error);return;}
  ta.value='';cnt.textContent='0 / 500';st.textContent='Poruka poslana. '+toName+' će je vidjeti kad se prijavi na svoj profil.';
 };
 form.append(ta,el('br'),cnt,' ',send,st);
 const open=el('button',compact?'Odgovori':'💬 Pošalji poruku');open.type='button';open.className='btn secondary';
 open.setAttribute('aria-label','Pošalji privatnu poruku: '+toName);
 open.onclick=()=>{form.hidden=!form.hidden;if(!form.hidden)ta.focus();};
 wrap.append(open,form);
 return wrap;
}
async function names(sb){
 const r=await sb.from('members').select('id,name').limit(1000);
 return new Map((r.data||[]).map(m=>[String(m.id),m.name]));
}
async function inbox(sb){
 const {data,error}=await sb.rpc('my_inbox');
 if(error)return;
 const rows=data||[],nm=await names(sb);
 const unread=rows.filter(r=>!r.read_at).length;
 const d=document.createElement('details');d.style.margin='12px 0';
 const sum=el('summary','💬 Poruke'+(unread?' ('+unread+' '+(unread===1?'nova':'nove')+')':''));sum.style.cssText='cursor:pointer;font-weight:700';
 d.append(sum);
 if(!rows.length)d.append(el('p','Nema poruka.','muted'));
 rows.forEach(r=>{
  const card=el('div');card.style.cssText='margin:10px 0;padding:10px 12px;border-radius:10px;background:rgba(255,255,255,.06);border-left:4px solid '+(r.read_at?'rgba(255,255,255,.2)':'#a78bfa');
  const who=nm.get(String(r.from_member))||'Član';
  card.append(el('strong',who),el('span',' · '+new Date(r.created_at).toLocaleString('hr-HR',{dateStyle:'short',timeStyle:'short'}),'muted'));
  const body=el('p',r.body);body.style.cssText='white-space:pre-wrap;margin:6px 0;overflow-wrap:anywhere';card.append(body);
  const row=el('div');row.style.cssText='display:flex;gap:8px;flex-wrap:wrap;align-items:flex-start';
  row.append(composer(sb,r.from_member,who,true));
  const del=el('button','Obriši');del.type='button';del.className='btn secondary';
  del.onclick=async()=>{
   if(!confirm('Obrisati poruku?'))return;
   const {error:e2}=await sb.rpc('delete_my_message',{p_id:r.id});
   if(!e2)card.remove();
  };
  row.append(del);card.append(row);d.append(card);
 });
 box.append(d);
 if(unread){d.open=true;await sb.rpc('mark_messages_read');}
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
   box.append(composer(sb,m.data.id,m.data.name,false));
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
