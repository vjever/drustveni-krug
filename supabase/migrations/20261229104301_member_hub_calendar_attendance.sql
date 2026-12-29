create table if not exists public.member_profiles (
 member_id uuid primary key references public.members(id) on delete cascade,
 user_id uuid not null unique references auth.users(id) on delete cascade,
 bio text not null default '' check (char_length(bio)<=500),
 favorite_game_ids text[] not null default '{}'::text[] check (cardinality(favorite_game_ids)<=12),
 preferred_categories text[] not null default '{}'::text[] check (cardinality(preferred_categories)<=12),
 play_style text not null default '' check (char_length(play_style)<=100),
 looking_for_players boolean not null default false,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists member_profiles_user_id_idx on public.member_profiles(user_id);
alter table public.member_profiles enable row level security;
revoke all on public.member_profiles from anon,authenticated;
grant select,insert,update,delete on public.member_profiles to authenticated;
create policy member_profiles_member_select on public.member_profiles for select to authenticated using (
 (select auth.jwt()->'app_metadata'->>'role')='admin' or exists(select 1 from public.member_accounts a where a.user_id=(select auth.uid())));
create policy member_profiles_owner_insert on public.member_profiles for insert to authenticated with check (
 user_id=(select auth.uid()) and exists(select 1 from public.member_accounts a where a.member_id=member_profiles.member_id and a.user_id=(select auth.uid())));
create policy member_profiles_owner_update on public.member_profiles for update to authenticated using (
 user_id=(select auth.uid()) and exists(select 1 from public.member_accounts a where a.member_id=member_profiles.member_id and a.user_id=(select auth.uid())))
 with check (user_id=(select auth.uid()) and exists(select 1 from public.member_accounts a where a.member_id=member_profiles.member_id and a.user_id=(select auth.uid())));
create policy member_profiles_owner_delete on public.member_profiles for delete to authenticated using (
 user_id=(select auth.uid()) and exists(select 1 from public.member_accounts a where a.member_id=member_profiles.member_id and a.user_id=(select auth.uid())));
create policy member_profiles_admin_all on public.member_profiles for all to authenticated using ((select auth.jwt()->'app_metadata'->>'role')='admin') with check ((select auth.jwt()->'app_metadata'->>'role')='admin');
create table if not exists public.event_attendance (
 signup_id uuid primary key references public.event_signups(id) on delete cascade,
 event_id text not null references public.events(id) on delete cascade,
 is_confirmed boolean not null default false, is_present boolean not null default false,
 updated_at timestamptz not null default now(), updated_by uuid references auth.users(id) on delete set null
);
create index if not exists event_attendance_event_id_idx on public.event_attendance(event_id);
alter table public.event_attendance enable row level security;
revoke all on public.event_attendance from anon,authenticated;
grant select,insert,update,delete on public.event_attendance to authenticated;
create policy event_attendance_admin_all on public.event_attendance for all to authenticated using ((select auth.jwt()->'app_metadata'->>'role')='admin') with check ((select auth.jwt()->'app_metadata'->>'role')='admin');
insert into public.event_attendance(signup_id,event_id) select id,event_id from public.event_signups on conflict(signup_id) do nothing;