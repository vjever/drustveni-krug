-- Sigurnosne dorade za produkcijski Supabase projekt.
-- Primijenjeno na produkciju 2026-12-29; sigurno za ponovno pokretanje.
-- Zadržava javni prikaz skraćenih imena na JAVNIM događajima.
-- Privatni događaji ne vraćaju javne prijave, broj prijava ni glasove.
-- Javna prijava na privatni događaj nije dopuštena.

begin;

create or replace function public.event_signup_counts()
returns table(event_id text, taken integer)
language sql
stable
security definer
set search_path = ''
as $$
  select s.event_id::text, coalesce(sum(s.party_size), 0)::integer
  from public.event_signups s
  join public.events e on e.id = s.event_id
  where coalesce(e.is_private, false) = false
  group by s.event_id;
$$;

create or replace function public.event_signup_names()
returns table(event_id text, short_name text, party_size integer)
language sql
stable
security definer
set search_path = ''
as $$
  select s.event_id::text,
         case when cardinality(s.p) > 1
              then s.p[1] || ' ' || upper(left(s.p[cardinality(s.p)], 1)) || '.'
              else coalesce(s.p[1], '') end,
         s.party_size::integer
  from (
    select es.event_id, es.party_size, es.ctid as ord,
           regexp_split_to_array(btrim(es.name), '\s+') as p
    from public.event_signups es
  ) s
  join public.events e on e.id = s.event_id
  where coalesce(e.is_private, false) = false
  order by s.ord;
$$;

create or replace function public.event_vote_counts()
returns table(event_id text, game_id text, game_name text, votes integer, voting_closed boolean, is_winner boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select o.event_id::text, o.game_id::text, g.name::text, count(v.user_id)::int,
         coalesce(e.vote_closed, false), coalesce(e.vote_winner = o.game_id, false)
  from public.event_game_options o
  join public.events e on e.id = o.event_id
  join public.games g on g.id = o.game_id
  left join public.event_game_votes v on v.event_id = o.event_id and v.game_id = o.game_id
  where coalesce(e.is_private, false) = false
  group by o.event_id, o.game_id, o.created_at, g.name, e.vote_closed, e.vote_winner
  order by o.event_id, o.created_at
$$;

create or replace function public.signup_for_event(
  p_event_id text, p_name text, p_party_size integer, p_contact text, p_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  ev public.events%rowtype;
  taken integer;
  tok uuid;
begin
  select * into ev from public.events where id = p_event_id for update;
  if not found then raise exception 'EVENT_NOT_FOUND'; end if;
  if coalesce(ev.is_private, false) then raise exception 'PRIVATE_EVENT'; end if;
  if ((ev.event_date + ev.event_time) at time zone 'Europe/Zagreb') < now() then
    raise exception 'EVENT_PAST';
  end if;
  if ev.capacity is not null then
    select coalesce(sum(party_size),0) into taken
    from public.event_signups where event_id = p_event_id;
    if taken + p_party_size > ev.capacity then raise exception 'EVENT_FULL'; end if;
  end if;
  insert into public.event_signups(event_id, name, party_size, contact, note)
  values (p_event_id, trim(p_name), p_party_size, trim(p_contact), nullif(trim(coalesce(p_note,'')),''))
  returning cancel_token into tok;
  return tok;
exception when unique_violation then
  raise exception 'ALREADY_SIGNED';
end
$function$;

-- Trigger funkcije se izvršavaju preko svojih triggera; ne trebaju RPC EXECUTE.
alter function public.ego_limit() set search_path = '';
revoke execute on function public.ego_limit() from public, anon, authenticated;
revoke execute on function public.delete_request_with_event() from public, anon, authenticated;
revoke execute on function public.ma_apply_notify_pref() from public, anon, authenticated;
revoke execute on function public.notify_new_request() from public, anon, authenticated;
revoke execute on function public.notify_request_approved() from public, anon, authenticated;
revoke execute on function public.signup_removed_drop_vote() from public, anon, authenticated;

commit;

-- Ručne postavke u Supabase Dashboardu:
-- Authentication > Settings > Password Security:
-- uključiti Leaked Password Protection (provjera kompromitiranih lozinki).
