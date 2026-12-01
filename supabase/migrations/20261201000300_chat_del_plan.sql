-- Chat del plan (Guía §16): propuestas de cambio sobre una dieta y la
-- conversación anclada a ella. Nada se aplica sin «Confirmar».

create table public.plan_proposals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  template_id uuid not null references public.diet_templates (id) on delete cascade,
  status text not null default 'abierta'
    check (status in ('abierta', 'confirmada', 'descartada')),
  scope text not null default 'base' check (scope in ('base', 'hoy')),
  -- Operaciones (lib/plan-edit.ts), con los alimentos ya resueltos a su id.
  ops jsonb not null default '[]'::jsonb,
  reason text,
  -- La IA ya preguntó «¿Confirmas?»: un «sí» escrito la aplica (§16.11).
  awaiting_confirmation boolean not null default false,
  -- Versiones de la dieta antes y después de aplicarla (para deshacer).
  version_before integer,
  version_after integer,
  -- Lo que cambió al aplicarla (líneas y totales), para mostrarlo después.
  applied jsonb,
  origin text not null default 'chat' check (origin in ('chat', 'coach')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index plan_proposals_open_idx
  on public.plan_proposals (user_id, template_id)
  where status = 'abierta';

create table public.plan_chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  template_id uuid not null references public.diet_templates (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) <= 4000),
  proposal_id uuid references public.plan_proposals (id) on delete set null,
  created_at timestamptz not null default now()
);
create index plan_chat_messages_idx
  on public.plan_chat_messages (template_id, created_at);

alter table public.plan_proposals enable row level security;
alter table public.plan_chat_messages enable row level security;

create policy "plan_proposals_own" on public.plan_proposals
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "plan_chat_messages_own" on public.plan_chat_messages
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create trigger plan_proposals_set_updated_at
  before update on public.plan_proposals
  for each row execute function public.set_updated_at();
