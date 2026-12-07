-- Paso 2 (especificación §3.4, §6.2, §5.5, §2): lo que el perfil y los planes
-- necesitan para los motores de los pasos 3 a 8. Solo AGREGA tablas y
-- columnas; no modifica ninguna existente. RLS en todo dato del usuario.
--
-- Nota: el check-in de hambre y estrés (especificación §7.3) no necesita
-- migración: daily_checkins ya tiene hunger y stress (1–5). Falta leerlos
-- (paso 6).

-- ───────────────────────────────── catálogo de equipo (referencia)
-- Ids de docs/contexto/02-biblioteca-ejercicios/catalogo_equipo.csv, los
-- mismos de exercise_catalog.equipment_required. Lectura para todos.
create table public.equipment_items (
  id text primary key,
  group_id text not null check (group_id in (
    'peso_libre', 'bancos_estaciones', 'poleas', 'maquinas_torso',
    'maquinas_pierna', 'accesorios', 'cardio', 'otros')),
  label text not null,
  -- Cuántos ejercicios activos lo usan (dic 2026), para ordenar en la interfaz.
  exercise_count integer not null default 0 check (exercise_count >= 0),
  sort_order smallint not null
);
alter table public.equipment_items enable row level security;
create policy "equipment_items_read_all" on public.equipment_items
  for select to authenticated using (true);

