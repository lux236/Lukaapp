-- LukaAPP database schema (Supabase / Postgres)
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.
-- Every row belongs to one profile (= one signed-in user). Row Level Security
-- makes sure each person only ever sees their own data.

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Me',
  currency text not null default 'EUR',
  monthly_budget numeric(10,2),
  created_at timestamptz not null default now()
);

create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  parent_id uuid references categories(id) on delete cascade,
  name text not null,
  color text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- One expense = one purchase / receipt.
create table if not exists expenses (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  spent_on date not null default current_date,
  shop text,
  total numeric(10,2) not null,
  note text,
  source text not null default 'manual', -- manual | receipt
  created_at timestamptz not null default now()
);

-- Line items of an expense (filled by receipt scanning, or one line for manual entry).
create table if not exists expense_items (
  id uuid primary key default gen_random_uuid(),
  expense_id uuid not null references expenses(id) on delete cascade,
  profile_id uuid not null references profiles(id) on delete cascade,
  name text not null,
  amount numeric(10,2) not null,
  category_id uuid references categories(id) on delete set null
);

-- Learned mapping: receipt item text -> category ("MLEKO 3,5%" -> Dairy).
create table if not exists item_rules (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  item_key text not null,
  category_id uuid not null references categories(id) on delete cascade,
  unique (profile_id, item_key)
);

create index if not exists expenses_profile_date on expenses(profile_id, spent_on);
create index if not exists items_profile_cat on expense_items(profile_id, category_id);

alter table profiles enable row level security;
alter table categories enable row level security;
alter table expenses enable row level security;
alter table expense_items enable row level security;
alter table item_rules enable row level security;

create policy "own profile" on profiles for all using (id = auth.uid()) with check (id = auth.uid());
create policy "own categories" on categories for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy "own expenses" on expenses for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy "own items" on expense_items for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy "own rules" on item_rules for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());
alter table expense_items add column if not exists qty numeric(10,3) not null default 1;
