-- Donori: puno ime i prezime za javni prikaz. Pokreni u Supabase SQL Editoru NAKON donori-clan.sql. Sigurno za ponovno pokretanje.

alter table public.donors add column if not exists full_name text;

alter table public.donors drop constraint if exists donors_full_name_check;
alter table public.donors add constraint donors_full_name_check check (full_name is null or char_length(trim(full_name)) between 1 and 120);
