-- Several reminders per event (and as default). Old single columns are kept but no longer used.
alter table events add column if not exists remind_mins int[] not null default '{}';
alter table profiles add column if not exists default_remind_mins int[] not null default '{}';
update events set remind_mins = array[remind_min] where remind_min is not null and remind_mins = '{}';
update profiles set default_remind_mins = array[default_remind_min] where default_remind_min is not null and default_remind_mins = '{}';
alter table reminder_log add column if not exists remind_min int not null default 0;
alter table reminder_log drop constraint if exists reminder_log_pkey;
alter table reminder_log add primary key (event_id, occurs_on, remind_min);
