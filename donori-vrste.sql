-- Donori: vrsta donacije (novac ili predmet). Pokreni u Supabase SQL Editoru NAKON donori.sql. Sigurno za ponovno pokretanje.

alter table public.donors add column if not exists kind text;
alter table public.donors add column if not exists amount numeric(10,2);
alter table public.donors add column if not exists item text;

-- Postojeci unosi: ako napomena sadrzi iznos (npr. "120 €"), postaje novac; inace predmet.
update public.donors set
  kind = case when substring(note from '(\d+(?:[.,]\d+)?)\s*(?:€|[eE][uU][rR])') is not null then 'money' else 'item' end,
  amount = replace(substring(note from '(\d+(?:[.,]\d+)?)\s*(?:€|[eE][uU][rR])'), ',', '.')::numeric,
  item = case when substring(note from '(\d+(?:[.,]\d+)?)\s*(?:€|[eE][uU][rR])') is null then nullif(trim(note), '') end
where kind is null;

alter table public.donors alter column kind set default 'money';
alter table public.donors alter column kind set not null;

alter table public.donors drop constraint if exists donors_kind_check;
alter table public.donors add constraint donors_kind_check check (kind in ('money', 'item'));

alter table public.donors drop constraint if exists donors_amount_check;
alter table public.donors add constraint donors_amount_check check (
  (kind = 'money' and amount is not null and amount > 0 and amount <= 1000000)
  or (kind = 'item' and amount is null)
);

alter table public.donors drop constraint if exists donors_item_check;
alter table public.donors add constraint donors_item_check check (item is null or char_length(item) <= 200);
