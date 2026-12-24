-- Evidencia: texto de la biblioteca (2026-12-24).
-- Generada por scripts/evidencia-ams.mjs: no editar a mano.
--
-- Compendio de actividades 2024 (Herrmann y cols., PMID 38242596), aprobado
-- por el dueño: «subir pasos aumenta el gasto», en adultos de 19 a 59 años.
--
-- Crea 1 referencias nuevas en la biblioteca y actualiza resumen,
-- puntos, texto y lugar de las 0 cuyo texto cambió (el nivel y el
-- tema de esas no cambian). No borra filas ni cambia columnas.

-- 78. Herrmann SD y cols. (2024). 2024 Adult Compendium of Physical Activities: a third update of the energy costs o (nueva)
update public.research_sources set
  title = '2024 Adult Compendium of Physical Activities: A third update of the energy costs of human activities',
  authors = 'Herrmann SD, Willis EA, Ainsworth BE, Barreira TV, Hastert M, Kracht CL y cols.',
  year = 2024,
  journal = 'J Sport Health Sci 13:6-12',
  doi = '10.1016/j.jshs.2023.10.010',
  pmid = '38242596',
  url = null,
  source_type = 'guia_oficial',
  evidence_grade = null,
  topic = 'entrenamiento',
  summary = 'Subir pasos aumenta el gasto: en adultos de 19 a 59 años, caminar en la calle gasta 3,8 MET a paso moderado y 4,8 MET a paso rápido (Herrmann 2024).',
  is_open_access = true,
  key_points = array['Regla del creador «Ante estancamiento, subir pasos antes que bajar comida»: respaldada. Subir pasos aumenta el gasto: en adultos de 19 a 59 años, caminar en la calle gasta 3,8 MET a paso moderado y 4,8 MET a paso rápido (Herrmann 2024).']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-24'
where pmid = '38242596' or lower(doi) = lower('10.1016/j.jshs.2023.10.010');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8001-78b01dae0b53', '2024 Adult Compendium of Physical Activities: A third update of the energy costs of human activities', 'Herrmann SD, Willis EA, Ainsworth BE, Barreira TV, Hastert M, Kracht CL y cols.', 2024, 'J Sport Health Sci 13:6-12', '10.1016/j.jshs.2023.10.010', '38242596', null, 'guia_oficial', null, 'entrenamiento', 'Subir pasos aumenta el gasto: en adultos de 19 a 59 años, caminar en la calle gasta 3,8 MET a paso moderado y 4,8 MET a paso rápido (Herrmann 2024).', true, array['Regla del creador «Ante estancamiento, subir pasos antes que bajar comida»: respaldada. Subir pasos aumenta el gasto: en adultos de 19 a 59 años, caminar en la calle gasta 3,8 MET a paso moderado y 4,8 MET a paso rápido (Herrmann 2024).']::text[], null, null, true, '2026-12-24'
where not exists (select 1 from public.research_sources where pmid = '38242596' or lower(doi) = lower('10.1016/j.jshs.2023.10.010'));
