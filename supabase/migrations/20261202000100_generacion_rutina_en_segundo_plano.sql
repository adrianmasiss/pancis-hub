-- Generar la rutina con IA en segundo plano (dic 2026). Tarda de 1 a 4
-- minutos: la persona puede salir y la app le avisa al terminar. Cada
-- generación es una fila con su etapa, para la barra de avance y el aviso.

create table public.routine_generation_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'en_curso'
    check (status in ('en_curso', 'lista', 'fallo')),
  -- Etapa visible: leyendo, eligiendo, generando, revisando, corrigiendo,
  -- guardando (features/training/lib/generation-job.ts).
  stage text not null default 'leyendo',
  plan_id uuid references public.workout_plans (id) on delete set null,
  error text,
  -- Pidió aviso push (salió de la app con la generación en curso).
  notify boolean not null default false,
  -- Ya vio el resultado (aviso dentro de la app o abrió la rutina).
  seen_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index routine_generation_jobs_user_idx
  on public.routine_generation_jobs (user_id, created_at desc);

alter table public.routine_generation_jobs enable row level security;

create policy "routine_generation_jobs_own" on public.routine_generation_jobs
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create trigger routine_generation_jobs_set_updated_at
  before update on public.routine_generation_jobs
  for each row execute function public.set_updated_at();
