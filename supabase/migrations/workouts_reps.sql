-- Rep counter results in the workout log.
alter table workouts add column if not exists exercise text;
alter table workouts add column if not exists reps int;
alter table workouts drop constraint if exists workouts_kind_check;
alter table workouts add constraint workouts_kind_check check (kind in ('hiit', 'warmup', 'reps'));
