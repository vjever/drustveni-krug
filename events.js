"use strict";
(async function(){
 const root=document.getElementById('event-list');
 const errorBox=document.getElementById('event-error');
 function el(tag,text){const n=document.createElement(tag);n.textContent=text;return n;}
 const css=document.createElement('style');
 css.textContent='.su-box{margin-top:14px;padding-top:14px;border-top:1px solid rgba(255,255,255,.12)}.su-seats{margin:0 0 10px;font-size:.95rem;opacity:.85}.su-form{display:grid;gap:10px;margin-top:12px}.su-form label{display:grid;gap:4px;font-size:.9rem}.su-form input,.su-form textarea,.su-form select{font:inherit;padding:9px 10px;border-radius:8px;border:1px solid rgba(255,255,255,.25);background:rgba(0,0,0,.25);color:inherit;max-width:100%}.su-hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}.su-msg{margin:10px 0 0;padding:10px 12px;border-radius:8px;overflow-wrap:anywhere}.su-ok{background:rgba(60,160,100,.2)}.su-err{background:#49232d;color:#ffd4d4}.su-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;align-items:center}.su-actions select{width:auto;margin:0}.su-actions .btn{margin:0}.su-code{font-family:monospace;user-select:all}.ev-cal{margin-top:12px}.su-names{margin:0 0 10px;font-size:.9rem;opacity:.8}.vt-box{margin-top:14px;padding-top:14px;border-top:1px solid rgba(255,255,255,.12)}.vt-box h3{margin:0 0 10px;font-size:1rem}.vt-row{margin:0 0 12px}.vt-top{display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap}.vt-top .btn{margin:0;padding:6px 12px;font-size:.85rem}.vt-bar{height:6px;border-radius:4px;background:rgba(255,255,255,.12);margin-top:6px;overflow:hidden}.vt-bar i{display:block;height:100%;background:#a78bfa}';
 document.head.append(css);
 const pad=n=>String(n).padStart(2,'0');
 const icsEsc=s=>String(s||'').replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');
 function downloadIcs(ev){
  const [y,m,d]=ev.event_date.split('-').map(Number);
  const [hh,mm]=String(ev.event_time).slice(0,5).split(':').map(Number);
  const start=new Date(y,m-1,d,hh,mm),end=new Date(start.getTime()+2*3600*1000);
  const f=t=>t.getFullYear()+pad(t.getMonth()+1)+pad(t.getDate())+'T'+pad(t.getHours())+pad(t.getMinutes())+'00';
  const now=new Date();
  const stamp=now.getUTCFullYear()+pad(now.getUTCMonth()+1)+pad(now.getUTCDate())+'T'+pad(now.getUTCHours())+pad(now.getUTCMinutes())+pad(now.getUTCSeconds())+'Z';
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Drustveni krug//Dogadaji//HR','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+ev.id+'@drustveni-krug','DTSTAMP:'+stamp,'DTSTART:'+f(start),'DTEND:'+f(end),'SUMMARY:'+icsEsc(ev.title),'DESCRIPTION:'+icsEsc(ev.description),'LOCATION:'+icsEsc(ev.location),'END:VEVENT','END:VCALENDAR'];
  const blob=new Blob([lines.join('\r\n')+'\r\n'],{type:'text/calendar;charset=utf-8'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=(String(ev.title).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'dogadaj')+'.ics';
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
 }
 root.textContent='Učitavanje događaja…';
 try {
  const base=String(window.SUPABASE_URL||'').trim().replace(/\/+$/,'');
  const key=String(window.SUPABASE_PUBLISHABLE_KEY||'').trim();
  if(!base||!key||base.includes('PASTE_')||key.includes('PASTE_'))throw new Error('Nedostaje Project URL ili Publishable key u supabase-config.js.');
  const url=new URL(base);
  if(url.pathname!=='/'&&url.pathname!=='')throw new Error('Project URL mora biti osnovni URL bez /rest/v1 ili /auth/v1.');
  const H={apikey:key,Accept:'application/json'};
  const endpoint=base+'/rest/v1/events?select=*&order=event_date.asc,event_time.asc';
  const response=await fetch(endpoint,{headers:H,cache:'no-store',signal:AbortSignal.timeout(20000)});
  const body=await response.text();let data;
  try{data=JSON.parse(body);}catch{throw new Error('Poslužitelj nije vratio JSON (HTTP '+response.status+').');}
  if(!response.ok)throw new Error('HTTP '+response.status+': '+(data.message||data.error||body));
  if(!Array.isArray(data))throw new Error('Neočekivan oblik podataka iz tablice events.');

  const rpc=async(name,args)=>{
   const r=await fetch(base+'/rest/v1/rpc/'+name,{method:'POST',headers:{...H,'Content-Type':'application/json'},body:JSON.stringify(args||{}),signal:AbortSignal.timeout(20000)});
   const t=await r.text();let j=null;try{j=JSON.parse(t)}catch{}
   if(!r.ok)throw new Error((j&&j.message)||('HTTP '+r.status));
   return j;
  };
  let counts={};
  const loadCounts=async()=>{try{const n={};(await rpc('event_signup_counts')).forEach(c=>{n[c.event_id]=Number(c.taken)||0});counts=n}catch(e){console.warn('Brojači prijava nedostupni:',e)}};
  await loadCounts();
  let names={};
  const loadNames=async()=>{try{const n={};(await rpc('event_signup_names')).forEach(r=>{(n[r.event_id]=n[r.event_id]||[]).push(r)});names=n}catch(e){console.warn('Imena prijavljenih nedostupna:',e)}};
  await loadNames();
  let votes={},myVotes={};
  const loadVotes=async()=>{try{const v={};(await rpc('event_vote_counts')).forEach(r=>{(v[r.event_id]=v[r.event_id]||[]).push(r)});votes=v}catch(e){console.warn('Glasanje nedostupno:',e)}};
  const loadMyVotes=async()=>{try{const s=window.dkSb;if(!s||!window.DKUser){myVotes={};return;}const {data:rows,error}=await s.rpc('my_event_votes');if(error)throw error;const m={};(rows||[]).forEach(r=>{m[r.event_id]=r.game_id});myVotes=m;}catch(e){myVotes={};}};
  const reloadVotes=async()=>{await loadVotes();await loadMyVotes();};
  await loadVotes();
  const gl=n=>n+' '+(n%10===1&&n%100!==11?'glas':(n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?'glasa':'glasova'));
  const VERR={VOTING_CLOSED:'Glasanje je zatvoreno.',NOT_SIGNED:'Glasati mogu samo osobe prijavljene na ovaj događaj.',NOT_LOGGED_IN:'Prijavi se za glasanje.',EVENT_PAST:'Događaj je već prošao.',NO_OPTION:'Ta igra nije u ponudi.'};
  const voteErr=m=>{for(const k in VERR)if(String(m).includes(k))return VERR[k];return 'Glasanje nije uspjelo. Pokušaj ponovno.'};
  const store={get(){try{return JSON.parse(localStorage.getItem('dk_signups')||'{}')}catch{return {}}},set(v){try{localStorage.setItem('dk_signups',JSON.stringify(v))}catch{}}};
  let mySign=null;
  const loadMine=async()=>{
   try{
    const s=window.dkSb;if(!s||!window.DKUser){mySign=null;return;}
    const {data:rows,error}=await s.rpc('my_event_signups');
    if(error)throw error;
    mySign=new Map((rows||[]).map(r=>[String(r.event_id),Number(r.party_size)||1]));
   }catch(e){mySign=null;}
  };
  let cloud={};
  const loadCloud=async()=>{
   try{
    const s=window.dkSb;if(!s||!window.DKUser){cloud={};return;}
    const {data:ses}=await s.auth.getSession();
    const m=ses.session&&ses.session.user&&ses.session.user.user_metadata;
    cloud=(m&&m.dk_signups)||{};
   }catch{cloud={};}
  };
  const saveCloud=async c=>{
   const s=window.dkSb;if(!s||!window.DKUser)return;
   const ids=new Set(data.map(e=>String(e.id))),out={};
   for(const k in c)if(ids.has(k))out[k]=c[k];
   try{const {error}=await s.auth.updateUser({data:{dk_signups:out}});if(!error)cloud=out;else console.warn('Sinkronizacija prijava nije uspjela:',error);}
   catch(e){console.warn('Sinkronizacija prijava nije uspjela:',e);}
  };
  const syncUp=async()=>{
   if(mySign)return;
   const me=window.DKUser;if(!me)return;
   const loc=store.get(),add={},pre=String(me.email||'').split('@')[0].toLowerCase();
   for(const k in loc){
    const e=loc[k];if(!e||!e.token||cloud[k])continue;
    const nm=String(e.name||'').toLowerCase();
    if(e.acct===me.id||(e.acct===undefined&&(nm===String(me.name).toLowerCase()||nm===pre)))add[k]={token:e.token,name:e.name,size:e.size};
   }
   if(Object.keys(add).length)await saveCloud({...cloud,...add});
  };
  const dropCloud=async id=>{if(!cloud[id])return;const c={...cloud};delete c[id];await saveCloud(c);};
  const shortName=full=>{const p=String(full||'').trim().split(/\s+/);return p[0]+(p[1]?' '+p[1][0].toUpperCase()+'.':'');};
  const ERR={EVENT_FULL:'Nema dovoljno slobodnih mjesta za traženi broj osoba.',EVENT_PAST:'Događaj je već prošao.',ALREADY_SIGNED:'S ovim kontaktom već postoji prijava za ovaj događaj.',EVENT_NOT_FOUND:'Događaj nije pronađen.'};
  const human=m=>{for(const k in ERR)if(String(m).includes(k))return ERR[k];return 'Prijava nije uspjela. Pokušaj ponovno.'};
  const otherDevice='Prijava je napravljena na drugom uređaju pa je ovdje još ne mogu otkazati. Otvori stranicu Događaji prijavljen/a na tom uređaju jednom (osvježi stranicu) i prijava će se povezati s tvojim računom. Nakon toga je možeš otkazati s bilo kojeg uređaja.';

  root.replaceChildren();
  const pastRoot=document.createElement('div');pastRoot.className='grid';pastRoot.hidden=true;pastRoot.style.marginTop='24px';
  const renders=[];
  const refresh=async()=>{await loadCloud();await loadMine();await loadMyVotes();await syncUp();};
  window.addEventListener('dk-auth',async()=>{await refresh();renders.forEach(f=>f());});
  if(!data.length){root.append(el('p','Trenutačno nema javno dostupnih događaja.'));return;}
  await refresh();
  for(const event of data){
   const card=el('article','');card.className='card event';card.dataset.eventId=String(event.id);card.dataset.private=String(!!event.is_private);
   const stamp=el('time','');stamp.className='date';
   const date=new Date(event.event_date+'T12:00:00');
   stamp.textContent=date.toLocaleDateString('hr-HR',{weekday:'long',day:'numeric',month:'long',year:'numeric'})+' · '+String(event.event_time).slice(0,5);
   stamp.dateTime=event.event_date+'T'+String(event.event_time).slice(0,5);
   const description=el('p',event.description||'');description.style.whiteSpace='pre-line';
   card.append(stamp,el('h2',event.title),description,el('p','Lokacija: '+event.location));
   if(event.contact){const mail=el('a',event.contact);mail.href='mailto:'+encodeURIComponent(event.contact)+'?subject='+encodeURIComponent(event.title);card.append(mail);}

   const past=new Date(event.event_date+'T'+String(event.event_time).slice(0,5)+':00')<new Date();
   if(!past){
    const calWrap=document.createElement('div');calWrap.className='ev-cal';
    const cal=el('button','📅 Dodaj u kalendar');cal.type='button';cal.className='btn secondary';
    cal.onclick=()=>downloadIcs(event);calWrap.append(cal);card.append(calWrap);
    if(event.is_private){const pv=el('p','🔒 Privatni događaj – prijave nisu potrebne.');pv.className='su-seats';pv.style.marginTop='12px';card.append(pv);root.append(card);continue;}
    const vbox=document.createElement('div');vbox.className='vt-box';card.append(vbox);
    const renderVote=()=>{
     vbox.replaceChildren();
     const opts=votes[event.id];
     if(!opts||!opts.length){vbox.hidden=true;return;}
     vbox.hidden=false;
     const closed=!!opts[0].voting_closed;
     const me=window.DKUser;
     const signed=!!(me&&mySign&&mySign.has(String(event.id)));
     const mine=myVotes[event.id];
     const total=opts.reduce((s,o)=>s+(Number(o.votes)||0),0);
     vbox.append(el('h3',closed?'Odabrana igra':'Glasaj za igru'));
     opts.forEach(o=>{
      const n=Number(o.votes)||0;
      const row=document.createElement('div');row.className='vt-row';
      const top=document.createElement('div');top.className='vt-top';
      top.append(el('span',(o.is_winner?'🏆 ':'')+o.game_name+' · '+gl(n)));
      if(!closed){
       const b=el('button',mine===o.game_id?'✓ Tvoj glas':'Glasaj');b.type='button';b.className='btn'+(mine===o.game_id?'':' secondary');b.disabled=!signed;
       b.onclick=async()=>{
        b.disabled=true;
        try{const {error}=await window.dkSb.rpc('vote_for_game',{p_event_id:String(event.id),p_game_id:o.game_id});if(error)throw error;await reloadVotes();renderVote();}
        catch(e){b.disabled=false;vbox.append(Object.assign(el('p',voteErr(e.message)),{className:'su-msg su-err'}));}
       };
       top.append(b);
      }
      const bar=document.createElement('div');bar.className='vt-bar';
      const fill=document.createElement('i');fill.style.width=(total?Math.round(n/total*100):0)+'%';bar.append(fill);
      row.append(top,bar);vbox.append(row);
     });
     if(!closed){
      const hint=el('p',!me?'Prijavi se i prijavi na događaj da bi mogao/la glasati.':(!signed?'Glasati mogu samo osobe prijavljene na ovaj događaj.':'Glas možeš promijeniti dok glasanje traje.'));
      hint.className='su-seats';vbox.append(hint);
     }
    };
    const box=document.createElement('div');box.className='su-box';card.append(box);
    const cap=event.capacity?Number(event.capacity):null;
    const cancelByCode=()=>{
     const d=document.createElement('details');d.style.marginTop='10px';
     d.append(el('summary','Imam kod za otkazivanje'));
     const inp=Object.assign(document.createElement('input'),{placeholder:'kod za otkazivanje',style:'margin:8px 8px 0 0'});
     const b=el('button','Otkaži');b.type='button';b.className='btn secondary';
     const o=document.createElement('div');
     b.onclick=async()=>{
      try{const ok=await rpc('cancel_signup',{p_token:inp.value.trim()});
       if(ok){const s=store.get();delete s[event.id];store.set(s);await loadCounts();await loadNames();await reloadVotes();render();}
       else{o.className='su-msg su-err';o.textContent='Kod nije pronađen.'}}
      catch{o.className='su-msg su-err';o.textContent='Otkazivanje nije uspjelo.'}
     };
     d.append(inp,b,o);return d;
    };
    const render=()=>{
     box.replaceChildren();
     renderVote();
     const taken=counts[event.id]||0;
     const left=cap?Math.max(cap-taken,0):null;
     const seats=el('p',cap?('Slobodno mjesta: '+left+' / '+cap):('Prijavljeno osoba: '+taken));seats.className='su-seats';box.append(seats);
     const nl=names[event.id];
     if(nl&&nl.length){const np=el('p',nl.map(n=>n.short_name+(Number(n.party_size)>1?' (+'+(Number(n.party_size)-1)+')':'')).join(', '));np.className='su-names';box.append(np);}
     const me=window.DKUser;
     const server=!!(me&&mySign);
     if(server){
      if(mySign.has(String(event.id))){
       const m1=el('div','Prijavljen/a si kao '+me.name+'.');m1.className='su-msg su-ok';box.append(m1);
       const act=document.createElement('div');act.className='su-actions';
       const cancel=el('button','Otkaži prijavu');cancel.type='button';cancel.className='btn secondary';
       cancel.onclick=async()=>{
        if(!confirm('Otkazati prijavu?'))return;
        cancel.disabled=true;
        try{
         const {data:ok,error}=await window.dkSb.rpc('cancel_my_signup',{p_event_id:String(event.id)});
         if(error)throw error;
         if(!ok)throw new Error('Prijava nije pronađena.');
         mySign.delete(String(event.id));
         const s=store.get();delete s[event.id];store.set(s);
         await dropCloud(event.id);await loadCounts();await loadNames();await reloadVotes();render();
        }catch(e){cancel.disabled=false;m1.append(el('p','Otkazivanje nije uspjelo. Pokušaj ponovno.'));}
       };
       act.append(cancel);box.append(act);
       return;
      }
      const s0=store.get();if(s0[event.id]){delete s0[event.id];store.set(s0);}
      if(nl&&nl.some(n=>String(n.short_name).toLowerCase()===shortName(me.name).toLowerCase())){
       box.append(Object.assign(el('div','Tvoje je ime već na popisu prijavljenih, ali je prijava upisana s drugim kontaktom pa je ne mogu otkazati ovdje. Javi se administratoru.'),{className:'su-msg su-ok'}));
       return;
      }
     }else{
      const mine=store.get()[event.id]||(window.DKUser&&cloud[event.id])||null;
      const msg=document.createElement('div');
      if(mine){
       msg.className='su-msg su-ok';
       if(window.DKUser){msg.append(el('span','Prijavljen/a si kao '+mine.name+'.'));}
       else{msg.append(el('span','Prijavljen/a si kao '+mine.name+'. Kod za otkazivanje: '));
        msg.append(Object.assign(el('span',mine.token),{className:'su-code'}));}
       box.append(msg);
       const act=document.createElement('div');act.className='su-actions';
       const cancel=el('button','Otkaži prijavu');cancel.type='button';cancel.className='btn secondary';
       cancel.onclick=async()=>{
        if(!confirm('Otkazati prijavu?'))return;
        cancel.disabled=true;
        try{await rpc('cancel_signup',{p_token:mine.token});const s=store.get();delete s[event.id];store.set(s);await dropCloud(event.id);await loadCounts();await loadNames();await reloadVotes();render();}
        catch(e){cancel.disabled=false;msg.append(el('p','Otkazivanje nije uspjelo.'))}
       };
       act.append(cancel);box.append(act);
       return;
      }
      if(me&&nl&&nl.some(n=>String(n.short_name).toLowerCase()===shortName(me.name).toLowerCase())){
       const who=el('p','Već si prijavljen/a na ovaj događaj ('+shortName(me.name)+').');who.className='su-seats';box.append(who);
       box.append(Object.assign(el('div',otherDevice),{className:'su-msg su-ok'}));
       return;
      }
     }
     if(cap&&left<=0){box.append(Object.assign(el('p','Sva mjesta su popunjena.'),{className:'su-msg su-err'}));
      if(!window.DKUser)box.append(cancelByCode());return;}
     if(me){
      const who=el('p','Prijavljen/a kao '+me.name);who.className='su-seats';box.append(who);
      const row=document.createElement('div');row.className='su-actions';
      const sz1=document.createElement('select');sz1.setAttribute('aria-label','Broj osoba');
      const mx=cap?Math.min(6,left):6;
      for(let i=1;i<=mx;i++)sz1.append(Object.assign(el('option',i===1?'1 osoba':(i<5?i+' osobe':i+' osoba')),{value:i}));
      const one=el('button','Prijavi se');one.type='button';one.className='btn';
      const o2=document.createElement('div');
      one.onclick=async()=>{
       one.disabled=true;o2.replaceChildren();
       try{
        const n=Number(sz1.value);
        const token=await rpc('signup_for_event',{p_event_id:event.id,p_name:me.name,p_party_size:n,p_contact:me.email,p_note:null});
        const s=store.get();s[event.id]={token,name:me.name,size:n,acct:me.id};store.set(s);
        if(mySign)mySign.set(String(event.id),n);
        await loadCounts();await loadNames();
        await syncUp();
        render();
       }catch(e){
        if(String(e.message).includes('ALREADY_SIGNED')){
         await loadMine();
         if(mySign&&mySign.has(String(event.id))){await loadCounts();await loadNames();render();return;}
         row.remove();who.textContent='Već si prijavljen/a na ovaj događaj.';
         o2.className='su-msg su-ok';o2.textContent=mySign?'Tvoje je ime već na popisu prijavljenih, ali je prijava upisana s drugim kontaktom pa je ne mogu otkazati ovdje. Javi se administratoru.':otherDevice;
         return;
        }
        one.disabled=false;o2.className='su-msg su-err';o2.textContent=human(e.message)
       }
      };
      row.append(sz1,one);box.append(row,o2);
      return;
     }
     const open=el('button','Prijavi se');open.type='button';open.className='btn';
     const form=document.createElement('form');form.className='su-form';form.hidden=true;
     const mk=(label,input)=>{const l=document.createElement('label');l.append(el('span',label),input);return l};
     const nm=Object.assign(document.createElement('input'),{required:true,maxLength:80,minLength:2,autocomplete:'name'});
     const sz=document.createElement('select');const maxSz=cap?Math.min(6,left):6;for(let i=1;i<=maxSz;i++)sz.append(Object.assign(el('option',String(i)),{value:i}));
     const ct=Object.assign(document.createElement('input'),{required:true,maxLength:120,minLength:3,placeholder:'e-mail ili telefon'});
     const nt=Object.assign(document.createElement('textarea'),{maxLength:300,rows:2});
     const hp=Object.assign(document.createElement('input'),{tabIndex:-1,autocomplete:'off',name:'website'});
     const hpw=document.createElement('div');hpw.className='su-hp';hpw.append(hp);
     const go=el('button','Pošalji prijavu');go.className='btn';
     form.append(mk('Ime i prezime',nm),mk('Broj osoba',sz),mk('Kontakt',ct),mk('Napomena (neobavezno)',nt),hpw,go);
     const out=document.createElement('div');
     open.onclick=()=>{form.hidden=!form.hidden;if(!form.hidden)nm.focus()};
     form.onsubmit=async e2=>{
      e2.preventDefault();if(hp.value)return;
      go.disabled=true;out.replaceChildren();
      try{
       const token=await rpc('signup_for_event',{p_event_id:event.id,p_name:nm.value,p_party_size:Number(sz.value),p_contact:ct.value,p_note:nt.value||null});
       const s=store.get();s[event.id]={token,name:nm.value.trim(),size:Number(sz.value)};store.set(s);
       await loadCounts();await loadNames();
       render();
      }catch(e){go.disabled=false;out.className='su-msg su-err';out.textContent=human(e.message)}
     };
     box.append(open,form,out,cancelByCode());
    };
    render();
    renders.push(render);
   }
   if(past)pastRoot.prepend(card);else root.append(card);
  }
  if(pastRoot.children.length){
   const wrap=document.createElement('div');wrap.style.cssText='margin:24px 0 0;text-align:center';
   const tg=el('button','');tg.type='button';tg.className='btn secondary';
   const lbl=()=>(pastRoot.hidden?'Prikaži prijašnje događaje':'Sakrij prijašnje događaje')+' ('+pastRoot.children.length+')';
   tg.textContent=lbl();
   tg.onclick=()=>{pastRoot.hidden=!pastRoot.hidden;tg.textContent=lbl();};
   wrap.append(tg);root.after(wrap,pastRoot);
  }
 }catch(error){
  root.replaceChildren();errorBox.hidden=false;
  const message=error.name==='TimeoutError'?'Veza sa Supabaseom nije odgovorila unutar 20 sekundi.':error.message;
  errorBox.textContent='Događaji se nisu mogli učitati. '+message;
  console.error('Učitavanje javnih događaja:',error);
 }
})();
