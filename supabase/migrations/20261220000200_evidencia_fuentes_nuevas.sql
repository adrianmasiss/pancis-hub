-- Evidencia: texto de la biblioteca (2026-12-20).
-- Generada por scripts/evidencia-ams.mjs: no editar a mano.
--
-- Fuentes nuevas aprobadas por el dueño (2026-12-20), cada una con su
-- población y solo lo que encontró: Thomas 2016 (ACSM/AND/DC), Dahl 2015,
-- Whittaker y Wu 2021, Schoenfeld 2014, Moro 2016, Helms 2014 (revisión
-- sistemática), Longland 2016, Ribeiro 2026, Zhang 2026 y Lerchbaum 2017.
-- Cambios de texto aprobados: ayunas, pasos, vitamina D, InBody y keto.
--
-- Crea 10 referencias nuevas en la biblioteca y actualiza resumen,
-- puntos, texto y lugar de las 0 cuyo texto cambió (el nivel y el
-- tema de esas no cambian). No borra filas ni cambia columnas.

-- 3. Thomas DT, Erdman KA, Burke LM (2016). Nutrition and Athletic Performance: posición conjunta de ACSM, Academy  (nueva)
update public.research_sources set
  title = 'American College of Sports Medicine Joint Position Statement. Nutrition and Athletic Performance',
  authors = 'Thomas DT, Erdman KA, Burke LM',
  year = 2016,
  journal = 'Med Sci Sports Exerc 48:543-68',
  doi = '10.1249/MSS.0000000000000852',
  pmid = '26891166',
  url = null,
  source_type = 'guia_oficial',
  evidence_grade = null,
  topic = 'nutricion',
  summary = 'Carbohidratos según la carga de entrenamiento, en deportistas (Thomas, Erdman y Burke, 2016): 3–5 g/kg al día con actividad ligera o de técnica, y 5–7 g/kg al día con un programa moderado de ~1 h al día.',
  is_open_access = false,
  key_points = array['Regla del creador «Grasas ~20 % y el resto en carbohidratos»: respaldada. En deportistas, no bajar de forma crónica del 20 % de las calorías (Thomas 2016).']::text[],
  body = '§3 Carbohidratos, grasas, fibra y horario de comidas › Carbohidratos y grasas
Grasas: en deportistas, no bajar de forma crónica del 20 % de las calorías, porque reduce la variedad de alimentos y con ella las vitaminas liposolubles y los ácidos grasos esenciales (Thomas, Erdman y Burke, 2016).',
  library_place = '§3 Carbohidratos, grasas, fibra y horario de comidas › Carbohidratos y grasas',
  in_library = true,
  verified_at = '2026-12-20'
where pmid = '26891166' or lower(doi) = lower('10.1249/MSS.0000000000000852');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8001-000000000003', 'American College of Sports Medicine Joint Position Statement. Nutrition and Athletic Performance', 'Thomas DT, Erdman KA, Burke LM', 2016, 'Med Sci Sports Exerc 48:543-68', '10.1249/MSS.0000000000000852', '26891166', null, 'guia_oficial', null, 'nutricion', 'Carbohidratos según la carga de entrenamiento, en deportistas (Thomas, Erdman y Burke, 2016): 3–5 g/kg al día con actividad ligera o de técnica, y 5–7 g/kg al día con un programa moderado de ~1 h al día.', false, array['Regla del creador «Grasas ~20 % y el resto en carbohidratos»: respaldada. En deportistas, no bajar de forma crónica del 20 % de las calorías (Thomas 2016).']::text[], '§3 Carbohidratos, grasas, fibra y horario de comidas › Carbohidratos y grasas
Grasas: en deportistas, no bajar de forma crónica del 20 % de las calorías, porque reduce la variedad de alimentos y con ella las vitaminas liposolubles y los ácidos grasos esenciales (Thomas, Erdman y Burke, 2016).', '§3 Carbohidratos, grasas, fibra y horario de comidas › Carbohidratos y grasas', true, '2026-12-20'
where not exists (select 1 from public.research_sources where pmid = '26891166' or lower(doi) = lower('10.1249/MSS.0000000000000852'));

