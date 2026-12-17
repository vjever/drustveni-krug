-- Povijest razgovora za privatne poruke. Pokreni nakon poruke.sql.
-- Supabase > SQL Editor > New query > zalijepi sve > Run. Sigurno za ponovno pokretanje.

alter table public.member_messages add column if not exists deleted_by_sender boolean not null default false;

create or replace function public.my_conversations()
returns table (other_member text, last_body text, last_at timestamptz, last_from_me boolean, unread integer)
language sql stable security definer
set search_path = public
as $$
  with me as (select public._my_member_id() as id),
  v as (
    select case when m.from_member = (select id from me) then m.to_member else m.from_member end as other,
      m.body, m.created_at,
      (m.from_member = (select id from me)) as mine,
      (m.to_member = (select id from me) and m.read_at is null) as is_unread
    from public.member_messages m
    where auth.uid() is not null and (
      (m.to_member = (select id from me) and not m.deleted_by_recipient) or
      (m.from_member = (select id from me) and not m.deleted_by_sender))
  )
  select o.other, (array_agg(o.body order by o.created_at desc))[1], max(o.created_at),
    (array_agg(o.mine order by o.created_at desc))[1], (count(*) filter (where o.is_unread))::integer
  from v o group by o.other order by max(o.created_at) desc limit 100
$$;
revoke all on function public.my_conversations() from public, anon;
grant execute on function public.my_conversations() to authenticated;

create or replace function public.my_thread(p_other text)
returns table (id bigint, from_me boolean, body text, created_at timestamptz, read_at timestamptz)
language sql stable security definer
set search_path = public
as $$
  select t.id, t.from_me, t.body, t.created_at, t.read_at from (
    select m.id, (m.from_member = public._my_member_id()) as from_me, m.body, m.created_at, m.read_at
    from public.member_messages m
    where auth.uid() is not null and (
      (m.to_member = public._my_member_id() and m.from_member = p_other and not m.deleted_by_recipient) or
      (m.from_member = public._my_member_id() and m.to_member = p_other and not m.deleted_by_sender))
    order by m.created_at desc limit 200) t
  order by t.created_at asc
$$;
revoke all on function public.my_thread(text) from public, anon;
grant execute on function public.my_thread(text) to authenticated;

create or replace function public.mark_thread_read(p_other text)
returns void
language sql security definer
set search_path = public
as $$
  update public.member_messages set read_at = now()
  where to_member = public._my_member_id() and from_member = p_other and read_at is null and auth.uid() is not null
$$;
revoke all on function public.mark_thread_read(text) from public, anon;
grant execute on function public.mark_thread_read(text) to authenticated;

create or replace function public.delete_my_message(p_id bigint)
returns void
language plpgsql security definer
set search_path = public
as $$
declare me text := public._my_member_id();
begin
  if auth.uid() is null or me is null then return; end if;
  update public.member_messages set deleted_by_recipient = true where id = p_id and to_member = me;
  update public.member_messages set deleted_by_sender = true where id = p_id and from_member = me;
end $$;
revoke all on function public.delete_my_message(bigint) from public, anon;
grant execute on function public.delete_my_message(bigint) to authenticated;
