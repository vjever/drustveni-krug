-- Append-only administrator activity log. Additive migration; existing rows are untouched.
-- The log stores only sanitized row snapshots and never stores donor/member contact details.
create table if not exists public.admin_activity_log (
  id bigint generated always as identity primary key,
  actor_user_id uuid not null,
  action text not null check (action in ('INSERT','UPDATE','DELETE')),
  table_name text not null,
  record_id text,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now()
);

create index if not exists admin_activity_log_created_at_idx
  on public.admin_activity_log (created_at desc);
create index if not exists admin_activity_log_actor_idx
  on public.admin_activity_log (actor_user_id, created_at desc);
create index if not exists admin_activity_log_table_idx
  on public.admin_activity_log (table_name, created_at desc);

alter table public.admin_activity_log enable row level security;
revoke all on public.admin_activity_log from anon, authenticated;
grant select on public.admin_activity_log to authenticated;

drop policy if exists "Admins can read activity log" on public.admin_activity_log;
create policy "Admins can read activity log"
  on public.admin_activity_log for select to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Keep the SECURITY DEFINER trigger function outside the exposed public schema.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.capture_admin_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_role text := coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '');
  v_old jsonb;
  v_new jsonb;
  v_id text;
  v_sensitive text[] := array[
    'contact','cancel_token','full_name','note','email','phone','address',
    'bio','favorite_game_ids','preferred_categories','play_style','looking_for_players'
  ];
begin
  -- Only record changes made in an authenticated administrator session.
  if v_actor is null or v_role <> 'admin' then
    if tg_op = 'DELETE' then return old; else return new; end if;
  end if;

  if tg_op in ('UPDATE','DELETE') then
    v_old := to_jsonb(old);
    if tg_table_name in ('donors') then
      v_old := v_old - v_sensitive - array['name','amount','item','member_id'];
    elsif tg_table_name in ('members','event_signups','event_requests') then
      v_old := v_old - v_sensitive - array['name'];
    elsif tg_table_name in ('member_accounts') then
      v_old := v_old - v_sensitive - array['display_name'];
    elsif tg_table_name = 'member_profiles' then
      v_old := v_old - v_sensitive;
    else
      v_old := v_old - v_sensitive;
    end if;
  end if;

  if tg_op in ('INSERT','UPDATE') then
    v_new := to_jsonb(new);
    if tg_table_name in ('donors') then
      v_new := v_new - v_sensitive - array['name','amount','item','member_id'];
    elsif tg_table_name in ('members','event_signups','event_requests') then
      v_new := v_new - v_sensitive - array['name'];
    elsif tg_table_name in ('member_accounts') then
      v_new := v_new - v_sensitive - array['display_name'];
    elsif tg_table_name = 'member_profiles' then
      v_new := v_new - v_sensitive;
    else
      v_new := v_new - v_sensitive;
    end if;
  end if;

  -- Use the full logical key for tables that do not have a single id column.
  case tg_table_name
    when 'event_attendance' then
      v_id := coalesce(v_new ->> 'signup_id', v_old ->> 'signup_id');
    when 'member_profiles' then
      v_id := coalesce(v_new ->> 'member_id', v_old ->> 'member_id');
    when 'match_results' then
      v_id := coalesce(
        jsonb_build_object('match_id', coalesce(v_new ->> 'match_id', v_old ->> 'match_id'),
                           'member_id', coalesce(v_new ->> 'member_id', v_old ->> 'member_id'))::text,
        v_new ->> 'id', v_old ->> 'id'
      );
    when 'game_wish_votes' then
      v_id := jsonb_build_object(
        'wish_id', coalesce(v_new ->> 'wish_id', v_old ->> 'wish_id'),
        'user_id', coalesce(v_new ->> 'user_id', v_old ->> 'user_id')
      )::text;
    else
      v_id := coalesce(v_new ->> 'id', v_old ->> 'id', v_new ->> 'signup_id',
                       v_old ->> 'signup_id', v_new ->> 'wish_id', v_old ->> 'wish_id',
                       v_new ->> 'event_id', v_old ->> 'event_id');
  end case;

  insert into public.admin_activity_log
    (actor_user_id, action, table_name, record_id, old_data, new_data)
  values
    (v_actor, tg_op, tg_table_name, v_id, v_old, v_new);

  if tg_op = 'DELETE' then return old; else return new; end if;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array[
    'events','event_signups','event_attendance','games',
    'members','member_accounts','member_profiles',
    'matches','match_results','event_requests',
    'game_wishes','game_wish_votes','donors','donation_goals'
  ] loop
    execute format('drop trigger if exists audit_admin_activity on public.%I', t);
    execute format(
      'create trigger audit_admin_activity after insert or update or delete on public.%I
       for each row execute function private.capture_admin_activity()', t
    );
  end loop;
end $$;

revoke all on function private.capture_admin_activity() from public, anon, authenticated;