-- 4. Dahl WJ, Stewart ML (2015). Position of the Academy of Nutrition and Dietetics: health implications of dietary (nueva)
update public.research_sources set
  title = 'Position of the Academy of Nutrition and Dietetics: Health Implications of Dietary Fiber',
  authors = 'Dahl WJ, Stewart ML',
  year = 2015,
  journal = 'J Acad Nutr Diet 115:1861-70',
  doi = '10.1016/j.jand.2015.09.003',
  pmid = '26514720',
  url = null,
  source_type = 'guia_oficial',
  evidence_grade = null,
  topic = 'nutricion',
  summary = 'Por encima de la ingesta adecuada de 14 g por 1000 kcal en adultos (Dahl 2015).',
  is_open_access = false,
  key_points = array['Regla del creador «Fibra 15–20 g por 1000 kcal»: respaldada. Por encima de la ingesta adecuada de 14 g por 1000 kcal en adultos (Dahl 2015).']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-20'
where pmid = '26514720' or lower(doi) = lower('10.1016/j.jand.2015.09.003');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8001-000000000004', 'Position of the Academy of Nutrition and Dietetics: Health Implications of Dietary Fiber', 'Dahl WJ, Stewart ML', 2015, 'J Acad Nutr Diet 115:1861-70', '10.1016/j.jand.2015.09.003', '26514720', null, 'guia_oficial', null, 'nutricion', 'Por encima de la ingesta adecuada de 14 g por 1000 kcal en adultos (Dahl 2015).', false, array['Regla del creador «Fibra 15–20 g por 1000 kcal»: respaldada. Por encima de la ingesta adecuada de 14 g por 1000 kcal en adultos (Dahl 2015).']::text[], null, null, true, '2026-12-20'
where not exists (select 1 from public.research_sources where pmid = '26514720' or lower(doi) = lower('10.1016/j.jand.2015.09.003'));

-- 19. Ribeiro AS y cols. (2026). Bioelectrical impedance prediction equations vs DXA for tracking resistance trainin (nueva)
update public.research_sources set
  title = 'Agreement of Bioelectrical Impedance Analysis Prediction Equations with Dual-Energy X-Ray Absorptiometry for Tracking Resistance Training-Induced Changes in Fat-Free Mass in Older Women',
  authors = 'Ribeiro AS, Cahebo ANS, Canguali AT, Lisboa F, Kassiano W, Cunha PM y cols.',
  year = 2026,
  journal = 'Sports (Basel) 14',
  doi = '10.3390/sports14100421',
  pmid = '42931558',
  url = null,
  source_type = 'ensayo_controlado',
  evidence_grade = null,
  topic = 'entrenamiento',
  summary = 'Útil para ver tendencias, no exacta para seguir los cambios de una persona: en mujeres mayores que entrenaban fuerza, las ecuaciones de bioimpedancia reprodujeron el cambio medio del grupo pero no el de cada persona frente a DXA (Ribeiro 2026).',
  is_open_access = true,
  key_points = array['Regla del creador «InBody y bioimpedancia no son confiables»: con matiz. Útil para ver tendencias, no exacta para seguir los cambios de una persona: en mujeres mayores que entrenaban fuerza, las ecuaciones de bioimpedancia reprodujeron el cambio medio del grupo pero no el de cada persona frente a DXA (Ribeiro 2026).']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-20'
where pmid = '42931558' or lower(doi) = lower('10.3390/sports14100421');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8001-000000000019', 'Agreement of Bioelectrical Impedance Analysis Prediction Equations with Dual-Energy X-Ray Absorptiometry for Tracking Resistance Training-Induced Changes in Fat-Free Mass in Older Women', 'Ribeiro AS, Cahebo ANS, Canguali AT, Lisboa F, Kassiano W, Cunha PM y cols.', 2026, 'Sports (Basel) 14', '10.3390/sports14100421', '42931558', null, 'ensayo_controlado', null, 'entrenamiento', 'Útil para ver tendencias, no exacta para seguir los cambios de una persona: en mujeres mayores que entrenaban fuerza, las ecuaciones de bioimpedancia reprodujeron el cambio medio del grupo pero no el de cada persona frente a DXA (Ribeiro 2026).', true, array['Regla del creador «InBody y bioimpedancia no son confiables»: con matiz. Útil para ver tendencias, no exacta para seguir los cambios de una persona: en mujeres mayores que entrenaban fuerza, las ecuaciones de bioimpedancia reprodujeron el cambio medio del grupo pero no el de cada persona frente a DXA (Ribeiro 2026).']::text[], null, null, true, '2026-12-20'
where not exists (select 1 from public.research_sources where pmid = '42931558' or lower(doi) = lower('10.3390/sports14100421'));

