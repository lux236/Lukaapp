-- Lidl Plus import every 4 days at 7:00 UTC (days 1, 5, 9 … 29 of each month). Anon key = public (as in config.js).
select cron.schedule('lukaapp-lidl-import', '0 7 */4 * *', $$
  select net.http_post(
    url := 'https://psrjhqfppzmejcdhlxaw.supabase.co/functions/v1/lidl-import',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBzcmpocWZwcHptZWpjZGhseGF3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5NzI1OTksImV4cCI6MjExMTU0ODU5OX0.p2UvKMzQtKpAONMPKwMsohS83Uq8XADZ-yBeHstQqz0'),
    body := '{}'::jsonb, timeout_milliseconds := 60000)
$$);
