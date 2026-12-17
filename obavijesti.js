"use strict";
(()=>{
const box=document.getElementById('obavijesti');
if(!box)return;
const el=(t,x,c)=>{const n=document.createElement(t);if(x!=null)n.textContent=x;if(c)n.className=c;return n;};
let run=0;
async function load(){
 const my=++run,sb=window.dkSb,u=window.DKUser;
 box.replaceChildren();
 if(!sb||!u)return;
 try{
  const clan=new URLSearchParams(location.search).get('clan');
  const link=await sb.from('member_accounts').select('member_id').eq('user_id',u.id).maybeSingle();
  if(link.error||my!==run)return;
  const linked=!!link.data;
  if(clan&&(!linked||String(clan)!==String(link.data.member_id)))return;
  let on=true;
  if(linked){
   const {data,error}=await sb.rpc('get_notify_events');
   if(error||my!==run)return;
   on=data!==false;
  }else{
   const {data,error}=await sb.auth.getUser();
   if(error||my!==run)return;
   const md=data&&data.user&&data.user.user_metadata;
   on=!(md&&md.notify_events===false);
  }
  const sec=el('section',null,'stats-box');
  sec.append(el('h2','Obavijesti'));
  const lab=el('label','');lab.style.cssText='display:flex;flex-direction:row;justify-content:flex-start;gap:10px;align-items:center;width:auto;margin:0;cursor:pointer';
  const cb=document.createElement('input');cb.type='checkbox';cb.checked=on;cb.style.cssText='width:18px;height:18px;flex:none;margin:0;padding:0';
  const tx=el('span','Šalji mi e-mail kad se objavi novi termin');tx.style.cssText='margin:0;flex:0 1 auto';
  lab.append(cb,tx);
  const st=el('p','','muted');st.style.marginTop='10px';
  cb.onchange=async()=>{
   cb.disabled=true;st.textContent='';
   const res=linked?await sb.rpc('set_notify_events',{p_on:cb.checked}):await sb.auth.updateUser({data:{notify_events:cb.checked}});
   cb.disabled=false;
   if(res.error){cb.checked=!cb.checked;st.textContent='Spremanje nije uspjelo.';}else st.textContent='Spremljeno.';
  };
  sec.append(lab,st);box.append(sec);
 }catch(e){console.warn(e);}
}
let tries=0;
(function wait(){
 if(window.dkSb&&window.DKUser!==undefined){load();window.addEventListener('dk-auth',load);}
 else if(tries++<100)setTimeout(wait,100);
})();
})();
