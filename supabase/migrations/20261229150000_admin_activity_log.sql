-- Append-only administrator activity log. Additive migration; existing rows are untouched.
create table if not exists public.admin_activity_log (
  id bigint generated always as identity primary key,
  actor_user_id uuid,
  actor_email text,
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

create or replace function public.capture_admin_activity()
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
begin
  -- Only record changes made in an authenticated administrator session.
  if v_actor is null or v_role <> 'admin' then
    if tg_op = 'DELETE' then return old; else return new; end if;
  end if;

  if tg_op in ('UPDATE','DELETE') then
    v_old := to_jsonb(old) - array['contact','cancel_token','full_name','note'];
    v_id := coalesce(v_old ->> 'id', v_old ->> 'signup_id', v_old ->> 'member_id',
                     v_old ->> 'match_id', v_old ->> 'wish_id', v_old ->> 'event_id');
  end if;
  if tg_op in ('INSERT','UPDATE') then
    v_new := to_jsonb(new) - array['contact','cancel_token','full_name','note'];
    v_id := coalesce(v_new ->> 'id', v_new ->> 'signup_id', v_new ->> 'member_id',
                     v_new ->> 'match_id', v_new ->> 'wish_id', v_new ->> 'event_id', v_id);
  end if;

  insert into public.admin_activity_log
    (actor_user_id, actor_email, action, table_name, record_id, old_data, new_data)
  values
    (v_actor, auth.jwt() ->> 'email', tg_op, tg_table_name, v_id, v_old, v_new);

  if tg_op = 'DELETE' then return old; else return new; end if;
end;
$$;

-- All audited domains; trigger writes are transactional with the originating change.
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
       for each row execute function public.capture_admin_activity()', t
    );
  end loop;
end $$;

revoke all on function public.capture_admin_activity() from public, anon, authenticated;
