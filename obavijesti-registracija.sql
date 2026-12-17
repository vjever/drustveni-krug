-- Izbor obavijesti pri registraciji. Pokreni u Supabase SQL Editoru. Sigurno za ponovno pokretanje.
-- Kad admin poveze racun s clanom, preuzima se izbor koji je korisnik dao pri registraciji (ili profilu).

create or replace function public.ma_apply_notify_pref()
returns trigger
language plpgsql security definer
set search_path = public, auth
as $$
begin
  new.notify_events := coalesce(
    (select (raw_user_meta_data ->> 'notify_events')::boolean from auth.users where id = new.user_id),
    true);
  return new;
end
$$;

drop trigger if exists ma_notify_pref on public.member_accounts;
create trigger ma_notify_pref before insert on public.member_accounts
  for each row execute function public.ma_apply_notify_pref();
