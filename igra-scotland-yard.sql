insert into public.games (id, name, category, players, difficulty, description, expansions, rules_learning, rulebook_url, bgg_url)
values (
  'scotland-yard',
  'Scotland Yard',
  'Dedukcija',
  array[2,3,4,5,6],
  'Lagano',
  'Mister X potajno bježi Londonom taksijem, autobusom i podzemnom, a detektivi zajedno love njegov trag i pokušavaju stati na njegovo polje prije nego što mu ponestane poteza.',
  array[]::text[],
  false,
  'https://www.prirucnici.hr/ravensburger/scotland-yard/priru%C4%8Dnik',
  'https://boardgamegeek.com/boardgame/438/scotland-yard'
)
on conflict (id) do update set
  name = excluded.name,
  category = excluded.category,
  players = excluded.players,
  difficulty = excluded.difficulty,
  description = excluded.description,
  expansions = excluded.expansions,
  rules_learning = excluded.rules_learning,
  rulebook_url = excluded.rulebook_url,
  bgg_url = excluded.bgg_url;
