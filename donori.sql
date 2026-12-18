-- Lista donora (javno vidljiva na stranici Doniraj; unosi samo admin). Pokreni u Supabase SQL Editoru. Sigurno za ponovno pokretanje.

create table if not exists public.donors (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 80),
  note text check (note is null or char_length(note) <= 200),
  donated_on date not null default current_date,
  created_at timestamptz not null default now()
);

alter table public.donors enable row level security;
revoke all on public.donors from anon, authenticated;
grant select on public.donors to anon, authenticated;
grant insert, update, delete on public.donors to authenticated;

drop policy if exists donors_select on public.donors;
create policy donors_select on public.donors for select to anon, authenticated using (true);

drop policy if exists donors_admin_insert on public.donors;
create policy donors_admin_insert on public.donors for insert to authenticated
  with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists donors_admin_update on public.donors;
create policy donors_admin_update on public.donors for update to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists donors_admin_delete on public.donors;
create policy donors_admin_delete on public.donors for delete to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
