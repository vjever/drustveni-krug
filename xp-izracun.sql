-- Novi izracun XP-a: trajanje partije i napredak (kooperativni poraz).
-- Supabase > SQL Editor > New query > zalijepi sve > Run. Sigurno za ponovno pokretanje.

alter table public.matches add column if not exists duration_min integer;
alter table public.matches add column if not exists progress integer;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'matches_duration_min_chk') then
    alter table public.matches add constraint matches_duration_min_chk check (duration_min is null or duration_min between 5 and 1440);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'matches_progress_chk') then
    alter table public.matches add constraint matches_progress_chk check (progress is null or progress between 0 and 100);
  end if;
end $$;

create or replace function public.set_match_extras(p_match_id text, p_duration_min integer, p_progress integer)
returns void
language plpgsql security definer
set search_path = public
as $$
begin
  if coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then
    raise exception 'FORBIDDEN';
  end if;
  update public.matches set duration_min = p_duration_min, progress = p_progress where id::text = p_match_id;
end $$;
revoke all on function public.set_match_extras(text, integer, integer) from public, anon;
grant execute on function public.set_match_extras(text, integer, integer) to authenticated;
