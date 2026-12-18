-- Kooperativni ishod "Nastavljamo" (partija nije zavrsena, nosi 0 XP).
-- Supabase > SQL Editor > New query > zalijepi sve > Run. Sigurno za ponovno pokretanje.

do $$
declare
  c record;
  t record;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.matches'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%outcome%'
  loop
    execute format('alter table public.matches drop constraint %I', c.conname);
  end loop;

  select data_type, udt_name into t
  from information_schema.columns
  where table_schema = 'public' and table_name = 'matches' and column_name = 'outcome';

  if t.data_type = 'USER-DEFINED' then
    execute format('alter type public.%I add value if not exists %L', t.udt_name, 'continue');
  else
    alter table public.matches add constraint matches_outcome_chk
      check (outcome is null or outcome in ('win', 'loss', 'continue'));
  end if;
end $$;

create or replace function public.set_match_outcome(p_match_id text, p_outcome text)
returns void
language plpgsql security definer
set search_path = public
as $$
begin
  if coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then
    raise exception 'FORBIDDEN';
  end if;
  if p_outcome not in ('win', 'loss', 'continue') then
    raise exception 'BAD_OUTCOME';
  end if;
  execute format('update public.matches set outcome = %L where id::text = %L and mode = %L', p_outcome, p_match_id, 'cooperative');
end $$;
revoke all on function public.set_match_outcome(text, text) from public, anon;
grant execute on function public.set_match_outcome(text, text) to authenticated;
