-- "Ne želi" in Delo: row hidden in the app; the next check writes the status into the sales site's activity log
alter table work_leads drop constraint if exists work_leads_status_check;
alter table work_leads add constraint work_leads_status_check check (status in ('call','busy','sold','declined'));
alter table work_leads add column if not exists declined_logged_at timestamptz;
