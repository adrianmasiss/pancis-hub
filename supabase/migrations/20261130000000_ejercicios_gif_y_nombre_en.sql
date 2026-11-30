-- Animación y nombre en inglés de cada ejercicio.
--
-- gif_url  animación del movimiento (hasaneyldrm/exercises-dataset, media
--          © Gym visual, enlazada al repo original, no copiada). La ficha la
--          prefiere a las fotos porque enseña el movimiento completo.
-- name_en  nombre original en inglés, para que la búsqueda encuentre el
--          ejercicio en los dos idiomas. `name` queda siempre en español.
--
-- Los valores y la limpieza de duplicados van en 20261130000001 (generada
-- por scripts/unificar-catalogo.mts).
alter table public.exercise_catalog
  add column if not exists gif_url text,
  add column if not exists name_en text;
