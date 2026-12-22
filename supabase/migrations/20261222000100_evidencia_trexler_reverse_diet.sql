-- Evidencia: texto de la biblioteca (2026-12-22).
-- Generada por scripts/evidencia-ams.mjs: no editar a mano.
--
-- Trexler 2014 respalda solo que la adaptación metabólica existe al hacer
-- dieta; el reverse diet queda «sin ensayos publicados que lo prueben»,
-- sin fuente verificada (decisión del dueño, 2026-12-22).
--
-- Crea 0 referencias nuevas en la biblioteca y actualiza resumen,
-- puntos, texto y lugar de las 1 cuyo texto cambió (el nivel y el
-- tema de esas no cambian). No borra filas ni cambia columnas.

-- 27. Trexler ET y cols. (2014). Metabolic adaptation to weight loss. J Int Soc Sports Nutr 11:7.
update public.research_sources set
  summary = 'Lo que sí existe es la adaptación metabólica al hacer dieta (Trexler 2014).',
  key_points = array['Regla del creador «Empujar el techo metabólico»: sin evidencia. Lo que sí existe es la adaptación metabólica al hacer dieta (Trexler 2014).', 'Regla del creador «El metabolismo se adapta en déficit»: respaldada. La adaptación metabólica existe al hacer dieta (Trexler 2014).']::text[],
  body = null,
  library_place = null
where in_library and (pmid = '24571926' or lower(doi) = lower('10.1186/1550-2783-11-7'));
