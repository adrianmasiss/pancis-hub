-- Check-in semanal (Guía §8.1): los pasos del día, a mano o del reloj.
alter table public.daily_checkins
  add column if not exists steps integer check (steps is null or (steps >= 0 and steps <= 100000));
