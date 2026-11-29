-- Runs the send-reminders edge function every minute (free tier: ~43k calls/month, limit is 500k).
-- The key below is the public anon key (same one as in config.js), not a secret.
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule('lukaapp-reminders', '* * * * *', $$
  select net.http_post(
    url := 'https://psrjhqfppzmejcdhlxaw.supabase.co/functions/v1/send-reminders',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBzcmpocWZwcHptZWpjZGhseGF3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5NzI1OTksImV4cCI6MjExMTU0ODU5OX0.p2UvKMzQtKpAONMPKwMsohS83Uq8XADZ-yBeHstQqz0'),
    body := '{}'::jsonb)
$$);
