-- Real-money bot on Gate.io (step 3). Non-destructive.
-- bot_live: one row per profile that may trade for real. mode: off | dry | live.
--   The app may only switch between off and dry (RLS check). "live" is set by hand in SQL after LL says "go".
-- bot_live_orders: every order the bot plans or places on Gate (limit buys from the chain, monthly DCA market buys).
create table if not exists bot_live (
  profile_id uuid primary key references profiles(id) on delete cascade,
  mode text not null default 'dry' check (mode in ('off', 'dry', 'live')),
  cap_usd numeric(14,2) not null default 500,       -- total the bot may spend (filled + open orders)
  ran_at timestamptz, ok boolean, note text,        -- last run
  usdt numeric(20,8),                               -- USDT available on Gate spot at the last run
  plan jsonb,                                       -- dry run: the orders it would place now
  updated_at timestamptz not null default now()
);
create table if not exists bot_live_orders (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  bot_coin_id uuid not null references bot_coins(id) on delete cascade,
  line_id uuid references bot_lines(id) on delete set null,
  kind text not null check (kind in ('limit', 'dca')),
  pair text not null,                    -- e.g. BTC_USDT
  gate_id text,                          -- Gate order id
  price numeric(20,8),                   -- limit price (line), null for market
  usd numeric(14,2) not null,            -- planned spend
  qty numeric(28,12),                    -- limit: base amount ordered
  line_price numeric(20,8), line_amount numeric(14,2), -- the line as it was when placed (edits -> replace)
  status text not null default 'placing' check (status in ('placing', 'open', 'filled', 'cancelled', 'replaced', 'failed')),
  filled_usd numeric(20,8), filled_qty numeric(28,12), avg_price numeric(20,8),
  period text,                           -- DCA month, e.g. 2026-12-23
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists bot_live_orders_dca on bot_live_orders(bot_coin_id, period);
create index if not exists bot_live_orders_open on bot_live_orders(status);
alter table bot_live enable row level security;
alter table bot_live_orders enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'bot_live' and policyname = 'own bot live read') then
    create policy "own bot live read" on bot_live for select to authenticated using (profile_id = (select auth.uid()));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'bot_live' and policyname = 'own bot live off or dry') then
    create policy "own bot live off or dry" on bot_live for update to authenticated using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()) and mode in ('off', 'dry'));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'bot_live_orders' and policyname = 'own bot live orders read') then
    create policy "own bot live orders read" on bot_live_orders for select to authenticated using (profile_id = (select auth.uid()));
  end if;
end $$;
-- the app may change only the mode (not the limit or the run fields)
revoke update on bot_live from authenticated;
grant update (mode, updated_at) on bot_live to authenticated;
-- the only profile with a Gate key (LL): starts in dry run with a $500 limit
insert into bot_live (profile_id, mode, cap_usd) values ('b44432f0-06cd-42a7-bc21-fe1b8e4ec0b6', 'dry', 500) on conflict do nothing;
