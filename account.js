"use strict";
(()=>{
if(window.__dkAcct)return;window.__dkAcct=1;
const U=String(window.SUPABASE_URL||'').trim(),K=String(window.SUPABASE_PUBLISHABLE_KEY||'').trim();
if(!U||!K||U.includes('PASTE_')||K.includes('PASTE_')||!window.supabase)return;
const sb=window.supabase.createClient(U,K,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,experimental:{passkey:true}}});
window.dkSb=sb;
const KEY='sb-'+new URL(U).hostname.split('.')[0]+'-auth-token';
const mk=(t,x,c)=>{const n=document.createElement(t);if(x!=null)n.textContent=x;if(c)n.className=c;return n;};
const isAdmin=u=>!!(u&&u.app_metadata&&u.app_metadata.role==='admin');
const isMob=/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&/Mac/.test(navigator.platform));
const st=document.createElement('style');
st.textContent='.acct{position:relative;display:flex;align-items:center;flex:none;order:3}@media(max-width:650px){.acct{order:0}}.acct>.btn{margin:0;padding:8px 14px;font-size:.92rem;font-weight:600}.acct-menu{position:absolute;right:0;top:calc(100% + 8px);min-width:210px;background:#171d35;border:1px solid #343e61;border-radius:12px;padding:8px;box-shadow:0 10px 30px rgba(0,0,0,.45);z-index:60}.acct-menu .who{padding:6px 10px;color:#aab5d4;font-size:.82rem;overflow-wrap:anywhere}.acct-menu .btn{display:block;width:100%;margin:4px 0;text-align:left}dialog.acct-dlg{max-width:420px;width:calc(100% - 32px);padding:0;border:1px solid rgba(167,139,250,.4);border-radius:16px;background:#161b3a;color:#e9e5ff}.acct-dlg .in{padding:24px}.acct-tabs{display:flex;gap:8px;margin:0 0 14px}.acct-tabs .btn{margin:0;flex:1;text-align:center}.acct-msg{margin:12px 0 0;padding:10px 12px;border-radius:8px;overflow-wrap:anywhere}.acct-msg.ok{background:#183a33;color:#c8ffeb}.acct-msg.err{background:#49232d;color:#ffd4d4}.acct-link{background:none;border:0;color:#a99cff;text-decoration:underline;cursor:pointer;font:inherit;padding:0;margin-top:12px}.acct-pk{display:block;width:100%;margin:14px 0 0}';
document.head.append(st);
function hr(m){m=String(m||'');
if(/Invalid login credentials/i.test(m))return 'Pogrešan e-mail ili lozinka.';
if(/not confirmed/i.test(m))return 'E-mail još nije potvrđen. Provjeri svoj inbox.';
if(/already registered/i.test(m))return 'Račun s ovim e-mailom već postoji.';
if(/at least/i.test(m))return 'Lozinka mora imati najmanje 8 znakova.';
if(/signups? (are )?(not allowed|disabled)/i.test(m))return 'Registracija trenutačno nije omogućena.';
if(/rate limit|too many/i.test(m))return 'Previše pokušaja. Pokušaj malo kasnije.';
return 'Nešto je pošlo po zlu: '+m;}
function nickErr(m){m=String(m||'');
if(/NICKNAME_TAKEN/.test(m))return 'Taj nadimak već koristi drugi član. Upiši drugi nadimak. Ako si to ti, javi se administratoru da te poveže.';
if(/BAD_NICKNAME/.test(m))return 'Nadimak mora imati od 2 do 40 znakova.';
if(/NOT_LOGGED_IN/.test(m))return 'Prijavi se pa pokušaj ponovno.';
if(/Could not find the function|schema cache/i.test(m))return 'Nadimak još nije omogućen na poslužitelju (potrebno je pokrenuti moj-nadimak.sql).';
return hr(m);}
function pkErr(e){const c=e&&e.code,m=String((e&&e.message)||e||'');
if(c==='passkey_disabled')return 'Prijava biometrijom još nije uključena na poslužitelju.';
if(c==='webauthn_credential_not_found')return 'Ovaj uređaj nema spremljen ključ za tvoj račun. Prijavi se lozinkom pa uključi biometriju.';
if(c==='webauthn_credential_exists')return 'Biometrija je već uključena na ovom uređaju.';
if(c==='too_many_passkeys')return 'Dosegnut je najveći broj spremljenih uređaja.';
if(/NotAllowed|cancel|abort|timed out/i.test(String((e&&e.name)||'')+m))return 'Prijava je otkazana.';
return 'Biometrija nije uspjela: '+m;}
function toAdmin(){try{const v=localStorage.getItem(KEY);if(v)sessionStorage.setItem(KEY,v);}catch{}location.href='admin.html';}
const hasPk=!!(isMob&&window.PublicKeyCredential&&sb.auth&&typeof sb.auth.signInWithPasskey==='function');
let dlg,form,title,tl,tr,nameL,nameF,nickL,nickF,emailF,passF,nfL,nfCb,submit,forgot,pk,msg,mode='login';
const say=(t,type)=>{msg.className=t?'acct-msg '+type:'';msg.textContent=t||'';};
function setMode(m){mode=m;const reg=m==='register';title.textContent=reg?'Registracija':'Prijava';nameL.hidden=!reg;nameF.required=reg;nickL.hidden=!reg;nickF.required=reg;nfL.style.display=reg?'flex':'none';passF.autocomplete=reg?'new-password':'current-password';if(reg)passF.setAttribute('minlength','8');else passF.removeAttribute('minlength');submit.textContent=reg?'Registriraj se':'Prijavi se';forgot.hidden=reg;pk.hidden=reg||!hasPk;tl.className='btn'+(reg?' secondary':'');tr.className='btn'+(reg?'':' secondary');say('');}
function build(){
dlg=document.createElement('dialog');dlg.className='acct-dlg';
const inner=mk('div',null,'in');
const tabs=mk('div',null,'acct-tabs');
tl=mk('button','Prijava','btn');tl.type='button';tr=mk('button','Registracija','btn secondary');tr.type='button';
tl.onclick=()=>setMode('login');tr.onclick=()=>setMode('register');tabs.append(tl,tr);
title=mk('h2','Prijava');title.style.marginTop='0';
form=document.createElement('form');
const f=(label,input)=>{const l=mk('label',label+' ');l.style.cssText='display:block;margin:10px 0';l.append(input);return l;};
nameF=Object.assign(document.createElement('input'),{type:'text',maxLength:80,autocomplete:'name'});nameF.setAttribute('minlength','2');
nickF=Object.assign(document.createElement('input'),{type:'text',maxLength:40,autocomplete:'nickname',placeholder:'npr. Gogi'});nickF.setAttribute('minlength','2');
emailF=Object.assign(document.createElement('input'),{type:'email',required:true,maxLength:120,autocomplete:'email'});
passF=Object.assign(document.createElement('input'),{type:'password',required:true,maxLength:72,autocomplete:'current-password'});
nameL=f('Ime i prezime',nameF);
nickL=f('Nadimak (tako te vide ostali članovi)',nickF);
nfCb=Object.assign(document.createElement('input'),{type:'checkbox',checked:true});nfL=mk('label',null);nfL.style.cssText='display:flex;gap:8px;align-items:center;margin:10px 0;cursor:pointer';nfL.append(nfCb,mk('span','Želim primati e-mail o novim terminima'));
submit=mk('button','Prijavi se','btn');submit.type='submit';
const close=mk('button','Zatvori','btn secondary');close.type='button';close.style.marginLeft='8px';close.onclick=()=>dlg.close();
forgot=mk('button','Zaboravljena lozinka?','acct-link');forgot.type='button';
pk=mk('button','🔐 Prijava otiskom prsta / licem','btn secondary acct-pk');pk.type='button';
msg=mk('div',null);msg.setAttribute('role','status');
form.append(nameL,nickL,f('E-mail',emailF),f('Lozinka',passF),nfL,submit,close,pk,document.createElement('br'),forgot,msg);
pk.onclick=async()=>{pk.disabled=true;say('');
try{const {data,error}=await sb.auth.signInWithPasskey();if(error)throw error;dlg.close();if(data&&data.user&&isAdmin(data.user))toAdmin();}
catch(err){say(pkErr(err),'err');}finally{pk.disabled=false;}};
form.addEventListener('submit',async e=>{e.preventDefault();submit.disabled=true;say('');
try{
if(mode==='login'){
const {data,error}=await sb.auth.signInWithPassword({email:emailF.value.trim(),password:passF.value});
if(error)throw error;
passF.value='';dlg.close();
if(isAdmin(data.user))toAdmin();
}else{
const {data,error}=await sb.auth.signUp({email:emailF.value.trim(),password:passF.value,options:{data:{full_name:nameF.value.trim().replace(/\s+/g,' '),nickname:nickF.value.trim().replace(/\s+/g,' '),notify_events:nfCb.checked},emailRedirectTo:location.origin+'/'}});
if(error)throw error;
if(data.session){passF.value='';dlg.close();}
else if(data.user&&data.user.identities&&data.user.identities.length===0)say('Račun s ovim e-mailom već postoji. Prijavi se.','err');
else say('Registracija je uspjela. Provjeri e-mail i potvrdi račun, zatim se prijavi.','ok');
}
}catch(err){say(hr(err.message),'err');}finally{submit.disabled=false;}});
forgot.onclick=async()=>{const em=emailF.value.trim();if(!em){say('Upiši e-mail pa ponovno klikni.','err');return;}
const {error}=await sb.auth.resetPasswordForEmail(em,{redirectTo:location.origin+'/'});
say(error?hr(error.message):'Ako račun postoji, poslali smo e-mail s poveznicom za novu lozinku.',error?'err':'ok');};
inner.append(tabs,title,form);dlg.append(inner);
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close();});
document.body.append(dlg);}
function open(m){if(!dlg)build();setMode(m);dlg.showModal();}
function openRecovery(){
const d=document.createElement('dialog');d.className='acct-dlg';
const inn=mk('div',null,'in');const h=mk('h2','Nova lozinka');h.style.marginTop='0';
const f=document.createElement('form');
const p=Object.assign(document.createElement('input'),{type:'password',required:true,maxLength:72,autocomplete:'new-password'});p.setAttribute('minlength','8');
const l=mk('label','Nova lozinka (najmanje 8 znakova) ');l.style.cssText='display:block;margin:10px 0';l.append(p);
const s=mk('button','Spremi lozinku','btn');s.type='submit';const m=mk('div',null);
f.append(l,s,m);
f.onsubmit=async e=>{e.preventDefault();s.disabled=true;const {error}=await sb.auth.updateUser({password:p.value});s.disabled=false;
if(error){m.className='acct-msg err';m.textContent=hr(error.message);}else{m.className='acct-msg ok';m.textContent='Lozinka je promijenjena.';setTimeout(()=>d.close(),1500);}};
inn.append(h,f);d.append(inn);document.body.append(d);d.showModal();}
async function openName(info){
const u=window.DKUser;if(!u)return;
let cur='';try{const r=await sb.rpc('my_nickname');if(!r.error&&r.data)cur=String(r.data);}catch{}
const d=document.createElement('dialog');d.className='acct-dlg';
const inn=mk('div',null,'in');const h=mk('h2','Uredi ime i nadimak');h.style.marginTop='0';
const f=document.createElement('form');
const n=Object.assign(document.createElement('input'),{type:'text',required:true,maxLength:80,autocomplete:'name',value:u.name||''});n.setAttribute('minlength','2');
const l=mk('label','Ime i prezime ');l.style.cssText='display:block;margin:10px 0';l.append(n);
const k=Object.assign(document.createElement('input'),{type:'text',maxLength:40,autocomplete:'nickname',value:cur});k.setAttribute('minlength','2');
const kl=mk('label','Nadimak (tako te vide ostali članovi) ');kl.style.cssText='display:block;margin:10px 0';kl.append(k);
const s=mk('button','Spremi','btn');s.type='submit';
const c=mk('button','Zatvori','btn secondary');c.type='button';c.style.marginLeft='8px';c.onclick=()=>d.close();
const m=mk('div',null);m.setAttribute('role','status');
if(info){m.className='acct-msg err';m.textContent=info;}
f.append(l,kl,s,c,m);
f.onsubmit=async e=>{e.preventDefault();
const v=n.value.trim().replace(/\s+/g,' '),nk=k.value.trim().replace(/\s+/g,' ');
if(v.length<2){m.className='acct-msg err';m.textContent='Upiši ime i prezime (najmanje 2 znaka).';return;}
if(nk&&nk.length<2){m.className='acct-msg err';m.textContent='Nadimak mora imati najmanje 2 znaka.';return;}
s.disabled=true;let err=null;
if(v!==u.name){const r=await sb.auth.updateUser({data:{full_name:v}});if(r.error)err=r.error;}
if(!err&&nk&&nk!==cur){const r=await sb.rpc(cur?'update_my_nickname':'claim_my_member',{p_nickname:nk});if(r.error)err=r.error;else cur=nk;}
s.disabled=false;
if(err){m.className='acct-msg err';m.textContent=nickErr(err.message);}else{m.className='acct-msg ok';m.textContent='Spremljeno.';setTimeout(()=>d.close(),1200);}};
d.addEventListener('close',()=>d.remove());
d.addEventListener('click',e=>{if(e.target===d)d.close();});
inn.append(h,f);d.append(inn);document.body.append(d);d.showModal();n.focus();}
let claimed=false;
async function ensureMember(u){
const nk=String((u.user_metadata&&u.user_metadata.nickname)||'').trim();
if(!nk||claimed)return;claimed=true;
try{const c=await sb.rpc('my_nickname');if(c.error||c.data)return;
const r=await sb.rpc('claim_my_member',{p_nickname:nk});
if(r.error&&/NICKNAME_TAKEN/.test(r.error.message))setTimeout(()=>openName('Nadimak „'+nk+'” već koristi drugi član. Upiši drugi nadimak. Ako si to ti, javi se administratoru da te poveže.'),400);}catch(e){}}
const wrap=mk('div',null,'acct');
function paint(){
wrap.replaceChildren();
const u=window.DKUser;
if(!u){const b=mk('button','Prijava','btn');b.type='button';b.onclick=()=>open('login');wrap.append(b);return;}
const b=mk('button','👤 '+u.first+(u.isAdmin?' · admin':''),'btn secondary');b.type='button';b.setAttribute('aria-haspopup','true');
const menu=mk('div',null,'acct-menu');menu.hidden=true;
menu.append(mk('div',u.email,'who'));
const ed=mk('button','✏️ Uredi ime i nadimak','btn secondary');ed.type='button';ed.onclick=()=>{menu.hidden=true;openName();};menu.append(ed);
if(u.isAdmin){const a=mk('button','Admin sučelje','btn');a.type='button';a.onclick=toAdmin;menu.append(a);}
if(isMob&&window.PublicKeyCredential&&sb.auth&&typeof sb.auth.registerPasskey==='function'){
const p=mk('button','🔐 Uključi biometriju','btn secondary');p.type='button';
p.onclick=async()=>{p.disabled=true;
try{const {error}=await sb.auth.registerPasskey();p.textContent=error?pkErr(error):'✓ Biometrija uključena';}
catch(err){p.textContent=pkErr(err);}finally{p.disabled=false;}};
menu.append(p);}
const o=mk('button','Odjava','btn secondary');o.type='button';
o.onclick=async()=>{await sb.auth.signOut();try{sessionStorage.removeItem(KEY);}catch{}};
menu.append(o);
b.onclick=e=>{e.stopPropagation();menu.hidden=!menu.hidden;};
wrap.append(b,menu);}
document.addEventListener('click',e=>{const m=wrap.querySelector('.acct-menu');if(m&&!wrap.contains(e.target))m.hidden=true;});
const navEl=document.querySelector('header .nav');
if(navEl){const ref=navEl.querySelector('.nav-toggle')||navEl.querySelector('nav');navEl.insertBefore(wrap,ref);}
function setUser(session){
const u=session&&session.user;
if(u){const name=String((u.user_metadata&&u.user_metadata.full_name)||'').trim()||String(u.email).split('@')[0];
window.DKUser={id:u.id,email:u.email,name,first:name.split(/\s+/)[0].slice(0,14),isAdmin:isAdmin(u)};ensureMember(u);}
else window.DKUser=null;
paint();window.dispatchEvent(new Event('dk-auth'));}
sb.auth.getSession().then(({data})=>setUser(data.session));
sb.auth.onAuthStateChange((ev,session)=>{if(ev==='INITIAL_SESSION')return;setUser(session);if(ev==='PASSWORD_RECOVERY')setTimeout(openRecovery,0);});
paint();
})();
