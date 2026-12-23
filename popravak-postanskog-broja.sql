-- Ispravak postanskog broja u vec spremljenim dogadajima. Pokreni u Supabase SQL Editoru. Sigurno za ponovno pokretanje.
update public.events
set location = replace(location, '21000 Trogir', '21220 Trogir')
where location like '%21000 Trogir%';
