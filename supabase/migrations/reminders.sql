-- Calendar reminders (web push). Non-destructive, safe to run more than once.
alter table events add column if not exists remind_min int check (remind_min is null or remind_min >= 0); -- minutes before; null = no reminder
alter table profiles add column if not exists default_remind_min int check (default_remind_min is null or default_remind_min >= 0);
alter table profiles add column if not exists tz text not null default 'Europe/Ljubljana';

-- one row per phone/browser that allowed notifications
create table if not exists push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
alter table push_subscriptions enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'push_subscriptions' and policyname = 'own subscriptions') then
    create policy "own subscriptions" on push_subscriptions for all to authenticated
      using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));
  end if;
end $$;

-- which reminders were already sent (event + day), so none is sent twice
create table if not exists reminder_log (
  event_id uuid not null references events(id) on delete cascade,
  occurs_on date not null,
  sent_at timestamptz not null default now(),
  primary key (event_id, occurs_on)
);
alter table reminder_log enable row level security; -- no policies: only the server (service role) uses it

-- server-only settings (VAPID keys). RLS on with no policies = not readable from the app.
create table if not exists app_secrets (name text primary key, value text not null);
alter table app_secrets enable row level security;
