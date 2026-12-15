-- Chat de la rutina (especificación §8): propuestas de cambio sobre una
-- rutina y la conversación anclada a ella. Mismo flujo que el chat de la
-- dieta (20261201000300): nada se aplica sin «Confirmar», y cada cambio
-- aplicado guarda versiones antes y después para poder deshacerlo.
-- Solo tablas nuevas; no toca columnas existentes.

create table public.routine_proposals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  plan_id uuid not null references public.workout_plans (id) on delete cascade,
  status text not null default 'abierta'
    check (status in ('abierta', 'confirmada', 'descartada')),
  -- Operaciones (lib/routine-edit.ts), con los ejercicios ya resueltos a su id.
  ops jsonb not null default '[]'::jsonb,
  reason text,
  -- La IA ya preguntó «¿Confirmas?»: un «sí» escrito la aplica.
  awaiting_confirmation boolean not null default false,
  -- Versiones de la rutina (workout_plan_versions) antes y después.
  version_before integer,
  version_after integer,
  -- Lo que cambió al aplicarla (diferencias y volumen), para mostrarlo después.
  applied jsonb,
  origin text not null default 'chat'
    check (origin in ('chat', 'copiloto', 'recalculo')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index routine_proposals_open_idx
  on public.routine_proposals (user_id, plan_id)
  where status = 'abierta';

create table public.routine_chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  plan_id uuid not null references public.workout_plans (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) <= 4000),
  proposal_id uuid references public.routine_proposals (id) on delete set null,
  created_at timestamptz not null default now()
);
create index routine_chat_messages_idx
  on public.routine_chat_messages (plan_id, created_at);

alter table public.routine_proposals enable row level security;
alter table public.routine_chat_messages enable row level security;

create policy "routine_proposals_own" on public.routine_proposals
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "routine_chat_messages_own" on public.routine_chat_messages
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create trigger routine_proposals_set_updated_at
  before update on public.routine_proposals
  for each row execute function public.set_updated_at();
