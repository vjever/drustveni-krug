"use strict";
(()=>{
const $=id=>document.getElementById(id);
const sel=$('event-repeat'),wrap=$('event-repeat-until-wrap'),until=$('event-repeat-until'),form=$('event-form'),section=$('events-section');
if(!sel||!wrap||!until||!form||!section)return;
sel.addEventListener('change',()=>{const on=sel.value!=='none';wrap.classList.toggle('hidden',!on);until.required=on;});
form.addEventListener('reset',()=>setTimeout(()=>{wrap.classList.add('hidden');until.required=false;},0));
const fmt=d=>d.toISOString().slice(0,10);
function dates(start,end,mode){
const [y,m,d]=start.split('-').map(Number),last=new Date(end+'T12:00:00Z'),out=[];
for(let k=0;k<200;k++){
let dt;
if(mode==='month'){const tm=m-1+k,dim=new Date(Date.UTC(y,tm+1,0)).getUTCDate();dt=new Date(Date.UTC(y,tm,Math.min(d,dim),12));}
else dt=new Date(Date.UTC(y,m-1,d+k*Number(mode),12));
if(dt>last)break;out.push(fmt(dt));}
return out;
}
section.addEventListener('submit',async e=>{
if(e.target!==form)return;
if(val('event-id')||sel.value==='none')return;
e.preventDefault();e.stopPropagation();
const start=$('event-date').value,end=until.value;
if(!end||end<start){message('Datum "Ponavljaj do" mora biti isti kao prvi datum ili poslije njega.','error');return;}
const list=dates(start,end,sel.value);
if(list.length<2){message('U odabranom razdoblju stane samo jedan termin. Produlji datum "Ponavljaj do".','error');return;}
if(list.length>52){message('Najviše 52 termina odjednom ('+list.length+' je previše). Skrati razdoblje.','error');return;}
const X=window.dkEventExtras,priv=X?X.isPrivate():false;
const title=val('event-title'),time=$('event-time').value,location=val('event-location');
const {data:existing,error:checkError}=await db.from('events').select('title,event_date,event_time,location').gte('event_date',list[0]).lte('event_date',list[list.length-1]);
if(checkError){message('Ne mogu provjeriti postojeće događaje: '+checkError.message,'error');return;}
const key=(d,t,l)=>[d,String(t||'').slice(0,5),String(l||'').trim().toLocaleLowerCase('hr')].join('|');
const seen=new Set((existing||[]).filter(x=>x.title===title).map(x=>key(x.event_date,x.event_time,x.location)));
const skipped=list.filter(d=>seen.has(key(d,time,location)));
const fresh=list.filter(d=>!seen.has(key(d,time,location)));
const lines=['Pregled ponavljanja: '+title,'','Termini za kreiranje:'];
if(fresh.length)lines.push(...fresh.map(d=>'• '+d+' · '+time));
else lines.push('Nema novih termina.');
if(skipped.length)lines.push('','Preskočit će se već postojeći termini:',...skipped.map(d=>'• '+d+' · '+time));
lines.push('','Kreirati '+fresh.length+' novih događaja?');
if(!confirm(lines.join('\n')))return;
if(!fresh.length){message('Svi odabrani termini već postoje. Nije kreiran nijedan novi događaj.','error');return;}
const rnd=Date.now().toString(36);
const rows=fresh.map((d,i)=>({id:'event-'+rnd+'-'+i+'-'+Math.random().toString(36).slice(2,6),title,event_date:d,event_time:time,location,description:val('event-description'),contact:val('event-contact')||'gordan.belas@gmail.com',capacity:(!priv&&$('event-capacity').value)?Number($('event-capacity').value):null,is_private:priv}));
const {error}=await db.from('events').insert(rows);
if(error)message('Nije spremljeno: '+error.message,'error');
else{const extra=X?await X.after(rows.map(r=>r.id)):'';message('Kreirano događaja: '+rows.length+'. Preskočeno postojećih termina: '+skipped.length+'.'+extra);resetEvent();loadEvents();}
},true);
})();
