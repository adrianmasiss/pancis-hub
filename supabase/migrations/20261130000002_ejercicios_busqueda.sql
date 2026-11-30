-- Texto de búsqueda de cada ejercicio: nombre en español y en inglés, en
-- minúsculas y sin tildes. Así «biceps», «bíceps» y «dumbbell curl»
-- encuentran el mismo ejercicio. translate() es inmutable (unaccent no), por
-- eso puede ir en una columna generada.
alter table public.exercise_catalog
  add column if not exists search_text text
  generated always as (
    lower(translate(
      name || ' ' || coalesce(name_en, ''),
      'áéíóúüñÁÉÍÓÚÜÑ',
      'aeiouunAEIOUUN'
    ))
  ) stored;

create extension if not exists pg_trgm with schema extensions;
create index if not exists exercise_catalog_search_text_trgm
  on public.exercise_catalog using gin (search_text extensions.gin_trgm_ops)
  where deleted_at is null;
