-- Base de conocimiento del Método AMS (especificación §2, capa 2; paso 8).
--
-- Los tres documentos (base.md, plantillas.md y cientifica.md) partidos en
-- fragmentos etiquetados, con búsqueda de texto completo de PostgreSQL
-- (DECISIONS.md, paso 2, decisión 8: los embeddings quedan para después).
--
-- Cada versión de los documentos se identifica por su huella (`docs_hash`)
-- y lleva la `kb_version` de reglas.json. La app la carga sola la primera vez
-- que la necesita (kb_cargar, solo con la llave de servicio): al reemplazar
-- los documentos y correr `npm run metodo`, el despliegue siguiente indexa la
-- versión nueva sin otra migración. Las versiones anteriores se conservan.
--
-- No hay datos de usuarios: lectura para cualquier sesión, escritura solo por
-- la función de carga.

-- Sin tildes y en minúsculas, igual que `normalize` en el código. translate()
-- es inmutable (unaccent no lo es), así que sirve en una columna generada.
create or replace function public.kb_plano(t text)
returns text
language sql
immutable
parallel safe
set search_path = pg_catalog
as $$
  select lower(translate(coalesce(t, ''),
    'ÁÉÍÓÚÜÑáéíóúüñ', 'AEIOUUNaeiouun'));
$$;

create table public.knowledge_versions (
  docs_hash text primary key,
  kb_version text not null,
  chunk_count integer not null check (chunk_count > 0),
  loaded_at timestamptz not null default now()
);

comment on table public.knowledge_versions is
  'Versiones indexadas de los documentos del Método AMS (huella de los .md y kb_version de reglas.json).';

create table public.knowledge_chunks (
  docs_hash text not null
    references public.knowledge_versions (docs_hash) on delete cascade,
  key text not null,
  kb_version text not null,
  doc text not null check (doc in ('base', 'plantillas', 'cientifica')),
  section_id text not null,
  section text not null,
  subsection text,
  topics text[] not null,
  kind text not null
    check (kind in ('regla_coach', 'evidencia', 'plantilla', 'qa', 'glosario')),
  critical boolean not null default false,
  content text not null,
  words integer not null,
  search tsvector generated always as (
    setweight(to_tsvector('spanish',
      public.kb_plano(section || ' ' || coalesce(subsection, ''))), 'A')
    || setweight(to_tsvector('spanish', public.kb_plano(content)), 'B')
  ) stored,
  primary key (docs_hash, key)
);

comment on table public.knowledge_chunks is
  'Fragmentos etiquetados de base.md, plantillas.md y cientifica.md (especificación §2) con su índice de texto completo.';

create index knowledge_chunks_search_idx
  on public.knowledge_chunks using gin (search);

alter table public.knowledge_versions enable row level security;
alter table public.knowledge_chunks enable row level security;

create policy knowledge_versions_read on public.knowledge_versions
  for select to authenticated using (true);
create policy knowledge_chunks_read on public.knowledge_chunks
  for select to authenticated using (true);

grant select on public.knowledge_versions, public.knowledge_chunks
  to authenticated;

-- Carga atómica de una versión: la fila de versión y sus fragmentos en la
-- misma transacción, para que una búsqueda nunca vea una versión a medias.
-- Idempotente: si la huella ya está, no hace nada.
create or replace function public.kb_cargar(
  p_docs_hash text,
  p_kb_version text,
  p_chunks jsonb
)
returns integer
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  n integer;
begin
  if exists (select 1 from knowledge_versions where docs_hash = p_docs_hash) then
    return 0;
  end if;
  n := jsonb_array_length(p_chunks);
  insert into knowledge_versions (docs_hash, kb_version, chunk_count)
  values (p_docs_hash, p_kb_version, n)
  on conflict (docs_hash) do nothing;
  if not found then
    return 0;
  end if;
  insert into knowledge_chunks
    (docs_hash, key, kb_version, doc, section_id, section, subsection,
     topics, kind, critical, content, words)
  select p_docs_hash, c.key, p_kb_version, c.doc, c.section_id, c.section,
         c.subsection, c.topics, c.kind, c.critical, c.content, c.words
  from jsonb_to_recordset(p_chunks) as c(
    key text, doc text, section_id text, section text, subsection text,
    topics text[], kind text, critical boolean, content text, words integer);
  return n;
end;
$$;

revoke all on function public.kb_cargar(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.kb_cargar(text, text, jsonb) to service_role;

-- Búsqueda: cualquier término de la pregunta (OR), ordenado por relevancia
-- (más términos y en el título, más arriba). Las secciones críticas no se
-- buscan: la app las incluye siempre. Devuelve solo claves y puntaje; el
-- texto lo tiene la app de la misma versión.
create or replace function public.kb_buscar(
  p_query text,
  p_docs_hash text,
  p_topics text[] default null,
  p_limit integer default 8
)
returns table (key text, rank real)
language sql
stable
security invoker
set search_path = public, pg_catalog
as $$
  with q as (
    select nullif(string_agg(quote_literal(l), ' | '), '')::tsquery as tsq
    from unnest(tsvector_to_array(
      to_tsvector('spanish', public.kb_plano(p_query)))) as l
  )
  select c.key, ts_rank_cd(c.search, q.tsq, 1) as rank
  from public.knowledge_chunks c, q
  where c.docs_hash = p_docs_hash
    and not c.critical
    and q.tsq is not null
    and c.search @@ q.tsq
    and (p_topics is null or c.topics && p_topics)
  order by rank desc, c.key
  limit least(greatest(p_limit, 1), 20);
$$;

grant execute on function public.kb_buscar(text, text, text[], integer)
  to authenticated;
