-- Prijave clanova vezane uz racun (e-mail): vidi i otkazi svoju prijavu s bilo kojeg uredaja.
-- Supabase > SQL Editor > New query > zalijepi sve > Run. Sigurno za ponovno pokretanje.
-- Ne mijenja tablice ni postojece funkcije; dodaje tri nove funkcije.

create or replace function public._signup_contact_col()
returns text
language sql stable security definer
set search_path = public, information_schema
as $$
  select column_name::text
  from information_schema.columns
  where table_schema = 'public' and table_name = 'event_signups'
    and column_name in ('contact','contact_info','contact_email','email')
  order by array_position(array['contact','contact_info','contact_email','email'], column_name::text)
  limit 1
$$;
revoke all on function public._signup_contact_col() from public, anon, authenticated;

create or replace function public.my_event_signups()
returns table (event_id text, party_size integer)
language plpgsql stable security definer
set search_path = public, auth
as $$
declare
  em text := lower(trim(coalesce(auth.jwt() ->> 'email', '')));
  col text;
begin
  if em = '' or not exists (select 1 from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null) then
    return;
  end if;
  col := public._signup_contact_col();
  if col is null then raise exception 'NO_CONTACT_COLUMN'; end if;
  return query execute format(
    'select s.event_id::text, s.party_size::integer from public.event_signups s where lower(trim(s.%I::text)) = $1', col)
    using em;
end $$;
revoke all on function public.my_event_signups() from public, anon;
grant execute on function public.my_event_signups() to authenticated;

create or replace function public.cancel_my_signup(p_event_id text)
returns boolean
language plpgsql security definer
set search_path = public, auth
as $$
declare
  em text := lower(trim(coalesce(auth.jwt() ->> 'email', '')));
  col text;
  n integer;
begin
  if em = '' or not exists (select 1 from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null) then
    return false;
  end if;
  col := public._signup_contact_col();
  if col is null then raise exception 'NO_CONTACT_COLUMN'; end if;
  execute format(
    'delete from public.event_signups s where s.event_id::text = $1 and lower(trim(s.%I::text)) = $2', col)
    using p_event_id, em;
  get diagnostics n = row_count;
  return n > 0;
end $$;
revoke all on function public.cancel_my_signup(text) from public, anon;
grant execute on function public.cancel_my_signup(text) to authenticated;
