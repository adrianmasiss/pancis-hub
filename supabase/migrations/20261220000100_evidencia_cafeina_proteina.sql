-- Evidencia: texto de la biblioteca (2026-12-20).
-- Generada por scripts/evidencia-ams.mjs: no editar a mano.
--
-- Cafeína según la dosis (Gardiner 2023) y la proteína en déficit
-- (2,0–2,4 g/kg) marcada como regla del coach, no como evidencia.
--
-- Solo actualiza resumen, puntos, texto y lugar de las 1 referencias
-- cuyo texto cambió (las filas las creó 20261206000000; el nivel y el tema no
-- cambian). No crea filas ni cambia columnas.

-- 74. Gardiner C y cols. (2023). The effect of caffeine on subsequent sleep. Sleep Med Rev 69:101764.
update public.research_sources set
  summary = 'Un metaanálisis de 24 estudios (Gardiner y cols., 2023) encontró que la cafeína reduce el sueño total en 45 minutos y el sueño profundo en unos 11 minutos. (Nivel A)',
  key_points = array['Regla del creador «Cafeína 3–6 mg/kg antes de entrenar»: respaldada. Un café (~107 mg) debe tomarse al menos 8,8 h antes de dormir y un pre-entreno (~217 mg) al menos 13,2 h antes (Gardiner 2023).']::text[],
  body = '§7 Sueño y recuperación › Cafeína y sueño
Regla práctica: nada de pre-entreno con cafeína si se entrena de noche. El corte depende de la dosis: hasta un café (~110 mg), al menos 9 horas antes de dormir; más de 110 mg (un pre-entreno o más de un café), al menos 13,5 horas antes, para no quedar por debajo de las cifras de Gardiner y cols., 2023.',
  library_place = '§7 Sueño y recuperación › Cafeína y sueño'
where in_library and (pmid = '36870101' or lower(doi) = lower('10.1016/j.smrv.2023.101764'));
