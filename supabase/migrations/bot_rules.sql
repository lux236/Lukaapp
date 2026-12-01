-- Bot: the coins the trading bot watches and the buy lines drawn on each coin's chart (prices in USD/USDT).
-- Step 1 only stores the rules; nothing trades yet. Non-destructive.
create table if not exists bot_coins (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  coin_id text not null,              -- CoinGecko id, e.g. "bitcoin"
  name text not null,
  symbol text,
  dca_above numeric(14,2) not null default 0,  -- DCA amount while the price is above every line
  created_at timestamptz not null default now(),
  unique (profile_id, coin_id)
);
create table if not exists bot_lines (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  bot_coin_id uuid not null references bot_coins(id) on delete cascade,
  price numeric(20,8) not null,        -- the line, in USD
  amount numeric(14,2) not null default 0,  -- one-off limit buy at the line (0 = none)
  dca numeric(14,2) not null default 0,     -- DCA amount while the price is below this line
  created_at timestamptz not null default now()
);
create index if not exists bot_lines_coin on bot_lines(bot_coin_id);
alter table bot_coins enable row level security;
alter table bot_lines enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'bot_coins' and policyname = 'own bot coins') then
    create policy "own bot coins" on bot_coins for all to authenticated using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'bot_lines' and policyname = 'own bot lines') then
    create policy "own bot lines" on bot_lines for all to authenticated using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));
  end if;
end $$;
