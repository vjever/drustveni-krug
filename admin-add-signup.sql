-- Admin moze dodati prijavu i na prosli dogadaj. Pokreni u Supabase SQL Editoru. Sigurno za ponovno pokretanje.
create or replace function public.admin_add_signup(
  p_event_id text, p_name text, p_party_size integer, p_contact text, p_note text default null
)
returns boolean
language plpgsql security definer
set search_path = public
as $$
begin
  if coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then
    raise exception 'FORBIDDEN';
  end if;
  if p_party_size is null or p_party_size < 1 or p_party_size > 50 then
    raise exception 'BAD_SIZE';
  end if;
  if not exists (select 1 from public.events where id::text = p_event_id) then
    raise exception 'EVENT_NOT_FOUND';
  end if;
  if exists (select 1 from public.event_signups where event_id::text = p_event_id and lower(contact::text) = lower(p_contact)) then
    raise exception 'ALREADY_SIGNED';
  end if;
  insert into public.event_signups (event_id, name, party_size, contact, note)
  values (p_event_id, p_name, p_party_size, p_contact, p_note);
  return true;
end
$$;
revoke all on function public.admin_add_signup(text, text, integer, text, text) from public, anon;
grant execute on function public.admin_add_signup(text, text, integer, text, text) to authenticated;
