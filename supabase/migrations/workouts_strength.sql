-- Strength sessions from the workout coach (exercise = 'A' or 'B'). Widens the kind check only.
alter table workouts drop constraint if exists workouts_kind_check;
alter table workouts add constraint workouts_kind_check check (kind in ('hiit', 'warmup', 'reps', 'strength'));
