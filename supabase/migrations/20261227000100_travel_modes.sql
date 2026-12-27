-- Modo viaje (VIAJE-01, Método AMS 2026.12.27).
--
-- De viaje o vacaciones (hasta `viaje.semanas_max` semanas de reglas.json),
-- la persona entrena con una rutina aparte de cuerpo completo 2 veces por
-- semana con el equipo del hotel y come en mantenimiento. Su rutina normal y
-- sus objetivos no se borran ni se editan: la rutina de viaje es otro
-- workout_plan (origin 'ia', con ai_inputs.engine.travel = true; no toca
-- workout_plans_origin_check) que queda activo mientras dura el viaje, y
-- al volver se reactiva la de antes (VIAJE-FIN-01), siempre con el antes y
-- el después y la confirmación de la persona.
--
-- Esta tabla guarda el viaje y a qué volver. Los límites de fechas
-- (duración máxima) se validan en el código con reglas.json, no aquí, para
-- que no haya números del método escritos en SQL.

create table public.travel_modes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  starts_on date not null,
  ends_on date not null,
  -- Preajuste del equipo del hotel (equipment.ts) y los ítems que salieron.
  equipment_preset text not null check (char_length(equipment_preset) between 2 and 40),
  inventory jsonb not null default '[]'::jsonb check (jsonb_typeof(inventory) = 'array'),
  -- La rutina de viaje y la que estaba activa antes (para volver a ella).
  travel_plan_id uuid references public.workout_plans (id) on delete set null,
  previous_plan_id uuid references public.workout_plans (id) on delete set null,
  status text not null default 'activo' check (status in ('activo', 'terminado')),
  ended_at timestamptz,
  kb_version text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint travel_modes_fechas check (ends_on >= starts_on)
);

comment on table public.travel_modes is
  'Modo viaje (VIAJE-01): fechas, equipo del hotel, rutina de viaje y la rutina a la que se vuelve.';

-- Un solo viaje activo por persona.
create unique index travel_modes_un_activo
  on public.travel_modes (user_id)
  where status = 'activo';

create index travel_modes_user_created
  on public.travel_modes (user_id, created_at desc);

create trigger travel_modes_set_updated_at
  before update on public.travel_modes
  for each row execute function public.set_updated_at();

alter table public.travel_modes enable row level security;

-- Solo sus propios viajes, y solo apuntando a rutinas suyas.
create policy "travel_modes_select_own" on public.travel_modes
  for select to authenticated using (user_id = (select auth.uid()));
create policy "travel_modes_insert_own" on public.travel_modes
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and (travel_plan_id is null or exists (
      select 1 from public.workout_plans p
      where p.id = travel_plan_id and p.user_id = (select auth.uid())))
    and (previous_plan_id is null or exists (
      select 1 from public.workout_plans p
      where p.id = previous_plan_id and p.user_id = (select auth.uid())))
  );
create policy "travel_modes_update_own" on public.travel_modes
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and (travel_plan_id is null or exists (
      select 1 from public.workout_plans p
      where p.id = travel_plan_id and p.user_id = (select auth.uid())))
    and (previous_plan_id is null or exists (
      select 1 from public.workout_plans p
      where p.id = previous_plan_id and p.user_id = (select auth.uid())))
  );
create policy "travel_modes_delete_own" on public.travel_modes
  for delete to authenticated using (user_id = (select auth.uid()));
