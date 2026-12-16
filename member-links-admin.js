"use strict";
(()=>{
const el=(t,x,c)=>{const n=document.createElement(t);if(x!=null)n.textContent=x;if(c)n.className=c;return n;};
let sec,body,busy=false,timer;
const ready=()=>typeof db!=='undefined'&&db&&typeof loaded!=='undefined'&&loaded&&typeof members!=='undefined';
async function render(){
 if(busy||!sec)return;busy=true;
 try{
  body.replaceChildren(el('p','Učitavanje…','muted'));
  const [acc,usr]=await Promise.all([db.from('member_accounts').select('member_id,user_id'),db.rpc('admin_list_users')]);
  if(acc.error)throw acc.error;if(usr.error)throw usr.error;
  const byMember=new Map(acc.data.map(a=>[String(a.member_id),a.user_id]));
  const memberOf=new Map(acc.data.map(a=>[a.user_id,String(a.member_id)]));
  const nameOf=new Map(members.map(m=>[String(m.id),m.name]));
  body.replaceChildren();
  const free=usr.data.filter(u=>!memberOf.has(u.id));
  body.append(el('p',free.length?'Računi bez člana: '+free.map(u=>(u.full_name||'—')+' ('+u.email+')').join(', '):'Svi registrirani računi povezani su s članom.'));
  for(const m of members){
   const row=el('div',null,'history-entry');
   row.append(el('span',m.name+' '));
   const sel=document.createElement('select');
   sel.append(new Option('— nije povezan —',''));
   for(const u of usr.data){
    const other=memberOf.get(u.id),taken=other&&other!==String(m.id);
    const o=new Option((u.full_name||'—')+' · '+u.email+(taken?' (već povezan: '+(nameOf.get(other)||'?')+')':''),u.id);
    o.disabled=!!taken;sel.append(o);
   }
   sel.value=byMember.get(String(m.id))||'';
   sel.onchange=async()=>{
    sel.disabled=true;
    try{
     if(sel.value){const {error}=await db.from('member_accounts').upsert({member_id:m.id,user_id:sel.value},{onConflict:'member_id'});if(error)throw error;}
     else{const {error}=await db.from('member_accounts').delete().eq('member_id',m.id);if(error)throw error;}
     notice('Povezivanje spremljeno.');
    }catch(e){fail(e);}
    await render();
   };
   row.append(sel);body.append(row);
  }
 }catch(e){
  body.replaceChildren(el('p','Povezivanje računa nije dostupno: '+(e.message||e)+' Pokreni povezivanje-clanova.sql u Supabaseu.','stats-error'));
 }finally{busy=false;}
}
const t=setInterval(()=>{
 if(!ready())return;
 const host=document.getElementById('members');
 if(!host)return;
 clearInterval(t);
 sec=el('section',null,'stats-box');
 sec.append(el('h2','Računi članova'),el('p','Poveži člana s registriranim računom da korisnik na stranici Moj profil vidi vlastite partije i pobjede. Jedan račun može biti povezan s jednim članom.','muted'));
 body=el('div');sec.append(body);
 host.closest('section').after(sec);
 new MutationObserver(()=>{clearTimeout(timer);timer=setTimeout(render,300);}).observe(host,{childList:true});
 render();
},400);
})();