-- 20. Zhang Z y cols. (2026). Accuracy of bioelectrical impedance analysis for body composition in adults, based on  (nueva)
update public.research_sources set
  title = 'Assessment of the accuracy of bioelectrical impedance analysis for measuring body composition in adults based on dual-energy X-ray absorptiometry',
  authors = 'Zhang Z, Lyu C, Zhu L, Chen Z',
  year = 2026,
  journal = 'J Clin Densitom 29:101736',
  doi = '10.1016/j.jocd.2026.101736',
  pmid = '42501457',
  url = null,
  source_type = 'estudio_agudo',
  evidence_grade = null,
  topic = 'entrenamiento',
  summary = 'En adultos, la bioimpedancia de 8 electrodos concordó bien con DXA en una medición (Zhang 2026).',
  is_open_access = false,
  key_points = array['Regla del creador «InBody y bioimpedancia no son confiables»: con matiz. En adultos, la bioimpedancia de 8 electrodos concordó bien con DXA en una medición (Zhang 2026).']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-20'
where pmid = '42501457' or lower(doi) = lower('10.1016/j.jocd.2026.101736');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8001-000000000020', 'Assessment of the accuracy of bioelectrical impedance analysis for measuring body composition in adults based on dual-energy X-ray absorptiometry', 'Zhang Z, Lyu C, Zhu L, Chen Z', 2026, 'J Clin Densitom 29:101736', '10.1016/j.jocd.2026.101736', '42501457', null, 'estudio_agudo', null, 'entrenamiento', 'En adultos, la bioimpedancia de 8 electrodos concordó bien con DXA en una medición (Zhang 2026).', false, array['Regla del creador «InBody y bioimpedancia no son confiables»: con matiz. En adultos, la bioimpedancia de 8 electrodos concordó bien con DXA en una medición (Zhang 2026).']::text[], null, null, true, '2026-12-20'
where not exists (select 1 from public.research_sources where pmid = '42501457' or lower(doi) = lower('10.1016/j.jocd.2026.101736'));

-- 31. Helms ER, Zinn C, Rowlands DS, Brown SR (2014). A systematic review of dietary protein during caloric restrict (nueva)
update public.research_sources set
  title = 'A systematic review of dietary protein during caloric restriction in resistance trained lean athletes: a case for higher intakes',
  authors = 'Helms ER, Zinn C, Rowlands DS, Brown SR',
  year = 2014,
  journal = 'Int J Sport Nutr Exerc Metab 24:127-38',
  doi = '10.1123/ijsnem.2013-0054',
  pmid = '24092765',
  url = null,
  source_type = 'revision_sistematica',
  evidence_grade = null,
  topic = 'nutricion',
  summary = 'En atletas delgados entrenados en fuerza con restricción calórica, una revisión sistemática estimó 2,3–3,1 g por kilo de masa libre de grasa, no de peso total (Helms 2014).',
  is_open_access = false,
  key_points = array['Regla del creador «Déficit agresivo de 8 semanas solo con ≤15–16 % de grasa»: con matiz. En atletas delgados entrenados en fuerza con restricción calórica, una revisión sistemática estimó 2,3–3,1 g por kilo de masa libre de grasa, no de peso total (Helms 2014).']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-20'
