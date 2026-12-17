"use strict";
(()=>{const $=id=>document.getElementById(id);
if(typeof db==='undefined'||!db)return;
const sec=$('requests-section');if(!sec)return;
const label={pending:'Na čekanju',approved:'Odobreno',rejected:'Odbijeno'};
async function notify(id){try{const {data,error}=await db.functions.invoke('notify-request',{body:{request_id:id}});if(error)return ' E-mailovi nisu poslani: '+error.message;if(data&&data.skipped)return '';return ' E-mailovi poslani: '+(data&&data.sent!=null?data.sent:0)+'.';}catch(e){return ' E-mailovi nisu poslani: '+e.message;}}
async function load(){
const {data,error}=await db.from('event_requests').select('*').order('created_at',{ascending:false});
if(error){message('Greška pri učitavanju zahtjeva: '+error.message,'error');return;}
const root=$('request-list');root.replaceChildren();
if(!data.length){root.append(safe('p','Nema zahtjeva.','muted'));return;}
for(const r of data){
const row=document.createElement('div');row.className='item';
const priv=r.visibility==='private',have=priv?r.players:Math.min(r.players_have||1,r.players),free=r.players-have;
row.append(safe('div',`${label[r.status]||r.status} · ${priv?'PRIVATNI':'JAVNI'} · ${r.game_name} · ${r.requested_date} ${String(r.requested_time).slice(0,5)} · ${r.players} igrača (već ima ${have}${priv?'':', slobodno '+free}) · ${r.name} (${r.contact})${r.note?' · '+r.note:''}`));
const actions=document.createElement('div');
if(r.status==='pending'){
const ok=safe('button','Odobri','btn');ok.type='button';
ok.onclick=async()=>{
const id='event-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
const desc=priv?'Privatni događaj: društvo je kompletno ('+r.players+' igrača).':'Traženo igrača: '+r.players+'. Organizator već ima '+have+', slobodno mjesta: '+free+'.';
const ev={id,title:r.game_name,event_date:r.requested_date,event_time:r.requested_time,location:'Put malog Balana 6, 21000 Trogir',description:desc,contact:'gordan.belas@gmail.com',capacity:priv?null:Math.max(free,1),is_private:priv};
const a=await db.from('events').insert(ev);
if(a.error){message('Događaj nije kreiran: '+a.error.message,'error');return;}
const b=await db.from('event_requests').update({status:'approved',event_id:id,decided_at:new Date().toISOString()}).eq('id',r.id);
if(b.error){message('Događaj je kreiran, ali status nije ažuriran: '+b.error.message,'error');return;}
const n=await notify(r.id);
message('Zahtjev odobren, događaj je objavljen.'+n);load();if(typeof loadEvents==='function')loadEvents();};
const no=safe('button','Odbij','btn secondary');no.type='button';
no.onclick=async()=>{const {error}=await db.from('event_requests').update({status:'rejected',decided_at:new Date().toISOString()}).eq('id',r.id);if(error)message(error.message,'error');else{const n=await notify(r.id);message('Zahtjev odbijen.'+n);load();}};
actions.append(ok,no);}
const del=safe('button','Obriši','btn danger');del.type='button';
del.onclick=async()=>{if(!confirm('Obrisati zahtjev „'+r.game_name+'” ('+r.name+')?'))return;const {error}=await db.from('event_requests').delete().eq('id',r.id);if(error)message(error.message,'error');else{message('Zahtjev obrisan.');load();}};
actions.append(del);row.append(actions);root.append(row);}}
document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>{sec.classList.toggle('hidden',b.dataset.tab!=='requests');if(b.dataset.tab==='requests')load();}));
})();
