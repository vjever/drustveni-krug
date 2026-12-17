-- Obavijesti o terminima e-mailom. Pokreni u Supabase SQL Editoru. Sigurno za ponovno pokretanje.
-- Dodaje dva stupca i dvije funkcije; ne mijenja postojece podatke.

alter table public.member_accounts add column if not exists notify_events boolean not null default true;
alter table public.event_requests add column if not exists notified_at timestamptz;

create or replace function public.get_notify_events()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select coalesce((select notify_events from public.member_accounts where user_id = auth.uid() limit 1), true)
$$;
revoke all on function public.get_notify_events() from public, anon;
grant execute on function public.get_notify_events() to authenticated;

create or replace function public.set_notify_events(p_on boolean)
returns void
language sql security definer
set search_path = public
as $$
  update public.member_accounts set notify_events = coalesce(p_on, true) where user_id = auth.uid()
$$;
revoke all on function public.set_notify_events(boolean) from public, anon;
grant execute on function public.set_notify_events(boolean) to authenticated;
