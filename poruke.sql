-- Privatne poruke izmedju clanova (samo prijavljeni clanovi).
-- Supabase > SQL Editor > New query > zalijepi sve > Run. Sigurno za ponovno pokretanje.
-- Dodaje jednu novu tablicu i cetiri funkcije; ne mijenja postojece tablice.

create table if not exists public.member_messages (
  id bigint generated always as identity primary key,
  from_member text not null,
  to_member text not null,
  body text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  deleted_by_recipient boolean not null default false,
  check (from_member <> to_member),
  check (char_length(body) between 1 and 500)
);
create index if not exists member_messages_to_idx on public.member_messages (to_member, created_at desc);
alter table public.member_messages enable row level security;
revoke all on public.member_messages from public, anon, authenticated;

create or replace function public._my_member_id()
returns text
language sql stable security definer
set search_path = public
as $$
  select member_id::text from public.member_accounts where user_id = auth.uid() limit 1
$$;
revoke all on function public._my_member_id() from public, anon, authenticated;

create or replace function public.send_member_message(p_to text, p_body text)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  me text;
  b text := nullif(trim(coalesce(p_body, '')), '');
begin
  if auth.uid() is null then raise exception 'NOT_AUTHENTICATED'; end if;
  me := public._my_member_id();
  if me is null then raise exception 'NO_MEMBER'; end if;
  if me = p_to then raise exception 'SELF'; end if;
  if b is null then raise exception 'EMPTY'; end if;
  if char_length(b) > 500 then raise exception 'TOO_LONG'; end if;
  if not exists (select 1 from public.members m where m.id::text = p_to) then raise exception 'NO_RECIPIENT'; end if;
  if (select count(*) from public.member_messages where from_member = me and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'RATE_LIMIT';
  end if;
  insert into public.member_messages (from_member, to_member, body) values (me, p_to, b);
end $$;
revoke all on function public.send_member_message(text, text) from public, anon;
grant execute on function public.send_member_message(text, text) to authenticated;

create or replace function public.my_inbox()
returns table (id bigint, from_member text, body text, created_at timestamptz, read_at timestamptz)
language sql stable security definer
set search_path = public
as $$
  select m.id, m.from_member, m.body, m.created_at, m.read_at
  from public.member_messages m
  where m.to_member = public._my_member_id() and not m.deleted_by_recipient and auth.uid() is not null
  order by m.created_at desc
  limit 100
$$;
revoke all on function public.my_inbox() from public, anon;
grant execute on function public.my_inbox() to authenticated;

create or replace function public.mark_messages_read()
returns void
language sql security definer
set search_path = public
as $$
  update public.member_messages set read_at = now()
  where to_member = public._my_member_id() and read_at is null and auth.uid() is not null
$$;
revoke all on function public.mark_messages_read() from public, anon;
grant execute on function public.mark_messages_read() to authenticated;

create or replace function public.delete_my_message(p_id bigint)
returns void
language sql security definer
set search_path = public
as $$
  update public.member_messages set deleted_by_recipient = true
  where id = p_id and to_member = public._my_member_id() and auth.uid() is not null
$$;
revoke all on function public.delete_my_message(bigint) from public, anon;
grant execute on function public.delete_my_message(bigint) to authenticated;