where pmid = '24092765' or lower(doi) = lower('10.1123/ijsnem.2013-0054');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8001-000000000031', 'A systematic review of dietary protein during caloric restriction in resistance trained lean athletes: a case for higher intakes', 'Helms ER, Zinn C, Rowlands DS, Brown SR', 2014, 'Int J Sport Nutr Exerc Metab 24:127-38', '10.1123/ijsnem.2013-0054', '24092765', null, 'revision_sistematica', null, 'nutricion', 'En atletas delgados entrenados en fuerza con restricción calórica, una revisión sistemática estimó 2,3–3,1 g por kilo de masa libre de grasa, no de peso total (Helms 2014).', false, array['Regla del creador «Déficit agresivo de 8 semanas solo con ≤15–16 % de grasa»: con matiz. En atletas delgados entrenados en fuerza con restricción calórica, una revisión sistemática estimó 2,3–3,1 g por kilo de masa libre de grasa, no de peso total (Helms 2014).']::text[], null, null, true, '2026-12-20'
where not exists (select 1 from public.research_sources where pmid = '24092765' or lower(doi) = lower('10.1123/ijsnem.2013-0054'));

-- 32. Longland TM y cols. (2016). Higher vs lower dietary protein during an energy deficit combined with intense exe (nueva)
update public.research_sources set
  title = 'Higher compared with lower dietary protein during an energy deficit combined with intense exercise promotes greater lean mass gain and fat mass loss: a randomized trial',
  authors = 'Longland TM, Oikawa SY, Mitchell CJ, Devries MC, Phillips SM',
  year = 2016,
  journal = 'Am J Clin Nutr 103:738-46',
  doi = '10.3945/ajcn.115.119339',
  pmid = '26817506',
  url = null,
  source_type = 'ensayo_controlado',
  evidence_grade = null,
  topic = 'nutricion',
  summary = 'En hombres jóvenes que no eran atletas delgados, con un déficit del 40 % y entrenamiento intenso, 2,4 g/kg ganó más masa magra que 1,2 g/kg en 4 semanas (Longland 2016).',
  is_open_access = false,
  key_points = array['Regla del creador «Déficit agresivo de 8 semanas solo con ≤15–16 % de grasa»: con matiz. En hombres jóvenes que no eran atletas delgados, con un déficit del 40 % y entrenamiento intenso, 2,4 g/kg ganó más masa magra que 1,2 g/kg en 4 semanas (Longland 2016).']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-20'
where pmid = '26817506' or lower(doi) = lower('10.3945/ajcn.115.119339');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8001-000000000032', 'Higher compared with lower dietary protein during an energy deficit combined with intense exercise promotes greater lean mass gain and fat mass loss: a randomized trial', 'Longland TM, Oikawa SY, Mitchell CJ, Devries MC, Phillips SM', 2016, 'Am J Clin Nutr 103:738-46', '10.3945/ajcn.115.119339', '26817506', null, 'ensayo_controlado', null, 'nutricion', 'En hombres jóvenes que no eran atletas delgados, con un déficit del 40 % y entrenamiento intenso, 2,4 g/kg ganó más masa magra que 1,2 g/kg en 4 semanas (Longland 2016).', false, array['Regla del creador «Déficit agresivo de 8 semanas solo con ≤15–16 % de grasa»: con matiz. En hombres jóvenes que no eran atletas delgados, con un déficit del 40 % y entrenamiento intenso, 2,4 g/kg ganó más masa magra que 1,2 g/kg en 4 semanas (Longland 2016).']::text[], null, null, true, '2026-12-20'
where not exists (select 1 from public.research_sources where pmid = '26817506' or lower(doi) = lower('10.3945/ajcn.115.119339'));

-- 43. Schoenfeld BJ y cols. (2014). Body composition changes with fasted versus non-fasted aerobic exercise. J Int S (nueva)
update public.research_sources set
  title = 'Body composition changes associated with fasted versus non-fasted aerobic exercise',
  authors = 'Schoenfeld BJ, Aragon AA, Wilborn CD, Krieger JW, Sonmez GT',
  year = 2014,
  journal = 'J Int Soc Sports Nutr 11:54',
  doi = '10.1186/s12970-014-0054-7',
  pmid = '25429252',
  url = null,
  source_type = 'ensayo_controlado',
  evidence_grade = null,
  topic = 'nutricion',
  summary = 'En mujeres jóvenes con déficit, el cardio en ayunas durante 4 semanas no cambió la masa libre de grasa frente a hacerlo tras comer (Schoenfeld 2014).',
  is_open_access = true,
  key_points = array['Regla del creador «Entrenar en ayunas destruye el progreso»: se corrige. En mujeres jóvenes con déficit, el cardio en ayunas durante 4 semanas no cambió la masa libre de grasa frente a hacerlo tras comer (Schoenfeld 2014).']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-20'
