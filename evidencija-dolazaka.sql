-- Evidencija dolazaka za admina. Pokreni u Supabase SQL Editoru. Sigurno za ponovno pokretanje.
-- Pravilo: prijavljen na odrzani dogadaj, a clan nije u partijama (match_results) odigranim na datum dogadaja = nedolazak.
-- Prijava se povezuje s clanom preko e-maila racuna (member_accounts), a ako toga nema, preko istog imena i prezimena.
-- Ako na datum dogadaja nema nijedne unesene partije, dolazak se ne prosuduje (attended = null).
-- Clanovi koji su igrali na datum dogadaja bez prijave vracaju se kao 'bez prijave'.

create or replace function public.admin_event_attendance()
returns table (
  event_id text, event_title text, event_date date,
  signup_id text, signup_name text, signup_contact text, party_size integer,
  member_id text, member_name text, matched_by text,
  matches_entered boolean, attended boolean, games text
)
language plpgsql stable security definer
set search_path = public, auth
as $$
#variable_conflict use_column
begin
  if coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then
    raise exception 'FORBIDDEN';
  end if;
  return query
  with ev as (
    select e.id::text as eid, e.title::text as title, e.event_date::date as d,
           exists (select 1 from public.matches m where m.played_on::date = e.event_date::date) as hm
    from public.events e
    where e.event_date::date <= (now() at time zone 'Europe/Zagreb')::date
      and coalesce(e.is_private, false) = false
  ),
  su as (
    select s.id::text as sid, s.event_id::text as eid, s.name::text as sname, s.contact::text as scontact,
           s.party_size::integer as psize, a.mid as amid, n.mid as nmid
    from public.event_signups s
    left join lateral (
      select ma.member_id::text as mid
      from auth.users u
      join public.member_accounts ma on ma.user_id = u.id
      where lower(trim(u.email)) = lower(trim(s.contact::text))
      limit 1
    ) a on true
    left join lateral (
      select mm.id::text as mid
      from public.members mm
      where lower(trim(mm.name::text)) = lower(trim(s.name::text))
      limit 1
    ) n on true
  ),
  pm as (
    select e.eid, mr.member_id::text as mid, string_agg(distinct g.name::text, ', ') as games
    from ev e
    join public.matches m on m.played_on::date = e.d
    join public.match_results mr on mr.match_id = m.id
    join public.games g on g.id = m.game_id
    group by e.eid, mr.member_id
  ),
  j as (
    select ev.eid, ev.title, ev.d, ev.hm, su.sid, su.sname, su.scontact, su.psize,
           coalesce(su.amid, su.nmid) as mid,
           case when su.amid is not null then 'racun' when su.nmid is not null then 'ime' else 'nepovezano' end as via
    from ev join su on su.eid = ev.eid
  )
  select j.eid, j.title, j.d, j.sid, j.sname, j.scontact, j.psize,
         j.mid, mb.name::text, j.via, j.hm,
         case when j.mid is null or not j.hm then null else (pm.mid is not null) end,
         pm.games
  from j
  left join public.members mb on mb.id::text = j.mid
  left join pm on pm.eid = j.eid and pm.mid = j.mid
  union all
  select ev.eid, ev.title, ev.d, null::text, null::text, null::text, null::integer,
         pm.mid, mb.name::text, 'bez prijave'::text, ev.hm, true, pm.games
  from pm
  join ev on ev.eid = pm.eid
  left join public.members mb on mb.id::text = pm.mid
  where not exists (
    select 1 from su where su.eid = pm.eid and coalesce(su.amid, su.nmid) = pm.mid
  );
end
$$;
revoke all on function public.admin_event_attendance() from public, anon;
grant execute on function public.admin_event_attendance() to authenticated;
