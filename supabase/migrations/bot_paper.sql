-- Bot step 2: paper trading. The bot-paper edge function (every 15 min, see bot_paper_cron.sql) fills
-- limit buys and runs the monthly DCA with pretend money, saving each trade here. Non-destructive.
alter table bot_lines add column if not exists filled_at timestamptz;
alter table bot_lines add column if not exists fill_price numeric(20,8);
create table if not exists bot_trades (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  bot_coin_id uuid not null references bot_coins(id) on delete cascade,
  kind text not null check (kind in ('limit', 'dca')),
  price numeric(20,8) not null,   -- USD per coin
  usd numeric(14,2) not null,     -- USD spent
  qty numeric(30,12) not null,    -- coins bought
  line_id uuid references bot_lines(id) on delete set null,
  period text,                    -- 'YYYY-MM' for DCA, so a month is bought only once
  created_at timestamptz not null default now()
);
create unique index if not exists bot_trades_dca_once on bot_trades(bot_coin_id, period); -- limit buys have period null, so only DCA months are unique
create index if not exists bot_trades_profile on bot_trades(profile_id, created_at);
alter table bot_trades enable row level security;
-- last run of the bot (one row), so the app can show when prices were last checked
create table if not exists bot_status (id int primary key default 1 check (id = 1), ran_at timestamptz, ok boolean, note text);
alter table bot_status enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'bot_trades' and policyname = 'own bot trades') then
    create policy "own bot trades" on bot_trades for all to authenticated using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'bot_status' and policyname = 'read bot status') then
    create policy "read bot status" on bot_status for select to authenticated using (true);
  end if;
end $$;
