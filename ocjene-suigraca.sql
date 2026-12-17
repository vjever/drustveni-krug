-- Oznake i komentari o suigracima nakon partije (samo prijavljeni clanovi).
-- Supabase > SQL Editor > New query > zalijepi sve > Run. Sigurno za ponovno pokretanje.
-- Dodaje jednu novu tablicu i tri funkcije; ne mijenja postojece tablice.
-- Ocjene su anonimne: autor se ne vraca nikome kroz funkcije.

create table if not exists public.match_notes (
  id bigint generated always as identity primary key,
  match_id text not null,
  author_member text not null,
  target_member text not null,
  tag text,
  comment text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (match_id, author_member, target_member),
  check (author_member <> target_member),
  check (tag is not null or comment is not null),
  check (comment is null or char_length(comment) <= 300)
);
alter table public.match_notes enable row level security;
revoke all on public.match_notes from public, anon, authenticated;

create or replace function public._my_member_id()
returns text
language sql stable security definer
set search_path = public
as $$
  select member_id::text from public.member_accounts where user_id = auth.uid() limit 1
$$;
revoke all on function public._my_member_id() from public, anon, authenticated;

create or replace function public.save_match_note(p_match_id text, p_target text, p_tag text, p_comment text)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  me text;
  t text := nullif(trim(coalesce(p_tag, '')), '');
  c text := nullif(trim(coalesce(p_comment, '')), '');
begin
  if auth.uid() is null then raise exception 'NOT_AUTHENTICATED'; end if;
  me := public._my_member_id();
  if me is null then raise exception 'NO_MEMBER'; end if;
  if me = p_target then raise exception 'SELF'; end if;
  if not exists (select 1 from public.match_results r where r.match_id::text = p_match_id and r.member_id::text = me)
     or not exists (select 1 from public.match_results r where r.match_id::text = p_match_id and r.member_id::text = p_target) then
    raise exception 'NOT_IN_MATCH';
  end if;
  if t is not null and t <> all (array['Fair play','Dobar učitelj pravila','Strpljiv','Duša društva','Taktičar','Dobar gubitnik','Skromni pobjednik','Diplomat','Majstor blefa','Brzi potezi','Domaćin','Mozak operacije','Cry baby','Predugo razmišlja','Svađalac','Kingmaker','Pravila-lawyer','Juda','Nije ga briga','Pametuje','Mobitel u ruci','Mijenja potez','Drama queen','Uvijek kasni','Pobjeda po svaku cijenu']) then
    raise exception 'BAD_TAG';
  end if;
  if c is not null and char_length(c) > 300 then raise exception 'TOO_LONG'; end if;
  if t is null and c is null then
    delete from public.match_notes where match_id = p_match_id and author_member = me and target_member = p_target;
    return;
  end if;
  insert into public.match_notes (match_id, author_member, target_member, tag, comment)
  values (p_match_id, me, p_target, t, c)
  on conflict (match_id, author_member, target_member)
  do update set tag = excluded.tag, comment = excluded.comment, updated_at = now();
end $$;
revoke all on function public.save_match_note(text, text, text, text) from public, anon;
grant execute on function public.save_match_note(text, text, text, text) to authenticated;

create or replace function public.my_match_notes(p_match_id text)
returns table (target_member text, tag text, comment text)
language sql stable security definer
set search_path = public
as $$
  select n.target_member, n.tag, n.comment
  from public.match_notes n
  where n.match_id = p_match_id and n.author_member = public._my_member_id() and auth.uid() is not null
$$;
revoke all on function public.my_match_notes(text) from public, anon;
grant execute on function public.my_match_notes(text) to authenticated;

create or replace function public.member_notes(p_member text)
returns table (tag text, comment text, created_at timestamptz)
language sql stable security definer
set search_path = public
as $$
  select n.tag, n.comment, n.created_at
  from public.match_notes n
  where n.target_member = p_member and auth.uid() is not null
  order by n.created_at desc
  limit 300
$$;
revoke all on function public.member_notes(text) from public, anon;
grant execute on function public.member_notes(text) to authenticated;
