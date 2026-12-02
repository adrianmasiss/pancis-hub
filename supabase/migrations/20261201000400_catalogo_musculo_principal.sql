-- Catálogo: músculo principal que contradecía la función del Método AMS.
-- El análisis de rutina cuenta por músculo principal: «Aducción de cadera
-- en polea» como cuádriceps daba avisos falsos («3 ejercicios de cuádriceps»).
-- La función AMS se revisó a mano y manda; se corrige el músculo. En dos
-- casos la que estaba mal era la función. Se filtra por nombre y función
-- para no tocar nada que ya se haya corregido por otro lado.

update public.exercise_catalog as c set primary_muscle = v.m
from (values
  ('Aducción de cadera en polea', 'aductores', 'aductores'),
  ('Colgado a una mano', 'antebrazo', 'antebrazo'),
  ('Caminata con rueda', 'core', 'abdominales'),
  ('Plancha lateral con remo posterior y mancuerna', 'core', 'abdominales'),
  ('Paso arrodillado con peso y balanceo', 'core', 'abdominales'),
  ('Zancada atrás con rotación', 'cuadriceps_compuesto', 'cuadriceps'),
  ('Zancada con pase de kettlebell', 'cuadriceps_compuesto', 'cuadriceps'),
  ('Sentadilla estilo poty', 'cuadriceps_compuesto', 'cuadriceps'),
  ('Step up a una pierna con curl de bíceps', 'cuadriceps_compuesto', 'cuadriceps'),
  ('Elevación frontal y pullover con barra', 'deltoide_anterior', 'hombros'),
  ('Elevaciones de brazos sobre pelota', 'deltoide_anterior', 'hombros'),
  ('Dominada con énfasis en bíceps', 'dorsal', 'espalda'),
  ('Balanceo lateral de pierna', 'gluteo_abduccion', 'abductores'),
  ('Elevación de pierna atrás en cuadrupedia', 'gluteo_extension', 'gluteos'),
  ('Retroversión pélvica a puente', 'gluteo_extension', 'gluteos'),
  ('Curl isquiotibial diagonal sobre pelota', 'isquios_flexion', 'isquiotibiales'),
  ('Extensión lumbar en el piso', 'lumbar', 'espalda baja'),
  ('Elevator', 'lumbar', 'espalda baja'),
  ('Hiperextensión inversa', 'lumbar', 'espalda baja'),
  ('Rotación externa acostado boca abajo', 'manguito_rotador', 'hombros'),
  ('Rotación externa acostado de lado', 'manguito_rotador', 'hombros'),
  ('Press de banca estilo powerlifting', 'pecho_medio', 'pecho'),
  ('Press de banca con cadenas', 'pecho_medio', 'pecho'),
  ('Lagartija pike a cobra', 'pecho_medio', 'pecho'),
  ('Lagartija con patada hacia afuera', 'pecho_medio', 'pecho'),
  ('Lagartija tipo spider crawl', 'pecho_medio', 'pecho'),
  ('Elevación de hombros', 'trapecio', 'trapecio')
) as v(n, f, m)
where c.name = v.n and c.dsf_function = v.f and c.deleted_at is null;

-- Inclinación lateral: es de oblicuo (core), no de deltoide posterior.
update public.exercise_catalog set dsf_function = 'core', primary_muscle = 'abdominales'
where name = 'Inclinación lateral a una mano en polea' and dsf_function = 'deltoide_posterior';

-- Elevación de pierna atrás de pie: extensión de cadera (glúteo), no flexión de rodilla.
update public.exercise_catalog set dsf_function = 'gluteo_extension'
where name = 'Elevación de pierna atrás de pie' and dsf_function = 'isquios_flexion';
