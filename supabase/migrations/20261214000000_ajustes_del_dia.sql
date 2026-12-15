-- Paso 4 (especificación §4.6): ajustes por día desde «Hoy».
-- «Hice deporte extra» y «Tomé alcohol» cambian solo las metas de ESE día;
-- el objetivo guardado en nutrition_targets no se toca. Solo AGREGA una
-- tabla; RLS por dueño, como todo dato del usuario.
create table public.daily_target_adjustments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  -- Deporte extra: una actividad del Compendio 2024 (clave de `met` en
  -- reglas.json, la valida la app) con sus minutos, o lo que marca el reloj.
  extra_met text check (extra_met is null or char_length(extra_met) <= 40),
  extra_minutes integer check (extra_minutes is null or (extra_minutes > 0 and extra_minutes <= 600)),
  extra_watch_kcal integer check (extra_watch_kcal is null or (extra_watch_kcal > 0 and extra_watch_kcal <= 5000)),
  -- Alcohol en gramos de etanol (la app lo calcula de ml y % de alcohol).
  alcohol_g numeric(5, 1) check (alcohol_g is null or (alcohol_g > 0 and alcohol_g <= 500)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, date),
  check (extra_minutes is null or extra_met is not null)
);
alter table public.daily_target_adjustments enable row level security;
create policy "daily_target_adjustments_own" on public.daily_target_adjustments
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create trigger daily_target_adjustments_set_updated_at
  before update on public.daily_target_adjustments
  for each row execute function public.set_updated_at();
