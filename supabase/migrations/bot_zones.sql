-- DCA zones, kept apart from limit buys (LL, 12 Dec 2026). A zone = a price range + a monthly DCA amount.
-- lo null = no bottom ("below X"), hi null = no top ("above X"). The price is in a zone when lo <= price < hi.
-- The old DCA fields (bot_coins.dca_above, bot_lines.dca) are converted once below and no longer used. Non-destructive.
create table if not exists bot_zones (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  bot_coin_id uuid not null references bot_coins(id) on delete cascade,
  lo numeric(20,8),
  hi numeric(20,8),
  amount numeric(14,2) not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists bot_zones_coin on bot_zones(bot_coin_id);
alter table bot_zones enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'bot_zones' and policyname = 'own bot zones') then
    create policy "own bot zones" on bot_zones for all to authenticated using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));
  end if;
end $$;

-- one-time conversion: above the top line = dca_above; between two lines = the upper line's dca; below the lowest = its dca.
-- Neighbouring ranges with the same amount become one zone.
insert into bot_zones (profile_id, bot_coin_id, lo, hi, amount)
with seg as (
  select c.profile_id, c.id as coin, (select max(price) from bot_lines l where l.bot_coin_id = c.id) as lo, null::numeric as hi, c.dca_above as amt
  from bot_coins c where exists (select 1 from bot_lines l where l.bot_coin_id = c.id)
  union all
  select l.profile_id, l.bot_coin_id, (select max(price) from bot_lines x where x.bot_coin_id = l.bot_coin_id and x.price < l.price), l.price, l.dca
  from bot_lines l
  union all
  select c.profile_id, c.id, null, null, c.dca_above from bot_coins c where not exists (select 1 from bot_lines l where l.bot_coin_id = c.id)
), ord as (
  select *, row_number() over (partition by coin order by coalesce(lo, -1) desc) as rn,
         row_number() over (partition by coin, amt order by coalesce(lo, -1) desc) as rk
  from seg
)
select profile_id, coin, case when bool_or(lo is null) then null else min(lo) end, case when bool_or(hi is null) then null else max(hi) end, amt
from ord
where amt > 0 and not exists (select 1 from bot_zones b where b.bot_coin_id = ord.coin)
group by profile_id, coin, amt, rn - rk;
