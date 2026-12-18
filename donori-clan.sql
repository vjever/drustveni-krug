-- Donori: poveznica s clanom udruge. Pokreni u Supabase SQL Editoru NAKON donori.sql i donori-vrste.sql. Sigurno za ponovno pokretanje.

do $$
declare t text;
begin
  select format_type(atttypid, atttypmod) into t
    from pg_attribute
   where attrelid = 'public.members'::regclass and attname = 'id' and not attisdropped;
  if not exists (
    select 1 from information_schema.columns
     where table_schema = 'public' and table_name = 'donors' and column_name = 'member_id'
  ) then
    execute format('alter table public.donors add column member_id %s references public.members(id) on delete set null', t);
  end if;
end $$;

create index if not exists donors_member_id_idx on public.donors (member_id);
