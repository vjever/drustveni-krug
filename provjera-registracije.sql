-- Pokreni u Supabase SQL Editoru PRIJE uključivanja registracije korisnika.
-- Cilj: nijedna politika koja mijenja podatke ne smije biti dostupna običnom prijavljenom korisniku.

-- 1) Politike koje mijenjaju podatke (INSERT/UPDATE/DELETE/ALL) bez provjere admin uloge.
--    Očekivano: samo namjerni javni upisi (npr. event_requests INSERT za zahtjeve za termin).
select schemaname, tablename, policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname in ('public','storage')
  and cmd <> 'SELECT'
  and coalesce(qual,'') not ilike '%admin%'
  and coalesce(with_check,'') not ilike '%admin%'
order by schemaname, tablename;

-- 2) Tko smije čitati osjetljive tablice (kontakti iz prijava i zahtjeva).
--    Očekivano: samo admin.
select tablename, policyname, cmd, roles, qual
from pg_policies
where schemaname='public'
  and cmd in ('SELECT','ALL')
  and tablename in ('event_signups','event_requests','members','matches','match_results');

-- 3) Tablice bez uključenog RLS-a. Očekivano: nema redaka.
select schemaname, tablename
from pg_tables
where schemaname='public' and rowsecurity = false;
