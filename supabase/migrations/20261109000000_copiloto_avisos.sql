-- Aviso push cuando el copiloto termina de contestar con la app cerrada
-- (nov 2026). Cada pregunta del telefono lleva un id; si la persona sale de
-- la app mientras espera, el telefono marca `notify`. Quien llegue segundo
-- (la respuesta o la marca) reclama `notified_at` y manda un solo aviso.
--
-- La respuesta completa queda aqui para recuperarla al volver: el telefono
-- suele cortar la conexion de una app en segundo plano, y sin esto la
-- respuesta se perdia aunque el servidor la hubiera terminado.

create table public.copilot_requests (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  question text,
  reply jsonb,
  conversation_id uuid references public.ai_conversations (id) on delete set null,
  notify boolean not null default false,
  notified_at timestamptz,
  created_at timestamptz not null default now()
);

create index copilot_requests_user_idx
  on public.copilot_requests (user_id, created_at);

alter table public.copilot_requests enable row level security;

create policy "copilot_requests_own" on public.copilot_requests
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