where pmid = '25429252' or lower(doi) = lower('10.1186/s12970-014-0054-7');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8001-000000000043', 'Body composition changes associated with fasted versus non-fasted aerobic exercise', 'Schoenfeld BJ, Aragon AA, Wilborn CD, Krieger JW, Sonmez GT', 2014, 'J Int Soc Sports Nutr 11:54', '10.1186/s12970-014-0054-7', '25429252', null, 'ensayo_controlado', null, 'nutricion', 'En mujeres jóvenes con déficit, el cardio en ayunas durante 4 semanas no cambió la masa libre de grasa frente a hacerlo tras comer (Schoenfeld 2014).', true, array['Regla del creador «Entrenar en ayunas destruye el progreso»: se corrige. En mujeres jóvenes con déficit, el cardio en ayunas durante 4 semanas no cambió la masa libre de grasa frente a hacerlo tras comer (Schoenfeld 2014).']::text[], null, null, true, '2026-12-20'
where not exists (select 1 from public.research_sources where pmid = '25429252' or lower(doi) = lower('10.1186/s12970-014-0054-7'));

-- 44. Moro T y cols. (2016). Time-restricted feeding (16/8) in resistance-trained males. J Transl Med 14:290. (nueva)
update public.research_sources set
  title = 'Effects of eight weeks of time-restricted feeding (16/8) on basal metabolism, maximal strength, body composition, inflammation, and cardiovascular risk factors in resistance-trained males',
  authors = 'Moro T, Tinsley G, Bianco A, Marcolin G, Pacelli QF, Battaglia G y cols.',
  year = 2016,
  journal = 'J Transl Med 14:290',
  doi = '10.1186/s12967-016-1044-0',
  pmid = '27737674',
  url = null,
  source_type = 'ensayo_controlado',
  evidence_grade = null,
  topic = 'nutricion',
  summary = 'En hombres entrenados en fuerza, comer en una ventana de 8 h durante 8 semanas mantuvo la masa libre de grasa y la fuerza (Moro 2016).',
  is_open_access = true,
  key_points = array['Regla del creador «Entrenar en ayunas destruye el progreso»: se corrige. En hombres entrenados en fuerza, comer en una ventana de 8 h durante 8 semanas mantuvo la masa libre de grasa y la fuerza (Moro 2016).']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-20'
where pmid = '27737674' or lower(doi) = lower('10.1186/s12967-016-1044-0');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8001-000000000044', 'Effects of eight weeks of time-restricted feeding (16/8) on basal metabolism, maximal strength, body composition, inflammation, and cardiovascular risk factors in resistance-trained males', 'Moro T, Tinsley G, Bianco A, Marcolin G, Pacelli QF, Battaglia G y cols.', 2016, 'J Transl Med 14:290', '10.1186/s12967-016-1044-0', '27737674', null, 'ensayo_controlado', null, 'nutricion', 'En hombres entrenados en fuerza, comer en una ventana de 8 h durante 8 semanas mantuvo la masa libre de grasa y la fuerza (Moro 2016).', true, array['Regla del creador «Entrenar en ayunas destruye el progreso»: se corrige. En hombres entrenados en fuerza, comer en una ventana de 8 h durante 8 semanas mantuvo la masa libre de grasa y la fuerza (Moro 2016).']::text[], null, null, true, '2026-12-20'
where not exists (select 1 from public.research_sources where pmid = '27737674' or lower(doi) = lower('10.1186/s12967-016-1044-0'));

