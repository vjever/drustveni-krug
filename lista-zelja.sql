-- Lista zelja za nove igre. Pokreni u Supabase SQL Editoru. Sigurno za ponovno pokretanje.
-- Vidljiva i dostupna samo prijavljenim korisnicima (potvrdenog e-maila); sav pristup ide kroz funkcije.

create table if not exists public.game_wishes (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 2 and 120),
  bgg_url text check (bgg_url is null or (char_length(bgg_url) <= 300 and bgg_url ~* '^https?://')),
  note text check (note is null or char_length(note) <= 300),
  proposed_by uuid not null references auth.users(id) on delete cascade,
  status text not null default 'open' check (status in ('open','bought','donated')),
  created_at timestamptz not null default now()
);

create table if not exists public.game_wish_votes (
  wish_id uuid not null references public.game_wishes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (wish_id, user_id)
);

alter table public.game_wishes enable row level security;
alter table public.game_wish_votes enable row level security;
revoke all on public.game_wishes from anon, authenticated;
revoke all on public.game_wish_votes from anon, authenticated;

create or replace function public._wish_ok()
returns boolean language sql stable security definer
set search_path = public, auth
as $$
  select auth.uid() is not null
     and exists (select 1 from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null)
$$;
revoke all on function public._wish_ok() from public, anon, authenticated;

create or replace function public.wish_list()
returns table (id uuid, title text, bgg_url text, note text, status text, votes integer, voted boolean, mine boolean, created_at timestamptz)
language plpgsql stable security definer
set search_path = public, auth
as $$
#variable_conflict use_column
begin
  if not public._wish_ok() then raise exception 'NOT_LOGGED_IN'; end if;
  return query
  select w.id, w.title, w.bgg_url, w.note, w.status,
         (select count(*)::integer from public.game_wish_votes v where v.wish_id = w.id),
         exists (select 1 from public.game_wish_votes v where v.wish_id = w.id and v.user_id = auth.uid()),
         (w.proposed_by = auth.uid()),
         w.created_at
  from public.game_wishes w
  order by w.created_at;
end
$$;
revoke all on function public.wish_list() from public, anon;
grant execute on function public.wish_list() to authenticated;

create or replace function public.wish_add(p_title text, p_url text, p_note text)
returns uuid
language plpgsql security definer
set search_path = public, auth
as $$
declare
  t text := trim(coalesce(p_title, ''));
  u text := nullif(trim(coalesce(p_url, '')), '');
  n text := nullif(trim(coalesce(p_note, '')), '');
  new_id uuid;
begin
  if not public._wish_ok() then raise exception 'NOT_LOGGED_IN'; end if;
  if char_length(t) < 2 or char_length(t) > 120 then raise exception 'BAD_TITLE'; end if;
  if u is not null and (char_length(u) > 300 or u !~* '^https?://') then raise exception 'BAD_URL'; end if;
  if n is not null and char_length(n) > 300 then raise exception 'BAD_NOTE'; end if;
  if (select count(*) from public.game_wishes w where w.proposed_by = auth.uid() and w.status = 'open') >= 3 then
    raise exception 'LIMIT';
  end if;
  if exists (select 1 from public.game_wishes w where w.status = 'open' and lower(trim(w.title)) = lower(t)) then
    raise exception 'DUPLICATE';
  end if;
  if exists (select 1 from public.games g where lower(trim(g.name)) = lower(t)) then
    raise exception 'ALREADY_OWNED';
  end if;
  insert into public.game_wishes (title, bgg_url, note, proposed_by) values (t, u, n, auth.uid()) returning id into new_id;
  insert into public.game_wish_votes (wish_id, user_id) values (new_id, auth.uid());
  return new_id;
end
$$;
revoke all on function public.wish_add(text, text, text) from public, anon;
grant execute on function public.wish_add(text, text, text) to authenticated;

create or replace function public.wish_vote(p_wish_id uuid, p_on boolean)
returns void
language plpgsql security definer
set search_path = public, auth
as $$
begin
  if not public._wish_ok() then raise exception 'NOT_LOGGED_IN'; end if;
  if not exists (select 1 from public.game_wishes w where w.id = p_wish_id and w.status = 'open') then
    raise exception 'WISH_CLOSED';
  end if;
  if p_on then
    insert into public.game_wish_votes (wish_id, user_id) values (p_wish_id, auth.uid()) on conflict do nothing;
  else
    delete from public.game_wish_votes v where v.wish_id = p_wish_id and v.user_id = auth.uid();
  end if;
end
$$;
revoke all on function public.wish_vote(uuid, boolean) from public, anon;
grant execute on function public.wish_vote(uuid, boolean) to authenticated;

create or replace function public.wish_delete(p_wish_id uuid)
returns boolean
language plpgsql security definer
set search_path = public, auth
as $$
declare
  adm boolean := coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin';
  n integer;
begin
  if not public._wish_ok() then raise exception 'NOT_LOGGED_IN'; end if;
  delete from public.game_wishes w
  where w.id = p_wish_id and (adm or (w.proposed_by = auth.uid() and w.status = 'open'));
  get diagnostics n = row_count;
  return n > 0;
end
$$;
revoke all on function public.wish_delete(uuid) from public, anon;
grant execute on function public.wish_delete(uuid) to authenticated;

create or replace function public.wish_set_status(p_wish_id uuid, p_status text)
returns void
language plpgsql security definer
set search_path = public, auth
as $$
begin
  if coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then raise exception 'FORBIDDEN'; end if;
  if p_status not in ('open','bought','donated') then raise exception 'BAD_STATUS'; end if;
  update public.game_wishes set status = p_status where id = p_wish_id;
end
$$;
revoke all on function public.wish_set_status(uuid, text) from public, anon;
grant execute on function public.wish_set_status(uuid, text) to authenticated;
