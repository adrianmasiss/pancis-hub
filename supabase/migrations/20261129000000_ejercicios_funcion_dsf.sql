-- La función de cada ejercicio según el Método DSF (ver
-- src/features/training/lib/dsf-functions.ts): qué subdivisión o acción
-- muscular trabaja, cuáles más de rebote, si es compuesto o aislado y en qué
-- parte del recorrido le cuesta más al músculo. Sirve para no repetir
-- ejercicios que estimulan igual, cubrir todas las subdivisiones en la
-- semana y sustituir por uno equivalente.
--
-- Los valores los llena 20261129000001 (generada por
-- scripts/clasificar-ejercicios.mts). La lista de funciones vive en el código
-- y no en un check: crecer la lista no debería pedir una migración.
alter table public.exercise_catalog
  add column if not exists dsf_function text,
  add column if not exists dsf_secondary text[] not null default '{}',
  add column if not exists dsf_kind text
    check (dsf_kind in ('compuesto', 'aislado')),
  add column if not exists dsf_profile text
    check (dsf_profile in ('estirado', 'medio', 'acortado'));

create index if not exists exercise_catalog_dsf_function_idx
  on public.exercise_catalog (dsf_function)
  where deleted_at is null;
