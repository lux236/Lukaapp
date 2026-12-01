-- Runs the bot-paper edge function (paper trading) every 15 minutes.
-- The key below is the public anon key (same one as in config.js), not a secret.
select cron.schedule('lukaapp-bot-paper', '*/15 * * * *', $$
  select net.http_post(
    url := 'https://psrjhqfppzmejcdhlxaw.supabase.co/functions/v1/bot-paper',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBzcmpocWZwcHptZWpjZGhseGF3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5NzI1OTksImV4cCI6MjExMTU0ODU5OX0.p2UvKMzQtKpAONMPKwMsohS83Uq8XADZ-yBeHstQqz0'),
    body := '{}'::jsonb)
$$);
