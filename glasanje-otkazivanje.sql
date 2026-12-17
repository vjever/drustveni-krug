-- Brisanje glasa kad se prijava na dogadaj otkaze ili obrise. Pokreni u Supabase SQL Editoru. Sigurno za ponovno pokretanje.
-- Pokrece se nakon glasanje.sql. Prijave se povezuju s racunom preko e-maila (isto kao my_event_signups).

create or replace function public.signup_removed_drop_vote()
returns trigger
language plpgsql security definer
set search_path = public, auth
as $$
declare col text := public._signup_contact_col(); em text;
begin
  if col is null then return old; end if;
  em := lower(trim(coalesce(to_jsonb(old) ->> col, '')));
  if em = '' then return old; end if;
  delete from public.event_game_votes v
  using auth.users u
  where v.event_id = old.event_id::text
    and u.id = v.user_id
    and lower(trim(u.email)) = em;
  return old;
end
$$;
revoke all on function public.signup_removed_drop_vote() from public, anon, authenticated;

drop trigger if exists signup_removed_drop_vote on public.event_signups;
create trigger signup_removed_drop_vote
  after delete on public.event_signups
  for each row execute function public.signup_removed_drop_vote();

-- Jednokratno ciscenje: obrisi glasove korisnika koji vise nemaju prijavu na taj dogadaj.
do $$
declare col text := public._signup_contact_col();
begin
  if col is not null then
    execute format(
      'delete from public.event_game_votes v using auth.users u where u.id = v.user_id and not exists (select 1 from public.event_signups s where s.event_id::text = v.event_id and lower(trim(s.%I::text)) = lower(trim(u.email)))',
      col);
  end if;
end
$$;
