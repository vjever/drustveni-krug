-- Nadimak clana: automatsko stvaranje i povezivanje clana pri registraciji te promjena nadimka.
-- Supabase > SQL Editor > New query > zalijepi sve > Run. Sigurno za ponovno pokretanje.
-- Preduvjet: povezivanje-clanova.sql (tablica member_accounts) mora vec biti pokrenut.

create or replace function public.my_nickname()
returns text
language sql stable security definer
set search_path = public
as $func$
  select m.name::text
  from public.member_accounts ma
  join public.members m on m.id = ma.member_id
  where ma.user_id = auth.uid()
  limit 1;
$func$;

create or replace function public.claim_my_member(p_nickname text)
returns text
language plpgsql security definer
set search_path = public
as $func$
declare
  uid uuid := auth.uid();
  nick text := regexp_replace(trim(coalesce(p_nickname, '')), '\s+', ' ', 'g');
  mid public.members.id%type;
  cur text;
begin
  if uid is null then raise exception 'NOT_LOGGED_IN'; end if;
  if length(nick) < 2 or length(nick) > 40 then raise exception 'BAD_NICKNAME'; end if;
  select ma.member_id::text into cur from public.member_accounts ma where ma.user_id = uid;
  if cur is not null then return cur; end if;
  select m.id into mid from public.members m where lower(trim(m.name::text)) = lower(nick) limit 1;
  if found then raise exception 'NICKNAME_TAKEN'; end if;
  insert into public.members (name) values (nick) returning id into mid;
  insert into public.member_accounts (member_id, user_id) values (mid, uid);
  return mid::text;
end
$func$;

create or replace function public.update_my_nickname(p_nickname text)
returns text
language plpgsql security definer
set search_path = public
as $func$
declare
  uid uuid := auth.uid();
  nick text := regexp_replace(trim(coalesce(p_nickname, '')), '\s+', ' ', 'g');
  mid public.members.id%type;
begin
  if uid is null then raise exception 'NOT_LOGGED_IN'; end if;
  if length(nick) < 2 or length(nick) > 40 then raise exception 'BAD_NICKNAME'; end if;
  select ma.member_id into mid from public.member_accounts ma where ma.user_id = uid;
  if mid is null then raise exception 'NO_MEMBER'; end if;
  if exists (select 1 from public.members m where lower(trim(m.name::text)) = lower(nick) and m.id <> mid) then
    raise exception 'NICKNAME_TAKEN';
  end if;
  update public.members set name = nick where id = mid;
  return nick;
end
$func$;

revoke all on function public.my_nickname() from public, anon;
revoke all on function public.claim_my_member(text) from public, anon;
revoke all on function public.update_my_nickname(text) from public, anon;
grant execute on function public.my_nickname() to authenticated;
grant execute on function public.claim_my_member(text) to authenticated;
grant execute on function public.update_my_nickname(text) to authenticated;
