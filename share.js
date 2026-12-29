"use strict";
(function(){
 const root=document.getElementById('event-list');if(!root)return;
 const css=document.createElement('style');
 css.textContent='.sh-wrap{display:inline-block;margin:12px 0 0 8px;position:relative}.sh-menu{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.sh-menu[hidden]{display:none}.sh-menu a,.sh-menu button{font:inherit;font-size:.9rem;padding:7px 11px;border-radius:8px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.06);color:inherit;text-decoration:none;cursor:pointer}.sh-menu a:hover,.sh-menu button:hover{background:rgba(255,255,255,.14)}.event:target{outline:2px solid #7c5ce6}';
 document.head.append(css);
 const slug=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 function enhance(card){
  if(card.dataset.shared)return;
  const cal=card.querySelector('.ev-cal');if(!cal||card.dataset.private==='true')return;
  card.dataset.shared='1';
  const t=card.querySelector('time'),h=card.querySelector('h2');
  const title=h?h.textContent:'Događaj';
  const when=t?t.textContent:'';
  const locP=[...card.querySelectorAll('p')].find(p=>p.textContent.startsWith('Lokacija:'));
  const id='d-'+slug((t&&t.dateTime||'')+'-'+title);
  card.id=id;
  const url=card.dataset.eventId?'https://caehyhsqthygcsnuoeiy.supabase.co/functions/v1/event-share?id='+encodeURIComponent(card.dataset.eventId):location.origin+location.pathname+'#'+id;
  const text=title+'\n'+when+(locP?'\n'+locP.textContent:'')+'\nDruštveni krug';
  const full=text+'\n'+url;
  const wrap=document.createElement('div');wrap.className='sh-wrap';
  const btn=document.createElement('button');btn.type='button';btn.className='btn secondary';btn.textContent='🔗 Podijeli';
  const menu=document.createElement('div');menu.className='sh-menu';menu.hidden=true;
  const link=(label,href)=>{const a=document.createElement('a');a.textContent=label;a.href=href;a.target='_blank';a.rel='noopener noreferrer';menu.append(a)};
  link('WhatsApp','https://wa.me/?text='+encodeURIComponent(full));
  link('Viber','viber://forward?text='+encodeURIComponent(full));
  link('Telegram','https://t.me/share/url?url='+encodeURIComponent(url)+'&text='+encodeURIComponent(text));
  link('Facebook','https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(url));
  link('E-mail','mailto:?subject='+encodeURIComponent(title)+'&body='+encodeURIComponent(full));
  const copy=document.createElement('button');copy.type='button';copy.textContent='Kopiraj link';
  copy.onclick=async()=>{
   try{await navigator.clipboard.writeText(url)}catch{const i=document.createElement('input');i.value=url;document.body.append(i);i.select();document.execCommand('copy');i.remove()}
   copy.textContent='Kopirano ✓';setTimeout(()=>copy.textContent='Kopiraj link',2000);
  };
  menu.append(copy);
  const coarse=window.matchMedia&&matchMedia('(pointer:coarse)').matches;
  btn.onclick=async()=>{
   if(coarse&&navigator.share){try{await navigator.share({title,text,url});return}catch(e){if(e&&e.name==='AbortError')return}}
   menu.hidden=!menu.hidden;
  };
  wrap.append(btn);cal.append(wrap,menu);
 }
 function scan(){root.querySelectorAll('article.event').forEach(enhance);
  if(location.hash&&!scan.done){const el=document.getElementById(decodeURIComponent(location.hash.slice(1)));if(el){scan.done=1;el.scrollIntoView({block:'center'})}}}
 new MutationObserver(scan).observe(root,{childList:true,subtree:true});
 scan();
})();
