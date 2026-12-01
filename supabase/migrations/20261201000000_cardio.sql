-- Cardio: sesiones aparte de la rutina de pesas.
--
-- El Método DSF suma 2–3 días de cardio o deporte por semana, en la
-- modalidad que se disfrute, sin llevar pesas y cardio al máximo a la vez.
-- Cada sesión guarda qué se hizo, cuánto y a qué intensidad; las kcal se
-- estiman al guardar (MET del Compendium × peso × horas, ver
-- src/features/cardio/lib/met.ts) y quedan fijas aunque el peso cambie.

create table public.cardio_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  performed_on date not null,
  -- Clave de la actividad en met.ts («bici_estatica», «caminadora_inclinada»…).
  activity text not null check (char_length(activity) between 2 and 40),
  intensity text not null check (intensity in ('suave', 'moderada', 'fuerte')),
  minutes smallint not null check (minutes between 1 and 600),
  -- Valor MET usado y peso con el que se calculó: para poder explicar la cifra.
  met numeric(4, 1) not null check (met > 0),
  weight_kg numeric(5, 1) not null check (weight_kg > 0),
  kcal numeric(6, 1) not null check (kcal >= 0),
  notes text check (char_length(notes) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index cardio_sessions_user_date
  on public.cardio_sessions (user_id, performed_on desc)
  where deleted_at is null;

create trigger cardio_sessions_set_updated_at
  before update on public.cardio_sessions
  for each row execute function public.set_updated_at();

alter table public.cardio_sessions enable row level security;

create policy "cardio_sessions_select_own" on public.cardio_sessions
  for select to authenticated using (user_id = (select auth.uid()));
create policy "cardio_sessions_insert_own" on public.cardio_sessions
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "cardio_sessions_update_own" on public.cardio_sessions
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
