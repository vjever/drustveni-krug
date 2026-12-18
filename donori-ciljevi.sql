-- Donori: ciljevi prikupljanja (npr. "Wingspan, 60 EUR"). Pokreni u Supabase SQL Editoru. Sigurno za ponovno pokretanje.

create table if not exists public.donation_goals (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 120),
  target_amount numeric(10,2) not null check (target_amount > 0 and target_amount <= 1000000),
  starts_on date not null default current_date,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.donation_goals enable row level security;
revoke all on public.donation_goals from anon, authenticated;
grant select on public.donation_goals to anon, authenticated;
grant insert, update, delete on public.donation_goals to authenticated;

drop policy if exists donation_goals_select on public.donation_goals;
create policy donation_goals_select on public.donation_goals for select to anon, authenticated using (true);

drop policy if exists donation_goals_admin_insert on public.donation_goals;
create policy donation_goals_admin_insert on public.donation_goals for insert to authenticated
  with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists donation_goals_admin_update on public.donation_goals;
create policy donation_goals_admin_update on public.donation_goals for update to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists donation_goals_admin_delete on public.donation_goals;
create policy donation_goals_admin_delete on public.donation_goals for delete to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