insert into public.equipment_items (id, group_id, label, exercise_count, sort_order) values
  ('barra_olimpica', 'peso_libre', 'Barra olímpica', 261, 1),
  ('discos', 'peso_libre', 'Discos', 264, 2),
  ('barra_z', 'peso_libre', 'Barra Z', 26, 3),
  ('trap_bar', 'peso_libre', 'Barra hexagonal (trap bar)', 1, 4),
  ('mancuernas', 'peso_libre', 'Mancuernas', 316, 5),
  ('kettlebell', 'peso_libre', 'Kettlebell', 59, 6),
  ('landmine', 'peso_libre', 'Landmine', 7, 7),
  ('banco_plano', 'bancos_estaciones', 'Banco plano', 123, 8),
  ('banco_ajustable', 'bancos_estaciones', 'Banco ajustable', 47, 9),
  ('banco_declinado', 'bancos_estaciones', 'Banco declinado', 24, 10),
  ('banco_predicador', 'bancos_estaciones', 'Banco predicador (Scott)', 14, 11),
  ('rack_sentadilla', 'bancos_estaciones', 'Rack de sentadilla', 36, 12),
  ('smith', 'bancos_estaciones', 'Máquina Smith', 54, 13),
  ('barra_dominadas', 'bancos_estaciones', 'Barra de dominadas', 50, 14),
  ('paralelas_fondos', 'bancos_estaciones', 'Paralelas para fondos', 17, 15),
  ('banco_romano_45', 'bancos_estaciones', 'Banco romano 45°', 1, 16),
  ('ghd', 'bancos_estaciones', 'GHD', 1, 17),
  ('cajon_step', 'bancos_estaciones', 'Cajón o step', 30, 18),
  ('polea_alta', 'poleas', 'Polea alta', 66, 19),
  ('polea_baja', 'poleas', 'Polea baja', 82, 20),
  ('polea_doble_crossover', 'poleas', 'Poleas cruzadas (crossover)', 44, 21),
  ('remo_sentado_polea', 'poleas', 'Remo sentado en polea', 14, 22),
  ('press_pecho_maquina', 'maquinas_torso', 'Press de pecho en máquina', 7, 23),
  ('pec_deck', 'maquinas_torso', 'Pec deck', 5, 24),
  ('press_hombro_maquina', 'maquinas_torso', 'Press de hombro en máquina', 4, 25),
  ('elevacion_lateral_maquina', 'maquinas_torso', 'Elevación lateral en máquina', 1, 26),
  ('remo_maquina', 'maquinas_torso', 'Remo en máquina', 15, 27),
  ('remo_barra_t', 'maquinas_torso', 'Remo en barra T', 0, 28),
  ('pullover_maquina', 'maquinas_torso', 'Pullover en máquina', 1, 29),
  ('dominadas_asistidas_maquina', 'maquinas_torso', 'Dominadas asistidas en máquina', 4, 30),
  ('curl_biceps_maquina', 'maquinas_torso', 'Curl de bíceps en máquina', 5, 31),
  ('triceps_maquina', 'maquinas_torso', 'Tríceps en máquina', 2, 32),
  ('abdominal_maquina', 'maquinas_torso', 'Abdominal en máquina', 3, 33),
  ('fondos_maquina', 'maquinas_torso', 'Fondos en máquina', 3, 34),
  ('jalon_maquina', 'maquinas_torso', 'Jalón en máquina', 4, 35),
  ('prensa_piernas', 'maquinas_pierna', 'Prensa de piernas', 14, 36),
  ('hack_squat', 'maquinas_pierna', 'Hack squat', 6, 37),
  ('sentadilla_pendulo_o_cinturon', 'maquinas_pierna', 'Sentadilla péndulo o con cinturón', 3, 38),
  ('extension_cuadriceps', 'maquinas_pierna', 'Extensión de cuádriceps', 3, 39),
  ('curl_femoral_sentado', 'maquinas_pierna', 'Curl femoral sentado', 2, 40),
  ('curl_femoral_acostado', 'maquinas_pierna', 'Curl femoral acostado', 7, 41),
  ('curl_femoral_de_pie', 'maquinas_pierna', 'Curl femoral de pie', 0, 42),
  ('hip_thrust_maquina', 'maquinas_pierna', 'Hip thrust en máquina', 0, 43),
  ('abductores_maquina', 'maquinas_pierna', 'Abductores en máquina', 2, 44),
  ('aductores_maquina', 'maquinas_pierna', 'Aductores en máquina', 2, 45),
  ('gluteo_patada_maquina', 'maquinas_pierna', 'Patada de glúteo en máquina', 1, 46),
  ('gemelo_pie_maquina', 'maquinas_pierna', 'Gemelo de pie en máquina', 4, 47),
  ('gemelo_sentado_maquina', 'maquinas_pierna', 'Gemelo sentado en máquina', 3, 48),
  ('hiperextension_maquina', 'maquinas_pierna', 'Hiperextensión en máquina', 1, 49),
  ('bandas_elasticas', 'accesorios', 'Bandas elásticas', 86, 50),
  ('minibandas', 'accesorios', 'Minibandas', 1, 51),
  ('trx_suspension', 'accesorios', 'TRX o suspensión', 7, 52),
  ('balon_medicinal', 'accesorios', 'Balón medicinal', 14, 53),
  ('fitball', 'accesorios', 'Fitball', 95, 54),
  ('bosu', 'accesorios', 'Bosu', 4, 55),
  ('rueda_abdominal', 'accesorios', 'Rueda abdominal', 8, 56),
  ('cuerda_saltar', 'accesorios', 'Cuerda para saltar', 2, 57),
  ('chaleco_lastre', 'accesorios', 'Chaleco con lastre', 11, 58),
  ('cadenas', 'accesorios', 'Cadenas', 5, 59),
  ('rodillo_espuma', 'accesorios', 'Rodillo de espuma', 12, 60),
  ('anillas', 'accesorios', 'Anillas', 1, 61),
  ('cuerda_trepar', 'accesorios', 'Cuerda para trepar', 1, 62),
  ('trineo', 'accesorios', 'Trineo', 7, 63),
  ('cuerdas_batalla', 'accesorios', 'Cuerdas de batalla', 1, 64),
  ('caminadora', 'cardio', 'Caminadora', 4, 65),
  ('bicicleta_estatica', 'cardio', 'Bicicleta estática', 8, 66),
  ('eliptica', 'cardio', 'Elíptica', 2, 67),
  ('remo_ergometro', 'cardio', 'Remo ergómetro', 1, 68),
  ('escaladora', 'cardio', 'Escaladora', 3, 69),
  ('ski_ergometro', 'cardio', 'Ski ergómetro', 1, 70),
  ('implementos_strongman', 'otros', 'Implementos de strongman', 21, 71),
  ('soga_o_toalla', 'accesorios', 'Soga o toalla', 7, 72),
  ('maquina_especifica', 'otros', 'Otra máquina específica', 39, 73)
on conflict (id) do nothing;

-- ───────────────────────────────── inventario por lugar (§3.4)
create table public.user_equipment_inventories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  location text not null check (location in ('gimnasio', 'casa')),
  -- Preajuste del que partió (se puede editar ítem por ítem después).
  preset text check (preset in (
    'gimnasio_completo', 'gimnasio_basico', 'casa_mancuernas', 'peso_corporal_bandas')),
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array'),
  -- Detalles que cambian el plan en casa.
  max_dumbbell_kg numeric(5, 1) check (max_dumbbell_kg is null or (max_dumbbell_kg > 0 and max_dumbbell_kg <= 200)),
  max_kettlebell_kg numeric(5, 1) check (max_kettlebell_kg is null or (max_kettlebell_kg > 0 and max_kettlebell_kg <= 200)),
  dumbbells_adjustable boolean,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, location)
);
create index user_equipment_inventories_items_gin
  on public.user_equipment_inventories using gin (items);
