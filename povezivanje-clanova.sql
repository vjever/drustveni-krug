-- Povezivanje clanova s registriranim racunima.
-- Supabase > SQL Editor > New query > zalijepi sve > Run. Sigurno za ponovno pokretanje.
-- Ne mijenja tablicu members, nego dodaje novu privatnu tablicu member_accounts.

do $$
declare t text;
begin
  select format_type(atttypid, atttypmod) into t
  from pg_attribute
  where attrelid = 'public.members'::regclass and attname = 'id' and not attisdropped;
  execute format('create table if not exists public.member_accounts (member_id %s primary key references public.members(id) on delete cascade, user_id uuid not null unique references auth.users(id) on delete cascade, created_at timestamptz not null default now())', t);
end $$;

alter table public.member_accounts enable row level security;
revoke all on public.member_accounts from anon;
grant select, insert, update, delete on public.member_accounts to authenticated;

drop policy if exists ma_select on public.member_accounts;
create policy ma_select on public.member_accounts for select to authenticated
  using (user_id = (select auth.uid()) or (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists ma_insert on public.member_accounts;
create policy ma_insert on public.member_accounts for insert to authenticated
  with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists ma_update on public.member_accounts;
create policy ma_update on public.member_accounts for update to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists ma_delete on public.member_accounts;
create policy ma_delete on public.member_accounts for delete to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Popis racuna za admina (za odabir pri povezivanju). Ne-admin dobiva prazan popis.
create or replace function public.admin_list_users()
returns table (id uuid, email text, full_name text)
language sql stable security definer
set search_path = public, auth
as $$
  select u.id, u.email::text, coalesce(u.raw_user_meta_data ->> 'full_name', '')
  from auth.users u
  where coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
  order by u.email;
$$;
revoke all on function public.admin_list_users() from public, anon;
grant execute on function public.admin_list_users() to authenticated;
