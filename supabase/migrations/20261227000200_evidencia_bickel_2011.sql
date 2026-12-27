-- Evidencia: texto de la biblioteca (2026-12-27).
-- Generada por scripts/evidencia-ams.mjs: no editar a mano.
--
-- Bickel y cols. 2011 (PMID 21131862), aprobado por el dueño: mantener lo
-- ganado con un tercio o un noveno de la dosis; respalda el modo viaje (VIAJE-01).
--
-- Crea 1 referencias nuevas en la biblioteca y actualiza resumen,
-- puntos, texto y lugar de las 0 cuyo texto cambió (el nivel y el
-- tema de esas no cambian). No borra filas ni cambia columnas.

-- 57. Bickel CS y cols. (2011). Exercise dosing to retain resistance training adaptations in young and older adults. (nueva)
update public.research_sources set
  title = 'Exercise dosing to retain resistance training adaptations in young and older adults',
  authors = 'Bickel CS, Cross JM, Bamman MM',
  year = 2011,
  journal = 'Med Sci Sports Exerc 43:1177-87',
  doi = '10.1249/MSS.0b013e318207c15d',
  pmid = '21131862',
  url = null,
  source_type = 'ensayo_controlado',
  evidence_grade = 'B',
  topic = 'entrenamiento',
  summary = 'Mantener lo ganado con menos entrenamiento. En 70 adultos que entrenaron 3 días por semana durante 16 semanas, bajar a un tercio o a un noveno de la dosis durante 32 semanas mantuvo la hipertrofia en los jóvenes (20–35 años); con un tercio, la fibra incluso creció un poco. En los mayores (60–75) no alcanzó. La fuerza se conservó casi toda, incluso sin entrenar. Respalda el modo viaje (VIAJE-01) por pocas semanas; el resumen no dice cuántas sesiones por semana eran (Bickel y cols., 2011; un ensayo aleatorizado). (Nivel B)',
  is_open_access = false,
  key_points = null,
  body = null,
  library_place = '§4 Hipertrofia (ganar músculo) › Frecuencia',
  in_library = true,
  verified_at = '2026-12-27'
where pmid = '21131862' or lower(doi) = lower('10.1249/MSS.0b013e318207c15d');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8001-6135dfdc18a0', 'Exercise dosing to retain resistance training adaptations in young and older adults', 'Bickel CS, Cross JM, Bamman MM', 2011, 'Med Sci Sports Exerc 43:1177-87', '10.1249/MSS.0b013e318207c15d', '21131862', null, 'ensayo_controlado', 'B', 'entrenamiento', 'Mantener lo ganado con menos entrenamiento. En 70 adultos que entrenaron 3 días por semana durante 16 semanas, bajar a un tercio o a un noveno de la dosis durante 32 semanas mantuvo la hipertrofia en los jóvenes (20–35 años); con un tercio, la fibra incluso creció un poco. En los mayores (60–75) no alcanzó. La fuerza se conservó casi toda, incluso sin entrenar. Respalda el modo viaje (VIAJE-01) por pocas semanas; el resumen no dice cuántas sesiones por semana eran (Bickel y cols., 2011; un ensayo aleatorizado). (Nivel B)', false, null, null, '§4 Hipertrofia (ganar músculo) › Frecuencia', true, '2026-12-27'
where not exists (select 1 from public.research_sources where pmid = '21131862' or lower(doi) = lower('10.1249/MSS.0b013e318207c15d'));
