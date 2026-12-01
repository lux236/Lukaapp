-- Charts: the coins each profile follows (CoinGecko ids, in order). NULL = the default list.
alter table public.profiles add column if not exists chart_coins text[];
