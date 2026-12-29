"use strict";
let db=null;const $=id=>document.getElementById(id);const status=$('status');
function message(text,type='ok'){status.innerHTML='';const d=document.createElement('div');d.className='status '+type;d.textContent=text;status.append(d);}
function safe(tag,text,cls){const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n;}
function ready(){const u=window.SUPABASE_URL,k=window.SUPABASE_PUBLISHABLE_KEY;if(!u||!k||u.includes('PASTE_')||k.includes('PASTE_')){$('setup-warning').classList.remove('hidden');return false}db=window.supabase.createClient(u,k,{auth:{storage:window.sessionStorage}});window.dkAdminDb=db;return true;}
function val(id){return $(id).value.trim()}
function resetGame(){$('game-form').reset();$('game-id').value='';$('game-form-title').textContent='Dodaj igru';$('cancel-game').classList.add('hidden');}
function resetEvent(){$('event-form').reset();$('event-id').value='';$('event-location').value='Put malog Balana 6, 21000 Trogir';$('event-contact').value='gordan.belas@gmail.com';$('event-capacity').value='';$('event-form-title').textContent='Dodaj događaj';$('cancel-event').classList.add('hidden');}
async function loadGames(){const {data,error}=await db.from('games').select('*').order('name');if(error){message('Greška pri učitavanju igara: '+error.message,'error');return}const root=$('game-list');root.replaceChildren();for(const g of data){const row=document.createElement('div');row.className='item';const info=safe('div',`${g.name} · ${g.category} · ${g.players.join(', ')} igrača${g.rules_learning?' · Pravila još učimo':''}`);const actions=document.createElement('div');const edit=safe('button','Uredi','btn secondary');edit.type='button';edit.onclick=()=>{ $('game-id').value=g.id;$('game-name').value=g.name;$('game-category').value=g.category;$('game-players').value=g.players.join(',');$('game-difficulty').value=g.difficulty;$('game-description').value=g.description;$('game-expansions').value=(g.expansions||[]).join('\n');$('game-learning').checked=g.rules_learning;$('game-form-title').textContent='Uredi igru';$('cancel-game').classList.remove('hidden');window.scrollTo({top:0,behavior:'smooth'});};const del=safe('button','Obriši','btn danger');del.type='button';del.onclick=async()=>{if(!confirm(`Obrisati igru „${g.name}”?`))return;const {error}=await db.from('games').delete().eq('id',g.id);if(error)message(error.message,'error');else{message('Igra obrisana.');loadGames();}};actions.append(edit,del);row.append(info,actions);root.append(row)}}
async function loadEvents(){const {data,error}=await db.from('events').select('*').order('event_date').order('event_time');if(error){message('Greška pri učitavanju događaja: '+error.message,'error');return}const root=$('event-list');root.replaceChildren();for(const e of data){const row=document.createElement('div');row.className='item';row.dataset.eventId=e.id;const info=safe('div',`${e.title} · ${e.event_date} ${String(e.event_time).slice(0,5)} · ${e.location}${e.capacity?` · ${e.capacity} mjesta`:''}${e.is_private?' · PRIVATNI':''}`);const actions=document.createElement('div');const edit=safe('button','Uredi','btn secondary');edit.type='button';edit.onclick=()=>{$('event-id').value=e.id;$('event-title').value=e.title;$('event-date').value=e.event_date;$('event-time').value=String(e.event_time).slice(0,5);$('event-location').value=e.location;$('event-description').value=e.description||'';$('event-contact').value=e.contact||'';$('event-capacity').value=e.capacity??'';if(window.dkEventExtras)window.dkEventExtras.fill(e);$('event-form-title').textContent='Uredi događaj';$('cancel-event').classList.remove('hidden');window.scrollTo({top:0,behavior:'smooth'});};const del=safe('button','Obriši','btn danger');del.type='button';del.onclick=async()=>{if(!confirm(`Obrisati događaj „${e.title}”?`))return;const {error}=await db.from('events').delete().eq('id',e.id);if(error)message(error.message,'error');else{message('Događaj obrisan.');loadEvents();}};const sg=safe('button','Prijave','btn secondary');sg.type='button';sg.onclick=()=>loadSignups(e);const vt=safe('button','Glasanje','btn secondary');vt.type='button';vt.onclick=()=>loadVoting(e);actions.append(vt,sg,edit,del);row.append(info,actions);root.append(row)}}
async function loadSignups(ev){
const panel=$('signup-panel');panel.classList.remove('hidden');panel.replaceChildren();
const {data,error}=await db.from('event_signups').select('*').eq('event_id',ev.id).order('created_at');
if(error){message('Greška pri učitavanju prijava: '+error.message,'error');return}
const total=data.reduce((s,x)=>s+x.party_size,0);
panel.append(safe('h2',`Prijave: ${ev.title} (${total}${ev.capacity?' / '+ev.capacity:''} osoba)`));
if(!data.length)panel.append(safe('p','Još nema prijava.','muted'));
for(const s of data){
const row=document.createElement('div');row.className='item';
row.append(safe('div',`${s.name} · ${s.party_size} os. · ${s.contact}${s.note?' · '+s.note:''}`));
const del=safe('button','Obriši','btn danger');del.type='button';
del.onclick=async()=>{if(!confirm(`Obrisati prijavu „${s.name}”?`))return;const {error}=await db.from('event_signups').delete().eq('id',s.id);if(error)message(error.message,'error');else{message('Prijava obrisana.');loadSignups(ev)}};
row.append(del);panel.append(row)}
if(data.length){
const csv=safe('button','Izvoz u CSV','btn secondary');csv.type='button';
csv.onclick=()=>{const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';const lines=[['Ime','Osoba','Kontakt','Napomena','Prijavljeno'].map(q).join(',')].concat(data.map(s=>[s.name,s.party_size,s.contact,s.note,s.created_at].map(q).join(',')));const b=new Blob(['\ufeff'+lines.join('\n')],{type:'text/csv;charset=utf-8'});const u=document.createElement('a');u.href=URL.createObjectURL(b);u.download='prijave-'+ev.id+'.csv';u.click()};
panel.append(csv)}
panel.scrollIntoView({behavior:'smooth'})}
async function loadVoting(ev0){
const panel=$('signup-panel');panel.classList.remove('hidden');panel.replaceChildren();
const gl=n=>n+' '+(n%10===1&&n%100!==11?'glas':(n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?'glasa':'glasova'));
const fe=await db.from('events').select('id,title,vote_closed,vote_winner').eq('id',ev0.id).maybeSingle();
const o=await db.from('event_game_options').select('game_id,created_at').eq('event_id',ev0.id).order('created_at');
const g=await db.from('games').select('id,name').order('name');
const c=await db.rpc('event_vote_counts');
const bad=fe.error||o.error||g.error||c.error;
if(bad){message('Glasanje nije dostupno ('+bad.message+'). Pokreni glasanje.sql u Supabase SQL Editoru.','error');return}
const ev=fe.data||ev0,closed=!!ev.vote_closed;
const name={};g.data.forEach(x=>name[x.id]=x.name);
const cnt={};(c.data||[]).filter(r=>r.event_id===ev.id).forEach(r=>cnt[r.game_id]=Number(r.votes)||0);
panel.append(safe('h2','Glasanje za igru: '+ev.title+(closed?' (zatvoreno)':'')));
panel.append(safe('p',closed?'Glasanje je zatvoreno. Naslov događaja postavljen je na odabranu igru.':'Ponudi 2 ili 3 igre. Glasati mogu korisnici koji su prijavljeni na događaj.','muted'));
const refresh=()=>{loadVoting(ev);loadEvents()};
if(!o.data.length)panel.append(safe('p','Još nema ponuđenih igara.','muted'));
for(const x of o.data){
const row=document.createElement('div');row.className='item';
row.append(safe('div',`${name[x.game_id]||x.game_id} · ${gl(cnt[x.game_id]||0)}${ev.vote_winner===x.game_id?' · 🏆 odabrano':''}`));
const act=document.createElement('div');
if(!closed){
const pick=safe('button','Odaberi kao igru događaja','btn secondary');pick.type='button';
pick.onclick=async()=>{if(!confirm(`Postaviti „${name[x.game_id]}” kao igru događaja i zatvoriti glasanje?`))return;const {error}=await db.rpc('close_event_voting',{p_event_id:ev.id,p_game_id:x.game_id});if(error)message(error.message,'error');else{message('Glasanje zatvoreno.');refresh()}};
const rm=safe('button','Ukloni','btn danger');rm.type='button';
rm.onclick=async()=>{const {error}=await db.from('event_game_options').delete().eq('event_id',ev.id).eq('game_id',x.game_id);if(error)message(error.message,'error');else refresh()};
act.append(pick,rm)}
row.append(act);panel.append(row)}
if(!closed){
if(o.data.length<3){
const used=new Set(o.data.map(x=>x.game_id));
const sel=document.createElement('select');sel.append(Object.assign(safe('option','Odaberi igru…'),{value:''}));
g.data.filter(x=>!used.has(x.id)).forEach(x=>sel.append(Object.assign(safe('option',x.name),{value:x.id})));
const add=safe('button','Dodaj opciju','btn');add.type='button';
add.onclick=async()=>{if(!sel.value)return;const {error}=await db.from('event_game_options').insert({event_id:ev.id,game_id:sel.value});if(error)message(error.message.includes('MAX_OPTIONS')?'Najviše 3 igre.':error.message,'error');else refresh()};
const wrap=document.createElement('div');wrap.className='item';wrap.append(sel,add);panel.append(wrap)}
if(o.data.length){const close=safe('button','Zatvori glasanje (pobjeđuje igra s najviše glasova)','btn');close.type='button';
close.onclick=async()=>{if(!confirm('Zatvoriti glasanje i postaviti igru s najviše glasova?'))return;const {error}=await db.rpc('close_event_voting',{p_event_id:ev.id});if(error)message(error.message,'error');else{message('Glasanje zatvoreno.');refresh()}};panel.append(close)}
}else{
const re=safe('button','Ponovno otvori glasanje','btn secondary');re.type='button';
re.onclick=async()=>{const {error}=await db.from('events').update({vote_closed:false,vote_winner:null}).eq('id',ev.id);if(error)message(error.message,'error');else refresh()};panel.append(re)}
panel.scrollIntoView({behavior:'smooth'})}
async function startApp(){const {data:{session}}=await db.auth.getSession();if(!session){$('login-panel').classList.remove('hidden');return}if(session.user.app_metadata?.role!=='admin'){await db.auth.signOut();$('login-panel').classList.remove('hidden');message('Ovaj račun nema administratorske ovlasti. Provjeri app_metadata role=admin u Supabaseu.','error');return}$('login-panel').classList.add('hidden');$('app-panel').classList.remove('hidden');$('signed-in').textContent='Prijavljen: '+session.user.email;loadGames();loadEvents();}
if(ready()){startApp();db.auth.onAuthStateChange((_event,session)=>{if(!session){$('app-panel').classList.add('hidden');$('login-panel').classList.remove('hidden')}else setTimeout(()=>startApp(),0)});}
$('login-form').addEventListener('submit',async e=>{e.preventDefault();const {error}=await db.auth.signInWithPassword({email:val('login-email'),password:$('login-password').value});if(error)message('Prijava nije uspjela: '+error.message,'error');else{message('Prijava uspješna.');$('login-password').value='';startApp();}});
$('logout').addEventListener('click',async()=>{await db.auth.signOut();message('Odjavljen.')});
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-tab]').forEach(x=>{x.classList.remove('active');x.classList.add('secondary')});b.classList.add('active');b.classList.remove('secondary');$('games-section').classList.toggle('hidden',b.dataset.tab!=='games');$('events-section').classList.toggle('hidden',b.dataset.tab!=='events')});
$('game-form').addEventListener('submit',async e=>{e.preventDefault();const name=val('game-name'),id=val('game-id')||name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');const players=val('game-players').split(',').map(x=>Number(x.trim()));if(!players.length||players.some(x=>!Number.isInteger(x)||x<1||x>12)){message('Unesi brojeve igrača, npr. 1,2,3,4.','error');return}const payload={id,name,category:val('game-category'),players,difficulty:$('game-difficulty').value,description:val('game-description'),expansions:val('game-expansions').split('\n').map(x=>x.trim()).filter(Boolean),rules_learning:$('game-learning').checked};const query=val('game-id')?db.from('games').update(payload).eq('id',val('game-id')):db.from('games').insert(payload);const {error}=await query;if(error)message('Nije spremljeno: '+error.message,'error');else{message('Igra spremljena.');resetGame();loadGames();}});
$('cancel-game').onclick=resetGame;$('event-form').addEventListener('submit',async e=>{e.preventDefault();const X=window.dkEventExtras,priv=X?X.isPrivate():false;const id=val('event-id')||'event-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);const payload={id,title:val('event-title'),event_date:$('event-date').value,event_time:$('event-time').value,location:val('event-location'),description:val('event-description'),contact:val('event-contact')||'gordan.belas@gmail.com',capacity:(!priv&&$('event-capacity').value)?Number($('event-capacity').value):null,is_private:priv};const query=val('event-id')?db.from('events').update(payload).eq('id',val('event-id')):db.from('events').insert(payload);const {error}=await query;if(error)message('Nije spremljeno: '+error.message,'error');else{const extra=X?await X.after([id]):'';message('Događaj spremljen.'+extra);resetEvent();loadEvents();}});$('cancel-event').onclick=resetEvent;
(function(){const s=document.createElement('script');s.src='event-extras-admin.js?v=1';document.head.append(s);})();