alter table public.user_equipment_inventories enable row level security;
create policy "user_equipment_inventories_own" on public.user_equipment_inventories
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create trigger user_equipment_inventories_set_updated_at
  before update on public.user_equipment_inventories
  for each row execute function public.set_updated_at();

-- Solo ids del catálogo de equipo: el filtro duro del motor
-- (equipment_required <@ items) depende de que coincidan.
create function public.check_equipment_items()
returns trigger
language plpgsql
set search_path = ''
as $$
declare desconocido text;
begin
  select e into desconocido
  from jsonb_array_elements_text(new.items) as e
  where not exists (select 1 from public.equipment_items i where i.id = e)
  limit 1;
  if desconocido is not null then
    raise exception 'Equipo desconocido en el inventario: %', desconocido;
  end if;
  return new;
end;
$$;
create trigger user_equipment_inventories_check_items
  before insert or update of items on public.user_equipment_inventories
  for each row execute function public.check_equipment_items();

-- ───────────────────────────────── respuestas del cuestionario, versionadas (§3, §12)
-- Cada envío es una versión nueva e inmutable: así un plan puede decir con
-- qué respuestas se generó. Se puede borrar (privacidad), no editar.
create table public.questionnaire_responses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('registro', 'rutina', 'dieta')),
  version integer not null check (version > 0),
  answers jsonb not null check (jsonb_typeof(answers) = 'object'),
  kb_version text,
  created_at timestamptz not null default now(),
  unique (user_id, kind, version)
);
alter table public.questionnaire_responses enable row level security;
create policy "questionnaire_responses_select_own" on public.questionnaire_responses
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "questionnaire_responses_insert_own" on public.questionnaire_responses
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "questionnaire_responses_delete_own" on public.questionnaire_responses
  for delete to authenticated using ((select auth.uid()) = user_id);

-- ───────────────────────────────── semilla y versión de la base (§6.2, §2)
-- Semilla fija derivada del id: el mismo usuario recibe siempre lo mismo y
-- otro con el mismo perfil, una combinación distinta (especificación §6.2).
alter table public.profiles
  add column plan_seed bigint generated always as (hashtextextended(id::text, 0)) stored,
  add column kb_version text;
comment on column public.profiles.plan_seed is 'Semilla de variación controlada (especificación §6.2). Derivada del id: no cambia.';
comment on column public.profiles.kb_version is 'Versión de reglas.json con la que se calculó el perfil base.';

alter table public.workout_plans
  add column kb_version text,
  add column plan_seed bigint;
alter table public.diet_templates
  add column kb_version text,
  add column plan_seed bigint;
alter table public.nutrition_targets
  add column kb_version text;
comment on column public.workout_plans.kb_version is 'Versión de reglas.json con la que se generó (aviso «Hay una actualización del método», §2).';
comment on column public.diet_templates.kb_version is 'Versión de reglas.json con la que se generó (§2).';
comment on column public.nutrition_targets.kb_version is 'Versión de reglas.json con la que se calcularon los objetivos (§2).';

-- Los objetivos ya guardaban la versión dentro de calculation_inputs.
update public.nutrition_targets
set kb_version = calculation_inputs ->> 'rulesVersion'
where kb_version is null and calculation_inputs ? 'rulesVersion';

-- ───────────────────────────────── RIR y descanso como rangos (RUT-RANGOS-01, §5.5)
-- Columnas NUEVAS: target_rir y rest_seconds no se tocan. Null = la rutina
-- todavía usa el valor único.
alter table public.workout_plan_exercises
  add column target_rir_min numeric(3, 1) check (target_rir_min is null or target_rir_min >= 0),
  add column target_rir_max numeric(3, 1) check (target_rir_max is null or target_rir_max >= 0),
  add column rest_seconds_min integer check (rest_seconds_min is null or rest_seconds_min >= 0),
  add column rest_seconds_max integer check (rest_seconds_max is null or rest_seconds_max >= 0),
  add constraint workout_plan_exercises_rir_range check (
    target_rir_min is null or target_rir_max is null or target_rir_min <= target_rir_max),
  add constraint workout_plan_exercises_rest_range check (
    rest_seconds_min is null or rest_seconds_max is null or rest_seconds_min <= rest_seconds_max);