-- 90. Whittaker J, Wu K (2021). Low-fat diets and testosterone in men: systematic review and meta-analysis. J Steroi (nueva)
update public.research_sources set
  title = 'Low-fat diets and testosterone in men: Systematic review and meta-analysis of intervention studies',
  authors = 'Whittaker J, Wu K',
  year = 2021,
  journal = 'J Steroid Biochem Mol Biol 210:105878',
  doi = '10.1016/j.jsbmb.2021.105878',
  pmid = '33741447',
  url = null,
  source_type = 'metaanalisis',
  evidence_grade = null,
  topic = 'nutricion',
  summary = 'En hombres, las dietas bajas en grasa bajaron la testosterona frente a las altas en grasa (Whittaker y Wu, 2021).',
  is_open_access = false,
  key_points = null,
  body = null,
  library_place = '§3 Carbohidratos, grasas, fibra y horario de comidas › Carbohidratos y grasas',
  in_library = true,
  verified_at = '2026-12-20'
where pmid = '33741447' or lower(doi) = lower('10.1016/j.jsbmb.2021.105878');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8001-000000000090', 'Low-fat diets and testosterone in men: Systematic review and meta-analysis of intervention studies', 'Whittaker J, Wu K', 2021, 'J Steroid Biochem Mol Biol 210:105878', '10.1016/j.jsbmb.2021.105878', '33741447', null, 'metaanalisis', null, 'nutricion', 'En hombres, las dietas bajas en grasa bajaron la testosterona frente a las altas en grasa (Whittaker y Wu, 2021).', false, null, null, '§3 Carbohidratos, grasas, fibra y horario de comidas › Carbohidratos y grasas', true, '2026-12-20'
where not exists (select 1 from public.research_sources where pmid = '33741447' or lower(doi) = lower('10.1016/j.jsbmb.2021.105878'));

-- 91. Lerchbaum E y cols. (2017). Vitamin D and testosterone in healthy men: a randomized controlled trial. J Clin E (nueva)
update public.research_sources set
  title = 'Vitamin D and Testosterone in Healthy Men: A Randomized Controlled Trial',
  authors = 'Lerchbaum E, Pilz S, Trummer C, Schwetz V, Pachernegg O, Heijboer AC y cols.',
  year = 2017,
  journal = 'J Clin Endocrinol Metab 102:4292-4302',
  doi = '10.1210/jc.2017-01428',
  pmid = '28938446',
  url = null,
  source_type = 'ensayo_controlado',
  evidence_grade = null,
  topic = 'suplementacion',
  summary = 'En hombres sanos con testosterona normal y vitamina D por debajo de 75 nmol/L, 20 000 UI a la semana durante 12 semanas no subieron la testosterona (Lerchbaum 2017).',
  is_open_access = false,
  key_points = array['Regla del creador «Vitamina D sube la testosterona»: con matiz. En hombres sanos con testosterona normal y vitamina D por debajo de 75 nmol/L, 20 000 UI a la semana durante 12 semanas no subieron la testosterona (Lerchbaum 2017).']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-20'
where pmid = '28938446' or lower(doi) = lower('10.1210/jc.2017-01428');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8001-000000000091', 'Vitamin D and Testosterone in Healthy Men: A Randomized Controlled Trial', 'Lerchbaum E, Pilz S, Trummer C, Schwetz V, Pachernegg O, Heijboer AC y cols.', 2017, 'J Clin Endocrinol Metab 102:4292-4302', '10.1210/jc.2017-01428', '28938446', null, 'ensayo_controlado', null, 'suplementacion', 'En hombres sanos con testosterona normal y vitamina D por debajo de 75 nmol/L, 20 000 UI a la semana durante 12 semanas no subieron la testosterona (Lerchbaum 2017).', false, array['Regla del creador «Vitamina D sube la testosterona»: con matiz. En hombres sanos con testosterona normal y vitamina D por debajo de 75 nmol/L, 20 000 UI a la semana durante 12 semanas no subieron la testosterona (Lerchbaum 2017).']::text[], null, null, true, '2026-12-20'
where not exists (select 1 from public.research_sources where pmid = '28938446' or lower(doi) = lower('10.1210/jc.2017-01428'));
