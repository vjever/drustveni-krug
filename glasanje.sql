-- Glasanje za igru na dogadaju. Pokreni u Supabase SQL Editoru. Sigurno za ponovno pokretanje.
-- Admin ponudi 2 ili 3 igre, prijavljeni korisnici glasaju, pobjednicka igra postaje naslov dogadaja.

alter table public.events add column if not exists vote_closed boolean not null default false;
alter table public.events add column if not exists vote_winner text;

create table if not exists public.event_game_options (
  event_id text not null references public.events(id) on delete cascade,
  game_id text not null references public.games(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (event_id, game_id)
);

create table if not exists public.event_game_votes (
  event_id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  game_id text not null,
  created_at timestamptz not null default now(),
  primary key (event_id, user_id),
  foreign key (event_id, game_id) references public.event_game_options(event_id, game_id) on delete cascade
);

alter table public.event_game_options enable row level security;
alter table public.event_game_votes enable row level security;
revoke all on public.event_game_options from anon, authenticated;
revoke all on public.event_game_votes from anon, authenticated;
grant select on public.event_game_options to anon, authenticated;
grant insert, delete on public.event_game_options to authenticated;

drop policy if exists ego_select on public.event_game_options;
create policy ego_select on public.event_game_options for select to anon, authenticated using (true);
drop policy if exists ego_insert on public.event_game_options;
create policy ego_insert on public.event_game_options for insert to authenticated
  with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
drop policy if exists ego_delete on public.event_game_options;
create policy ego_delete on public.event_game_options for delete to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create or replace function public.ego_limit()
returns trigger language plpgsql as $$
begin
  if (select count(*) from public.event_game_options where event_id = new.event_id) >= 3 then
    raise exception 'MAX_OPTIONS';
  end if;
  return new;
end
$$;
drop trigger if exists ego_limit on public.event_game_options;
create trigger ego_limit before insert on public.event_game_options
  for each row execute function public.ego_limit();

-- Javni pregled opcija i broja glasova.
create or replace function public.event_vote_counts()
returns table (event_id text, game_id text, game_name text, votes int, voting_closed boolean, is_winner boolean)
language sql stable security definer
set search_path = public
as $$
  select o.event_id::text, o.game_id::text, g.name::text, count(v.user_id)::int,
         coalesce(e.vote_closed, false), coalesce(e.vote_winner = o.game_id, false)
  from public.event_game_options o
  join public.events e on e.id = o.event_id
  join public.games g on g.id = o.game_id
  left join public.event_game_votes v on v.event_id = o.event_id and v.game_id = o.game_id
  group by o.event_id, o.game_id, o.created_at, g.name, e.vote_closed, e.vote_winner
  order by o.event_id, o.created_at
$$;
revoke all on function public.event_vote_counts() from public;
grant execute on function public.event_vote_counts() to anon, authenticated;

-- Glasovi prijavljenog korisnika.
create or replace function public.my_event_votes()
returns table (event_id text, game_id text)
language sql stable security definer
set search_path = public
as $$
  select v.event_id::text, v.game_id::text from public.event_game_votes v where v.user_id = auth.uid()
$$;
revoke all on function public.my_event_votes() from public, anon;
grant execute on function public.my_event_votes() to authenticated;

-- Glasanje (ili promjena glasa). Glasati mogu samo korisnici prijavljeni na taj dogadaj.
create or replace function public.vote_for_game(p_event_id text, p_game_id text)
returns void
language plpgsql security definer
set search_path = public
as $$
declare ev public.events%rowtype;
begin
  if auth.uid() is null then raise exception 'NOT_LOGGED_IN'; end if;
  select * into ev from public.events where id = p_event_id;
  if not found then raise exception 'EVENT_NOT_FOUND'; end if;
  if ev.vote_closed then raise exception 'VOTING_CLOSED'; end if;
  if (ev.event_date + ev.event_time) < (now() at time zone 'Europe/Zagreb') then raise exception 'EVENT_PAST'; end if;
  if not exists (select 1 from public.event_game_options where event_id = p_event_id and game_id = p_game_id) then
    raise exception 'NO_OPTION';
  end if;
  if not exists (select 1 from public.my_event_signups() s where s.event_id::text = p_event_id) then
    raise exception 'NOT_SIGNED';
  end if;
  insert into public.event_game_votes (event_id, user_id, game_id)
  values (p_event_id, auth.uid(), p_game_id)
  on conflict (event_id, user_id) do update set game_id = excluded.game_id, created_at = now();
end
$$;
revoke all on function public.vote_for_game(text, text) from public, anon;
grant execute on function public.vote_for_game(text, text) to authenticated;

-- Samo admin: zatvara glasanje i postavlja pobjednika (zadano igru s najvise glasova) kao naslov dogadaja.
create or replace function public.close_event_voting(p_event_id text, p_game_id text default null)
returns text
language plpgsql security definer
set search_path = public
as $$
declare w text; gname text;
begin
  if coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then raise exception 'FORBIDDEN'; end if;
  if p_game_id is not null then
    if not exists (select 1 from public.event_game_options where event_id = p_event_id and game_id = p_game_id) then
      raise exception 'NO_OPTION';
    end if;
    w := p_game_id;
  else
    select o.game_id into w
    from public.event_game_options o
    left join public.event_game_votes v on v.event_id = o.event_id and v.game_id = o.game_id
    where o.event_id = p_event_id
    group by o.game_id, o.created_at
    order by count(v.user_id) desc, o.created_at asc
    limit 1;
  end if;
  if w is null then raise exception 'NO_OPTION'; end if;
  select name into gname from public.games where id = w;
  update public.events set vote_closed = true, vote_winner = w, title = gname where id = p_event_id;
  return w;
end
$$;
revoke all on function public.close_event_voting(text, text) from public, anon;
grant execute on function public.close_event_voting(text, text) to authenticated;
