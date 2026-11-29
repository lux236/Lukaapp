-- Finance: income. Non-destructive, safe to run more than once.
-- Categories get a kind so income categories stay apart from expense ones.
alter table categories add column if not exists kind text not null default 'expense'
  check (kind in ('expense', 'income'));

-- One income = one amount received (salary, other).
create table if not exists incomes (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  received_on date not null default current_date,
  amount numeric(10,2) not null check (amount > 0),
  category_id uuid references categories(id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);
create index if not exists incomes_profile_date on incomes(profile_id, received_on);
alter table incomes enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'incomes' and policyname = 'own incomes') then
    create policy "own incomes" on incomes for all to authenticated
      using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));
  end if;
end $$;
