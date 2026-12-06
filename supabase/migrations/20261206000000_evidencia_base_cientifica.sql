-- Evidencia: las 83 referencias de la Base científica AMS (sección 12),
-- verificadas una por una en PubMed y Crossref el 2026-12-06.
-- Generada por scripts/evidencia-ams.mjs: no editar a mano.
--
-- El resumen, los puntos y el texto son pasajes del propio documento (con su
-- nivel A/B/C) y las reglas de la sección 11; nada lo redactó la IA.
--
-- Las 20 fuentes anteriores no se borran: respaldan las fórmulas
-- (formula_version_sources). Las que no están en la Base científica dejan de
-- aparecer en la biblioteca (in_library = false).

alter table public.research_sources
  add column if not exists in_library boolean not null default false,
  add column if not exists library_place text;

comment on column public.research_sources.in_library is
  'true si es una referencia de la Base científica AMS (lo que lista Evidencia).';
comment on column public.research_sources.library_place is
  'Dónde la cita la Base científica AMS (sección › apartado), para la vista de lectura.';

update public.research_sources set in_library = false;

-- 1. ACSM (2026). Resistance Training Prescription for Muscle Function, Hypertrophy, and Physical Performance in He
update public.research_sources set
  title = 'American College of Sports Medicine Position Stand. Resistance Training Prescription for Muscle Function, Hypertrophy, and Physical Performance in Healthy Adults: An Overview of Reviews',
  authors = 'Currier BS, D''Souza AC, Singh MAF, Lowisz CV, Rawson ES, Schoenfeld BJ y cols.',
  year = 2026,
  journal = 'Med Sci Sports Exerc 58:851-872',
  doi = '10.1249/MSS.0000000000003897',
  pmid = '41843416',
  url = null,
  source_type = 'guia_oficial',
  evidence_grade = null,
  topic = 'entrenamiento',
  summary = '~10 series es el punto de partida (ACSM 2026), no el techo; usar 10–20 según respuesta y recuperación.',
  is_open_access = true,
  key_points = array['Regla del creador «Máximo ~10 series por músculo a la semana; ~2 series por ejercicio»: se corrige. ~10 series es el punto de partida (ACSM 2026), no el techo; usar 10–20 según respuesta y recuperación.', 'Regla del creador «Cada músculo 2–3 veces por semana»: respaldada. Al menos 2 veces por semana.', 'Regla del creador «3–4 días por semana, 45–60 min»: respaldada. Suficiente si se cumple el volumen; la constancia pesa más que el plan perfecto.', 'Regla del creador «Doble progresión y registro de cargas»: respaldada. Base de la sobrecarga progresiva.', 'Regla del creador «Sin drop sets, super sets ni intensificadores»: con matiz. No son necesarios; pueden ahorrar tiempo sin perder resultados.']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '41843416' or lower(doi) = lower('10.1249/MSS.0000000000003897');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000001', 'American College of Sports Medicine Position Stand. Resistance Training Prescription for Muscle Function, Hypertrophy, and Physical Performance in Healthy Adults: An Overview of Reviews', 'Currier BS, D''Souza AC, Singh MAF, Lowisz CV, Rawson ES, Schoenfeld BJ y cols.', 2026, 'Med Sci Sports Exerc 58:851-872', '10.1249/MSS.0000000000003897', '41843416', null, 'guia_oficial', null, 'entrenamiento', '~10 series es el punto de partida (ACSM 2026), no el techo; usar 10–20 según respuesta y recuperación.', true, array['Regla del creador «Máximo ~10 series por músculo a la semana; ~2 series por ejercicio»: se corrige. ~10 series es el punto de partida (ACSM 2026), no el techo; usar 10–20 según respuesta y recuperación.', 'Regla del creador «Cada músculo 2–3 veces por semana»: respaldada. Al menos 2 veces por semana.', 'Regla del creador «3–4 días por semana, 45–60 min»: respaldada. Suficiente si se cumple el volumen; la constancia pesa más que el plan perfecto.', 'Regla del creador «Doble progresión y registro de cargas»: respaldada. Base de la sobrecarga progresiva.', 'Regla del creador «Sin drop sets, super sets ni intensificadores»: con matiz. No son necesarios; pueden ahorrar tiempo sin perder resultados.']::text[], null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '41843416' or lower(doi) = lower('10.1249/MSS.0000000000003897'));

-- 2. Jäger R y cols. (2017). ISSN Position Stand: protein and exercise. J Int Soc Sports Nutr 14:20.
update public.research_sources set
  title = 'International Society of Sports Nutrition Position Stand: protein and exercise',
  authors = 'Jäger R, Kerksick CM, Campbell BI, Cribb PJ, Wells SD, Skwiat TM y cols.',
  year = 2017,
  journal = 'J Int Soc Sports Nutr 14:20',
  doi = '10.1186/s12970-017-0177-8',
  pmid = '28642676',
  url = null,
  source_type = 'guia_oficial',
  evidence_grade = 'A',
  topic = 'nutricion',
  summary = 'La ISSN recomienda 1,4–2,0 g/kg/día en personas activas y 2,3–3,1 g/kg en déficit para quienes entrenan fuerza (Jäger y cols., 2017). (Nivel A)',
  is_open_access = true,
  key_points = array['Regla del creador «Subir un poco la proteína en déficit agresivo»: respaldada. Usar ~2,2–2,4 g/kg (o 2,3–3,1 g/kg de masa magra).']::text[],
  body = null,
  library_place = '§2 Proteína › Cantidad total',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '28642676' or lower(doi) = lower('10.1186/s12970-017-0177-8');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000002', 'International Society of Sports Nutrition Position Stand: protein and exercise', 'Jäger R, Kerksick CM, Campbell BI, Cribb PJ, Wells SD, Skwiat TM y cols.', 2017, 'J Int Soc Sports Nutr 14:20', '10.1186/s12970-017-0177-8', '28642676', null, 'guia_oficial', 'A', 'nutricion', 'La ISSN recomienda 1,4–2,0 g/kg/día en personas activas y 2,3–3,1 g/kg en déficit para quienes entrenan fuerza (Jäger y cols., 2017). (Nivel A)', true, array['Regla del creador «Subir un poco la proteína en déficit agresivo»: respaldada. Usar ~2,2–2,4 g/kg (o 2,3–3,1 g/kg de masa magra).']::text[], null, '§2 Proteína › Cantidad total', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '28642676' or lower(doi) = lower('10.1186/s12970-017-0177-8'));

-- 3. Kreider RB y cols. (2017). ISSN position stand: creatine. J Int Soc Sports Nutr 14:18.
update public.research_sources set
  title = 'International Society of Sports Nutrition position stand: safety and efficacy of creatine supplementation in exercise, sport, and medicine',
  authors = 'Kreider RB, Kalman DS, Antonio J, Ziegenfuss TN, Wildman R, Collins R y cols.',
  year = 2017,
  journal = 'J Int Soc Sports Nutr 14:18',
  doi = '10.1186/s12970-017-0173-z',
  pmid = '28615996',
  url = null,
  source_type = 'guia_oficial',
  evidence_grade = 'A',
  topic = 'suplementacion',
  summary = 'La postura de la ISSN (Kreider y cols., 2017) concluye que la creatina mejora el rendimiento de alta intensidad y las adaptaciones al entrenamiento. (Nivel A)',
  is_open_access = true,
  key_points = array['Regla del creador «Creatina 1 g por cada 10 kg (0,1 g/kg)»: respaldada. Misma dosis que 3–5 g/día; segura a largo plazo.']::text[],
  body = null,
  library_place = '§8 Suplementos › Creatina',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '28615996' or lower(doi) = lower('10.1186/s12970-017-0173-z');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000003', 'International Society of Sports Nutrition position stand: safety and efficacy of creatine supplementation in exercise, sport, and medicine', 'Kreider RB, Kalman DS, Antonio J, Ziegenfuss TN, Wildman R, Collins R y cols.', 2017, 'J Int Soc Sports Nutr 14:18', '10.1186/s12970-017-0173-z', '28615996', null, 'guia_oficial', 'A', 'suplementacion', 'La postura de la ISSN (Kreider y cols., 2017) concluye que la creatina mejora el rendimiento de alta intensidad y las adaptaciones al entrenamiento. (Nivel A)', true, array['Regla del creador «Creatina 1 g por cada 10 kg (0,1 g/kg)»: respaldada. Misma dosis que 3–5 g/día; segura a largo plazo.']::text[], null, '§8 Suplementos › Creatina', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '28615996' or lower(doi) = lower('10.1186/s12970-017-0173-z'));

-- 4. Guest NS y cols. (2021). ISSN position stand: caffeine and exercise performance. J Int Soc Sports Nutr 18:1.
update public.research_sources set
  title = 'International society of sports nutrition position stand: caffeine and exercise performance',
  authors = 'Guest NS, VanDusseldorp TA, Nelson MT, Grgic J, Schoenfeld BJ, Jenkins NDM y cols.',
  year = 2021,
  journal = 'J Int Soc Sports Nutr 18:1',
  doi = '10.1186/s12970-020-00383-4',
  pmid = '33388079',
  url = null,
  source_type = 'guia_oficial',
  evidence_grade = 'A',
  topic = 'suplementacion',
  summary = 'La ISSN (Guest y cols., 2021) indica que 3–6 mg/kg mejoran el rendimiento en muchos estudios. Dosis muy altas (9 mg/kg) causan efectos secundarios sin más beneficio. (Nivel A)',
  is_open_access = true,
  key_points = array['Regla del creador «Cafeína 3–6 mg/kg antes de entrenar»: respaldada. Igual a la ISSN; cortar ~8–10 h antes de dormir.']::text[],
  body = null,
  library_place = '§8 Suplementos › Cafeína',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '33388079' or lower(doi) = lower('10.1186/s12970-020-00383-4');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000004', 'International society of sports nutrition position stand: caffeine and exercise performance', 'Guest NS, VanDusseldorp TA, Nelson MT, Grgic J, Schoenfeld BJ, Jenkins NDM y cols.', 2021, 'J Int Soc Sports Nutr 18:1', '10.1186/s12970-020-00383-4', '33388079', null, 'guia_oficial', 'A', 'suplementacion', 'La ISSN (Guest y cols., 2021) indica que 3–6 mg/kg mejoran el rendimiento en muchos estudios. Dosis muy altas (9 mg/kg) causan efectos secundarios sin más beneficio. (Nivel A)', true, array['Regla del creador «Cafeína 3–6 mg/kg antes de entrenar»: respaldada. Igual a la ISSN; cortar ~8–10 h antes de dormir.']::text[], null, '§8 Suplementos › Cafeína', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '33388079' or lower(doi) = lower('10.1186/s12970-020-00383-4'));

-- 5. Maughan RJ y cols. (2018). IOC consensus statement: dietary supplements. Br J Sports Med 52:439.
update public.research_sources set
  title = 'IOC consensus statement: dietary supplements and the high-performance athlete',
  authors = 'Maughan RJ, Burke LM, Dvorak J, Larson-Meyer DE, Peeling P, Phillips SM y cols.',
  year = 2018,
  journal = 'Br J Sports Med 52:439-455',
  doi = '10.1136/bjsports-2018-099027',
  pmid = '29540367',
  url = null,
  source_type = 'guia_oficial',
  evidence_grade = null,
  topic = 'suplementacion',
  summary = 'Pocos suplementos tienen buena evidencia: creatina, cafeína y, en casos concretos, proteína en polvo y vitamina D. El Comité Olímpico Internacional reconoce como bien respaldados solo la cafeína, la creatina, algunos amortiguadores de ácido y los nitratos (Maughan y cols., 2018). Todo lo demás es secundario a la dieta, el entrenamiento y el sueño.',
  is_open_access = true,
  key_points = array['Regla del creador «Testosterona, péptidos, nicotina, turkesterona»: se corrige. No son suplementos; solo con médico. Los casos de clientes que los usaron no muestran lo que logra el método solo.']::text[],
  body = null,
  library_place = '§8 Suplementos',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '29540367' or lower(doi) = lower('10.1136/bjsports-2018-099027');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000005', 'IOC consensus statement: dietary supplements and the high-performance athlete', 'Maughan RJ, Burke LM, Dvorak J, Larson-Meyer DE, Peeling P, Phillips SM y cols.', 2018, 'Br J Sports Med 52:439-455', '10.1136/bjsports-2018-099027', '29540367', null, 'guia_oficial', null, 'suplementacion', 'Pocos suplementos tienen buena evidencia: creatina, cafeína y, en casos concretos, proteína en polvo y vitamina D. El Comité Olímpico Internacional reconoce como bien respaldados solo la cafeína, la creatina, algunos amortiguadores de ácido y los nitratos (Maughan y cols., 2018). Todo lo demás es secundario a la dieta, el entrenamiento y el sueño.', true, array['Regla del creador «Testosterona, péptidos, nicotina, turkesterona»: se corrige. No son suplementos; solo con médico. Los casos de clientes que los usaron no muestran lo que logra el método solo.']::text[], null, '§8 Suplementos', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '29540367' or lower(doi) = lower('10.1136/bjsports-2018-099027'));

-- 6. Demay MB y cols. (2024). Vitamin D for the Prevention of Disease: Endocrine Society Guideline. J Clin Endocrin
update public.research_sources set
  title = 'Vitamin D for the Prevention of Disease: An Endocrine Society Clinical Practice Guideline',
  authors = 'Demay MB, Pittas AG, Bikle DD, Diab DL, Kiely ME, Lazaretti-Castro M y cols.',
  year = 2024,
  journal = 'J Clin Endocrinol Metab 109:1907-1947',
  doi = '10.1210/clinem/dgae290',
  pmid = '38828931',
  url = null,
  source_type = 'guia_oficial',
  evidence_grade = 'A',
  topic = 'suplementacion',
  summary = 'La guía de 2024 de la Endocrine Society (Demay y cols.) indica que los adultos sanos menores de 75 años no se benefician de tomar más de lo recomendado (600 UI/día). Tampoco recomienda medir la vitamina D de rutina. (Nivel A)',
  is_open_access = false,
  key_points = array['Regla del creador «Vitamina D 4 000–8 000 UI para todos»: se corrige. Adultos sanos <75 años: 600 UI/día. Dosis mayores solo con indicación médica; el máximo tolerable es 4 000 UI/día.']::text[],
  body = null,
  library_place = '§8 Suplementos › Vitamina D (corrección de seguridad)',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '38828931' or lower(doi) = lower('10.1210/clinem/dgae290');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000006', 'Vitamin D for the Prevention of Disease: An Endocrine Society Clinical Practice Guideline', 'Demay MB, Pittas AG, Bikle DD, Diab DL, Kiely ME, Lazaretti-Castro M y cols.', 2024, 'J Clin Endocrinol Metab 109:1907-1947', '10.1210/clinem/dgae290', '38828931', null, 'guia_oficial', 'A', 'suplementacion', 'La guía de 2024 de la Endocrine Society (Demay y cols.) indica que los adultos sanos menores de 75 años no se benefician de tomar más de lo recomendado (600 UI/día). Tampoco recomienda medir la vitamina D de rutina. (Nivel A)', false, array['Regla del creador «Vitamina D 4 000–8 000 UI para todos»: se corrige. Adultos sanos <75 años: 600 UI/día. Dosis mayores solo con indicación médica; el máximo tolerable es 4 000 UI/día.']::text[], null, '§8 Suplementos › Vitamina D (corrección de seguridad)', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '38828931' or lower(doi) = lower('10.1210/clinem/dgae290'));

-- 7. Watson NF y cols. (2015). Recommended Amount of Sleep for a Healthy Adult (AASM/SRS). J Clin Sleep Med 11:591.
update public.research_sources set
  title = 'Recommended Amount of Sleep for a Healthy Adult: A Joint Consensus Statement of the American Academy of Sleep Medicine and Sleep Research Society',
  authors = 'Watson NF, Badr MS, Belenky G, Bliwise DL, Buxton OM, Buysse D y cols.',
  year = 2015,
  journal = 'J Clin Sleep Med 11:591-2',
  doi = '10.5664/jcsm.4758',
  pmid = '25979105',
  url = null,
  source_type = 'guia_oficial',
  evidence_grade = 'A',
  topic = 'salud',
  summary = 'Consenso de la AASM y la Sleep Research Society (Watson y cols., 2015): los adultos deben dormir 7 o más horas por noche de forma regular. Dormir menos se asocia a aumento de peso, diabetes, hipertensión, enfermedad cardiaca, depresión y mayor riesgo de muerte. (Nivel A)',
  is_open_access = true,
  key_points = array['Regla del creador «Dormir 7–9 h con horario constante»: respaldada. 7 h o más, horario regular.']::text[],
  body = null,
  library_place = '§7 Sueño y recuperación › Cuánto dormir',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '25979105' or lower(doi) = lower('10.5664/jcsm.4758');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000007', 'Recommended Amount of Sleep for a Healthy Adult: A Joint Consensus Statement of the American Academy of Sleep Medicine and Sleep Research Society', 'Watson NF, Badr MS, Belenky G, Bliwise DL, Buxton OM, Buysse D y cols.', 2015, 'J Clin Sleep Med 11:591-2', '10.5664/jcsm.4758', '25979105', null, 'guia_oficial', 'A', 'salud', 'Consenso de la AASM y la Sleep Research Society (Watson y cols., 2015): los adultos deben dormir 7 o más horas por noche de forma regular. Dormir menos se asocia a aumento de peso, diabetes, hipertensión, enfermedad cardiaca, depresión y mayor riesgo de muerte. (Nivel A)', true, array['Regla del creador «Dormir 7–9 h con horario constante»: respaldada. 7 h o más, horario regular.']::text[], null, '§7 Sueño y recuperación › Cuánto dormir', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '25979105' or lower(doi) = lower('10.5664/jcsm.4758'));

-- 8. Bull FC y cols. (2020). WHO guidelines on physical activity and sedentary behaviour. Br J Sports Med 54:1451.
update public.research_sources set
  title = 'World Health Organization 2020 guidelines on physical activity and sedentary behaviour',
  authors = 'Bull FC, Al-Ansari SS, Biddle S, Borodulin K, Buman MP, Cardon G y cols.',
  year = 2020,
  journal = 'Br J Sports Med 54:1451-1462',
  doi = '10.1136/bjsports-2020-102955',
  pmid = '33239350',
  url = null,
  source_type = 'guia_oficial',
  evidence_grade = 'A',
  topic = 'entrenamiento',
  summary = '150–300 minutos por semana de actividad aeróbica moderada, o 75–150 minutos de actividad vigorosa, o una combinación. (Nivel A)',
  is_open_access = true,
  key_points = null,
  body = '§6 Cardio, entrenamiento concurrente y pasos › Mínimos de salud (OMS, 2020)
Ejercicios de fuerza para todos los grupos musculares grandes 2 o más días por semana. (Nivel A)',
  library_place = '§6 Cardio, entrenamiento concurrente y pasos › Mínimos de salud (OMS, 2020)',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '33239350' or lower(doi) = lower('10.1136/bjsports-2020-102955');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000008', 'World Health Organization 2020 guidelines on physical activity and sedentary behaviour', 'Bull FC, Al-Ansari SS, Biddle S, Borodulin K, Buman MP, Cardon G y cols.', 2020, 'Br J Sports Med 54:1451-1462', '10.1136/bjsports-2020-102955', '33239350', null, 'guia_oficial', 'A', 'entrenamiento', '150–300 minutos por semana de actividad aeróbica moderada, o 75–150 minutos de actividad vigorosa, o una combinación. (Nivel A)', true, null, '§6 Cardio, entrenamiento concurrente y pasos › Mínimos de salud (OMS, 2020)
Ejercicios de fuerza para todos los grupos musculares grandes 2 o más días por semana. (Nivel A)', '§6 Cardio, entrenamiento concurrente y pasos › Mínimos de salud (OMS, 2020)', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '33239350' or lower(doi) = lower('10.1136/bjsports-2020-102955'));

-- 9. Meeusen R y cols. (2013). Overtraining syndrome: ECSS/ACSM consensus. Med Sci Sports Exerc 45:186.
update public.research_sources set
  title = 'Prevention, diagnosis, and treatment of the overtraining syndrome: joint consensus statement of the European College of Sport Science and the American College of Sports Medicine',
  authors = 'Meeusen R, Duclos M, Foster C, Fry A, Gleeson M, Nieman D y cols.',
  year = 2013,
  journal = 'Med Sci Sports Exerc 45:186-205',
  doi = '10.1249/MSS.0b013e318279a10a',
  pmid = '23247672',
  url = null,
  source_type = 'guia_oficial',
  evidence_grade = null,
  topic = 'entrenamiento',
  summary = 'El consenso de la ECSS y el ACSM (Meeusen y cols., 2013) distingue tres niveles:',
  is_open_access = false,
  key_points = array['Regla del creador «Días de descanso: crecemos al recuperarnos»: con matiz. La recuperación es parte del proceso; si el rendimiento baja varias sesiones, reducir volumen o hacer una descarga.']::text[],
  body = null,
  library_place = '§5 Fuerza, progresión, descargas y sobreentrenamiento › Sobreentrenamiento',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '23247672' or lower(doi) = lower('10.1249/MSS.0b013e318279a10a');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000009', 'Prevention, diagnosis, and treatment of the overtraining syndrome: joint consensus statement of the European College of Sport Science and the American College of Sports Medicine', 'Meeusen R, Duclos M, Foster C, Fry A, Gleeson M, Nieman D y cols.', 2013, 'Med Sci Sports Exerc 45:186-205', '10.1249/MSS.0b013e318279a10a', '23247672', null, 'guia_oficial', null, 'entrenamiento', 'El consenso de la ECSS y el ACSM (Meeusen y cols., 2013) distingue tres niveles:', false, array['Regla del creador «Días de descanso: crecemos al recuperarnos»: con matiz. La recuperación es parte del proceso; si el rendimiento baja varias sesiones, reducir volumen o hacer una descarga.']::text[], null, '§5 Fuerza, progresión, descargas y sobreentrenamiento › Sobreentrenamiento', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '23247672' or lower(doi) = lower('10.1249/MSS.0b013e318279a10a'));

-- 10. Sawka MN y cols. (2007). ACSM position stand: exercise and fluid replacement. Med Sci Sports Exerc 39:377.
update public.research_sources set
  title = 'American College of Sports Medicine position stand. Exercise and fluid replacement',
  authors = 'Sawka MN, Burke LM, Eichner ER, Maughan RJ, Montain SJ, Stachenfeld NS',
  year = 2007,
  journal = 'Med Sci Sports Exerc 39:377-90',
  doi = '10.1249/mss.0b013e31802ca597',
  pmid = '17277604',
  url = null,
  source_type = 'guia_oficial',
  evidence_grade = 'A',
  topic = 'salud',
  summary = 'La postura del ACSM sobre reposición de líquidos (Sawka y cols., 2007) busca evitar perder más de 2 % del peso corporal por sudor durante el ejercicio. A partir de ahí el rendimiento puede empeorar. (Nivel A)',
  is_open_access = false,
  key_points = array['Regla del creador «La deshidratación quita 20 % de fuerza»: se corrige. El rendimiento cae con pérdidas ≥2 % del peso; la caída real es mucho menor que 20 %.']::text[],
  body = null,
  library_place = '§9 Hidratación, alcohol y estrés › Hidratación',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '17277604' or lower(doi) = lower('10.1249/mss.0b013e31802ca597');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000010', 'American College of Sports Medicine position stand. Exercise and fluid replacement', 'Sawka MN, Burke LM, Eichner ER, Maughan RJ, Montain SJ, Stachenfeld NS', 2007, 'Med Sci Sports Exerc 39:377-90', '10.1249/mss.0b013e31802ca597', '17277604', null, 'guia_oficial', 'A', 'salud', 'La postura del ACSM sobre reposición de líquidos (Sawka y cols., 2007) busca evitar perder más de 2 % del peso corporal por sudor durante el ejercicio. A partir de ahí el rendimiento puede empeorar. (Nivel A)', false, array['Regla del creador «La deshidratación quita 20 % de fuerza»: se corrige. El rendimiento cae con pérdidas ≥2 % del peso; la caída real es mucho menor que 20 %.']::text[], null, '§9 Hidratación, alcohol y estrés › Hidratación', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '17277604' or lower(doi) = lower('10.1249/mss.0b013e31802ca597'));

-- 11. USDA/HHS (2026). Dietary Guidelines for Americans 2025–2030 (resumen) y análisis de Harvard.
update public.research_sources set
  title = 'Dietary Guidelines for Americans, 2025–2030',
  authors = 'U.S. Department of Agriculture; U.S. Department of Health and Human Services',
  year = 2026,
  journal = null,
  doi = null,
  pmid = null,
  url = 'https://www.dietaryguidelines.gov/',
  source_type = 'guia_oficial',
  evidence_grade = 'A',
  topic = 'nutricion',
  summary = 'Guía general de EE. UU. 2025–2030 · 1,2–1,6 g/kg · B',
  is_open_access = true,
  key_points = array['Regla del creador «Ultraprocesados y eat real food»: respaldada. Basar la dieta en alimentos poco procesados facilita el déficit.']::text[],
  body = '§2 Proteína › Cantidad total
La guía alimentaria oficial de EE. UU. 2025–2030 (publicada el 7 de enero de 2026) subió la meta a 1,2–1,6 g/kg. Ha recibido críticas por enfatizar la proteína animal, y la mayoría de la población ya cumple el mínimo.

§3 Carbohidratos, grasas, fibra y horario de comidas › Carbohidratos y grasas
Grasas: no bajar de ~20 % de las calorías, por la salud hormonal y la absorción de vitaminas. Mantener la grasa saturada por debajo de ~10 % de las calorías. La guía de EE. UU. 2025–2030 conservó ese límite. (Nivel A)

§9 Hidratación, alcohol y estrés › Alcohol
La guía de EE. UU. 2025–2030 retiró sus recomendaciones numéricas sobre alcohol; organizaciones de salud como la OMS indican que menos es mejor.',
  library_place = '§2 Proteína',
  in_library = true,
  verified_at = '2026-12-06'
where url = 'https://www.dietaryguidelines.gov/';
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000011', 'Dietary Guidelines for Americans, 2025–2030', 'U.S. Department of Agriculture; U.S. Department of Health and Human Services', 2026, null, null, null, 'https://www.dietaryguidelines.gov/', 'guia_oficial', 'A', 'nutricion', 'Guía general de EE. UU. 2025–2030 · 1,2–1,6 g/kg · B', true, array['Regla del creador «Ultraprocesados y eat real food»: respaldada. Basar la dieta en alimentos poco procesados facilita el déficit.']::text[], '§2 Proteína › Cantidad total
La guía alimentaria oficial de EE. UU. 2025–2030 (publicada el 7 de enero de 2026) subió la meta a 1,2–1,6 g/kg. Ha recibido críticas por enfatizar la proteína animal, y la mayoría de la población ya cumple el mínimo.

§3 Carbohidratos, grasas, fibra y horario de comidas › Carbohidratos y grasas
Grasas: no bajar de ~20 % de las calorías, por la salud hormonal y la absorción de vitaminas. Mantener la grasa saturada por debajo de ~10 % de las calorías. La guía de EE. UU. 2025–2030 conservó ese límite. (Nivel A)

§9 Hidratación, alcohol y estrés › Alcohol
La guía de EE. UU. 2025–2030 retiró sus recomendaciones numéricas sobre alcohol; organizaciones de salud como la OMS indican que menos es mejor.', '§2 Proteína', true, '2026-12-06'
where not exists (select 1 from public.research_sources where url = 'https://www.dietaryguidelines.gov/');

-- 12. NIH Office of Dietary Supplements. Magnesium fact sheet.
update public.research_sources set
  title = 'Magnesium: Fact Sheet for Health Professionals',
  authors = 'NIH Office of Dietary Supplements',
  year = null,
  journal = null,
  doi = null,
  pmid = null,
  url = 'https://ods.od.nih.gov/factsheets/Magnesium-HealthProfessional/',
  source_type = 'guia_oficial',
  evidence_grade = 'B',
  topic = 'nutricion',
  summary = 'En un ensayo del NIH (Hall y cols., 2019), con la dieta ultraprocesada las personas comieron unas 500 kcal más al día y ganaron 0,9 kg en 2 semanas. Con la dieta sin procesar perdieron 0,9 kg. Ambas dietas ofrecían las mismas calorías, azúcar, grasa y fibra. (Nivel B)',
  is_open_access = true,
  key_points = array['Regla del creador «Magnesio 400–600 mg en suplemento»: se corrige. Máximo 350 mg/día en suplementos (sin contar comida).']::text[],
  body = null,
  library_place = '§3 Carbohidratos, grasas, fibra y horario de comidas › Fibra y calidad de los alimentos',
  in_library = true,
  verified_at = '2026-12-06'
where url = 'https://ods.od.nih.gov/factsheets/Magnesium-HealthProfessional/';
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000012', 'Magnesium: Fact Sheet for Health Professionals', 'NIH Office of Dietary Supplements', null, null, null, null, 'https://ods.od.nih.gov/factsheets/Magnesium-HealthProfessional/', 'guia_oficial', 'B', 'nutricion', 'En un ensayo del NIH (Hall y cols., 2019), con la dieta ultraprocesada las personas comieron unas 500 kcal más al día y ganaron 0,9 kg en 2 semanas. Con la dieta sin procesar perdieron 0,9 kg. Ambas dietas ofrecían las mismas calorías, azúcar, grasa y fibra. (Nivel B)', true, array['Regla del creador «Magnesio 400–600 mg en suplemento»: se corrige. Máximo 350 mg/día en suplementos (sin contar comida).']::text[], null, '§3 Carbohidratos, grasas, fibra y horario de comidas › Fibra y calidad de los alimentos', true, '2026-12-06'
where not exists (select 1 from public.research_sources where url = 'https://ods.od.nih.gov/factsheets/Magnesium-HealthProfessional/');

-- 13. Bell L y cols. (2023). Integrating deloading into strength and physique sports (Delphi). Sports Med Open 9:87.
update public.research_sources set
  title = 'Integrating Deloading into Strength and Physique Sports Training Programmes: An International Delphi Consensus Approach',
  authors = 'Bell L, Strafford BW, Coleman M, Androulakis Korakakis P, Nolan D',
  year = 2023,
  journal = 'Sports Med Open 9:87',
  doi = '10.1186/s40798-023-00633-0',
  pmid = '37730925',
  url = null,
  source_type = 'opinion_experta',
  evidence_grade = 'C',
  topic = 'entrenamiento',
  summary = 'Un consenso Delphi con entrenadores de fuerza y físico (Bell y cols., 2023) define la descarga como una reducción planificada del esfuerzo para recuperarse antes del siguiente ciclo. Se basa en opinión de expertos, no en ensayos. (Nivel C)',
  is_open_access = true,
  key_points = array['Regla del creador «Diet breaks casi obligatorios en procesos largos»: con matiz. En personas entrenadas no mejoran la pérdida de grasa ni el músculo; sirven como alivio psicológico. El beneficio de MATADOR fue en hombres con obesidad.', 'Regla del creador «Días de descanso: crecemos al recuperarnos»: con matiz. La recuperación es parte del proceso; si el rendimiento baja varias sesiones, reducir volumen o hacer una descarga.']::text[],
  body = null,
  library_place = '§5 Fuerza, progresión, descargas y sobreentrenamiento › Descargas (deload)',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '37730925' or lower(doi) = lower('10.1186/s40798-023-00633-0');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000013', 'Integrating Deloading into Strength and Physique Sports Training Programmes: An International Delphi Consensus Approach', 'Bell L, Strafford BW, Coleman M, Androulakis Korakakis P, Nolan D', 2023, 'Sports Med Open 9:87', '10.1186/s40798-023-00633-0', '37730925', null, 'opinion_experta', 'C', 'entrenamiento', 'Un consenso Delphi con entrenadores de fuerza y físico (Bell y cols., 2023) define la descarga como una reducción planificada del esfuerzo para recuperarse antes del siguiente ciclo. Se basa en opinión de expertos, no en ensayos. (Nivel C)', true, array['Regla del creador «Diet breaks casi obligatorios en procesos largos»: con matiz. En personas entrenadas no mejoran la pérdida de grasa ni el músculo; sirven como alivio psicológico. El beneficio de MATADOR fue en hombres con obesidad.', 'Regla del creador «Días de descanso: crecemos al recuperarnos»: con matiz. La recuperación es parte del proceso; si el rendimiento baja varias sesiones, reducir volumen o hacer una descarga.']::text[], null, '§5 Fuerza, progresión, descargas y sobreentrenamiento › Descargas (deload)', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '37730925' or lower(doi) = lower('10.1186/s40798-023-00633-0'));

-- 14. Murphy C, Koehler K (2022). Energy deficiency impairs resistance training gains in lean mass. Scand J Med Sci 
update public.research_sources set
  title = 'Energy deficiency impairs resistance training gains in lean mass but not strength: A meta-analysis and meta-regression',
  authors = 'Murphy C, Koehler K',
  year = 2022,
  journal = 'Scand J Med Sci Sports 32:125-137',
  doi = '10.1111/sms.14075',
  pmid = '34623696',
  url = null,
  source_type = 'metaanalisis',
  evidence_grade = 'A',
  topic = 'recomposicion',
  summary = 'Un metaanálisis con metarregresión (Murphy y Koehler, 2022) halló que un déficit de unas 500 kcal/día anula la ganancia de masa magra del entrenamiento, pero no la de fuerza. Recomienda evitar déficits mayores a 500 kcal/día si se quiere conservar músculo. (Nivel A)',
  is_open_access = false,
  key_points = array['Regla del creador «Déficit de −500 kcal, ~0,5 kg por semana»: respaldada. 0,5–1 % del peso por semana; no pasar de ~500 kcal/día si se quiere ganar o conservar músculo.', 'Regla del creador «Ante estancamiento, subir pasos antes que bajar comida»: respaldada. Mantiene el gasto y la masa magra sin déficit más grande.', 'La menciona el creador original en sus videos.']::text[],
  body = null,
  library_place = '§1 Balance energético y composición corporal › Déficit (fase de pérdida de grasa)',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '34623696' or lower(doi) = lower('10.1111/sms.14075');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000014', 'Energy deficiency impairs resistance training gains in lean mass but not strength: A meta-analysis and meta-regression', 'Murphy C, Koehler K', 2022, 'Scand J Med Sci Sports 32:125-137', '10.1111/sms.14075', '34623696', null, 'metaanalisis', 'A', 'recomposicion', 'Un metaanálisis con metarregresión (Murphy y Koehler, 2022) halló que un déficit de unas 500 kcal/día anula la ganancia de masa magra del entrenamiento, pero no la de fuerza. Recomienda evitar déficits mayores a 500 kcal/día si se quiere conservar músculo. (Nivel A)', false, array['Regla del creador «Déficit de −500 kcal, ~0,5 kg por semana»: respaldada. 0,5–1 % del peso por semana; no pasar de ~500 kcal/día si se quiere ganar o conservar músculo.', 'Regla del creador «Ante estancamiento, subir pasos antes que bajar comida»: respaldada. Mantiene el gasto y la masa magra sin déficit más grande.', 'La menciona el creador original en sus videos.']::text[], null, '§1 Balance energético y composición corporal › Déficit (fase de pérdida de grasa)', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '34623696' or lower(doi) = lower('10.1111/sms.14075'));

-- 15. Garthe I y cols. (2011). Effect of two different weight-loss rates on body composition and strength. Int J Spo
update public.research_sources set
  title = 'Effect of two different weight-loss rates on body composition and strength and power-related performance in elite athletes',
  authors = 'Garthe I, Raastad T, Refsnes PE, Koivisto A, Sundgot-Borgen J',
  year = 2011,
  journal = 'Int J Sport Nutr Exerc Metab 21:97-104',
  doi = '10.1123/ijsnem.21.2.97',
  pmid = '21558571',
  url = null,
  source_type = 'ensayo_controlado',
  evidence_grade = 'B',
  topic = 'recomposicion',
  summary = 'En atletas de élite, perder 0,7 % del peso por semana preservó mejor la masa magra y la fuerza que perder 1,4 % (Garthe y cols., 2011). El grupo lento perdió 31 % de su grasa frente a 21 % del grupo rápido. (Nivel B)',
  is_open_access = false,
  key_points = array['Regla del creador «Déficit de −500 kcal, ~0,5 kg por semana»: respaldada. 0,5–1 % del peso por semana; no pasar de ~500 kcal/día si se quiere ganar o conservar músculo.', 'Regla del creador «Resultados de clientes (−10 kg en 6 semanas, etc.)»: sin evidencia. Son casos individuales; lo realista es 0,5–1 % del peso por semana.']::text[],
  body = null,
  library_place = '§1 Balance energético y composición corporal › Déficit (fase de pérdida de grasa)',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '21558571' or lower(doi) = lower('10.1123/ijsnem.21.2.97');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000015', 'Effect of two different weight-loss rates on body composition and strength and power-related performance in elite athletes', 'Garthe I, Raastad T, Refsnes PE, Koivisto A, Sundgot-Borgen J', 2011, 'Int J Sport Nutr Exerc Metab 21:97-104', '10.1123/ijsnem.21.2.97', '21558571', null, 'ensayo_controlado', 'B', 'recomposicion', 'En atletas de élite, perder 0,7 % del peso por semana preservó mejor la masa magra y la fuerza que perder 1,4 % (Garthe y cols., 2011). El grupo lento perdió 31 % de su grasa frente a 21 % del grupo rápido. (Nivel B)', false, array['Regla del creador «Déficit de −500 kcal, ~0,5 kg por semana»: respaldada. 0,5–1 % del peso por semana; no pasar de ~500 kcal/día si se quiere ganar o conservar músculo.', 'Regla del creador «Resultados de clientes (−10 kg en 6 semanas, etc.)»: sin evidencia. Son casos individuales; lo realista es 0,5–1 % del peso por semana.']::text[], null, '§1 Balance energético y composición corporal › Déficit (fase de pérdida de grasa)', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '21558571' or lower(doi) = lower('10.1123/ijsnem.21.2.97'));

-- 16. Roth C y cols. (2022). Lean mass sparing during caloric restriction: role of training volume. Eur J Appl Physi
update public.research_sources set
  title = 'Lean mass sparing in resistance-trained athletes during caloric restriction: the role of resistance training volume',
  authors = 'Roth C, Schoenfeld BJ, Behringer M',
  year = 2022,
  journal = 'Eur J Appl Physiol 122:1129-1151',
  doi = '10.1007/s00421-022-04896-5',
  pmid = '35146569',
  url = null,
  source_type = 'opinion_experta',
  evidence_grade = 'B',
  topic = 'recomposicion',
  summary = 'Hacer 10 o más series semanales por grupo muscular durante el déficit se asocia a poca o ninguna pérdida de masa magra (Roth y cols., 2022). (Nivel B)',
  is_open_access = true,
  key_points = array['Regla del creador «Déficit agresivo de 8 semanas solo con ≤15–16 % de grasa»: con matiz. Válido como fase corta, pero cuesta más masa magra; subir la proteína a 2,2–2,4 g/kg y mantener el volumen de entrenamiento.']::text[],
  body = null,
  library_place = '§1 Balance energético y composición corporal › Déficit (fase de pérdida de grasa)',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '35146569' or lower(doi) = lower('10.1007/s00421-022-04896-5');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000016', 'Lean mass sparing in resistance-trained athletes during caloric restriction: the role of resistance training volume', 'Roth C, Schoenfeld BJ, Behringer M', 2022, 'Eur J Appl Physiol 122:1129-1151', '10.1007/s00421-022-04896-5', '35146569', null, 'opinion_experta', 'B', 'recomposicion', 'Hacer 10 o más series semanales por grupo muscular durante el déficit se asocia a poca o ninguna pérdida de masa magra (Roth y cols., 2022). (Nivel B)', true, array['Regla del creador «Déficit agresivo de 8 semanas solo con ≤15–16 % de grasa»: con matiz. Válido como fase corta, pero cuesta más masa magra; subir la proteína a 2,2–2,4 g/kg y mantener el volumen de entrenamiento.']::text[], null, '§1 Balance energético y composición corporal › Déficit (fase de pérdida de grasa)', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '35146569' or lower(doi) = lower('10.1007/s00421-022-04896-5'));

-- 17. Helms ER y cols. (2014). Evidence-based recommendations for natural bodybuilding contest preparation. J Int So
update public.research_sources set
  title = 'Evidence-based recommendations for natural bodybuilding contest preparation: nutrition and supplementation',
  authors = 'Helms ER, Aragon AA, Fitschen PJ',
  year = 2014,
  journal = 'J Int Soc Sports Nutr 11:20',
  doi = '10.1186/1550-2783-11-20',
  pmid = '24864135',
  url = null,
  source_type = 'opinion_experta',
  evidence_grade = null,
  topic = 'nutricion',
  summary = 'No bajar de 20 %; dentro del rango oficial.',
  is_open_access = true,
  key_points = array['Regla del creador «Grasas ~20 % y el resto en carbohidratos»: respaldada. No bajar de 20 %; dentro del rango oficial.', 'Regla del creador «Resultados de clientes (−10 kg en 6 semanas, etc.)»: sin evidencia. Son casos individuales; lo realista es 0,5–1 % del peso por semana.']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '24864135' or lower(doi) = lower('10.1186/1550-2783-11-20');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000017', 'Evidence-based recommendations for natural bodybuilding contest preparation: nutrition and supplementation', 'Helms ER, Aragon AA, Fitschen PJ', 2014, 'J Int Soc Sports Nutr 11:20', '10.1186/1550-2783-11-20', '24864135', null, 'opinion_experta', null, 'nutricion', 'No bajar de 20 %; dentro del rango oficial.', true, array['Regla del creador «Grasas ~20 % y el resto en carbohidratos»: respaldada. No bajar de 20 %; dentro del rango oficial.', 'Regla del creador «Resultados de clientes (−10 kg en 6 semanas, etc.)»: sin evidencia. Son casos individuales; lo realista es 0,5–1 % del peso por semana.']::text[], null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '24864135' or lower(doi) = lower('10.1186/1550-2783-11-20'));

-- 18. Helms ER y cols. (2023). Effect of small and large energy surpluses. Sports Med Open 9:102.
update public.research_sources set
  title = 'Effect of Small and Large Energy Surpluses on Strength, Muscle, and Skinfold Thickness in Resistance-Trained Individuals: A Parallel Groups Design',
  authors = 'Helms ER, Spence AJ, Sousa C, Kreiger J, Taylor S, Oranchuk DJ y cols.',
  year = 2023,
  journal = 'Sports Med Open 9:102',
  doi = '10.1186/s40798-023-00651-y',
  pmid = '37914977',
  url = null,
  source_type = 'ensayo_controlado',
  evidence_grade = 'B',
  topic = 'recomposicion',
  summary = 'En levantadores entrenados, un superávit de 15 % no ganó más músculo que uno de 5 %. Solo aumentó la grasa más rápido (Helms y cols., 2023). (Nivel B)',
  is_open_access = true,
  key_points = array['Regla del creador «Superávit máx. ~200 kcal»: respaldada. Superávit pequeño (5–10 %); más superávit solo suma grasa.']::text[],
  body = null,
  library_place = '§1 Balance energético y composición corporal › Superávit (fase de ganancia de músculo)',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '37914977' or lower(doi) = lower('10.1186/s40798-023-00651-y');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000018', 'Effect of Small and Large Energy Surpluses on Strength, Muscle, and Skinfold Thickness in Resistance-Trained Individuals: A Parallel Groups Design', 'Helms ER, Spence AJ, Sousa C, Kreiger J, Taylor S, Oranchuk DJ y cols.', 2023, 'Sports Med Open 9:102', '10.1186/s40798-023-00651-y', '37914977', null, 'ensayo_controlado', 'B', 'recomposicion', 'En levantadores entrenados, un superávit de 15 % no ganó más músculo que uno de 5 %. Solo aumentó la grasa más rápido (Helms y cols., 2023). (Nivel B)', true, array['Regla del creador «Superávit máx. ~200 kcal»: respaldada. Superávit pequeño (5–10 %); más superávit solo suma grasa.']::text[], null, '§1 Balance energético y composición corporal › Superávit (fase de ganancia de músculo)', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '37914977' or lower(doi) = lower('10.1186/s40798-023-00651-y'));

-- 19. Peos JJ y cols. (2021). Continuous versus intermittent dieting: the ICECAP trial. Med Sci Sports Exerc 53:1685
update public.research_sources set
  title = 'Continuous versus Intermittent Dieting for Fat Loss and Fat-Free Mass Retention in Resistance-trained Adults: The ICECAP Trial',
  authors = 'Peos JJ, Helms ER, Fournier PA, Ong J, Hall C, Krieger J y cols.',
  year = 2021,
  journal = 'Med Sci Sports Exerc 53:1685-1698',
  doi = '10.1249/MSS.0000000000002636',
  pmid = '33587549',
  url = null,
  source_type = 'ensayo_controlado',
  evidence_grade = 'B',
  topic = 'recomposicion',
  summary = 'En el ensayo ICECAP, alternar 3 semanas de déficit con 1 semana en mantenimiento dio la misma pérdida de grasa y la misma masa libre de grasa que la dieta continua (Peos y cols., 2021). Solo alarga el proceso. (Nivel B)',
  is_open_access = false,
  key_points = array['Regla del creador «Diet breaks casi obligatorios en procesos largos»: con matiz. En personas entrenadas no mejoran la pérdida de grasa ni el músculo; sirven como alivio psicológico. El beneficio de MATADOR fue en hombres con obesidad.']::text[],
  body = null,
  library_place = '§1 Balance energético y composición corporal › Pausas en la dieta (diet breaks)',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '33587549' or lower(doi) = lower('10.1249/MSS.0000000000002636');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000019', 'Continuous versus Intermittent Dieting for Fat Loss and Fat-Free Mass Retention in Resistance-trained Adults: The ICECAP Trial', 'Peos JJ, Helms ER, Fournier PA, Ong J, Hall C, Krieger J y cols.', 2021, 'Med Sci Sports Exerc 53:1685-1698', '10.1249/MSS.0000000000002636', '33587549', null, 'ensayo_controlado', 'B', 'recomposicion', 'En el ensayo ICECAP, alternar 3 semanas de déficit con 1 semana en mantenimiento dio la misma pérdida de grasa y la misma masa libre de grasa que la dieta continua (Peos y cols., 2021). Solo alarga el proceso. (Nivel B)', false, array['Regla del creador «Diet breaks casi obligatorios en procesos largos»: con matiz. En personas entrenadas no mejoran la pérdida de grasa ni el músculo; sirven como alivio psicológico. El beneficio de MATADOR fue en hombres con obesidad.']::text[], null, '§1 Balance energético y composición corporal › Pausas en la dieta (diet breaks)', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '33587549' or lower(doi) = lower('10.1249/MSS.0000000000002636'));

-- 20. Campbell BI y cols. (2023). Intermittent diet breaks in resistance-trained females. J Hum Kinet.
update public.research_sources set
  title = 'The Effects of Intermittent Diet Breaks during 25% Energy Restriction on Body Composition and Resting Metabolic Rate in Resistance-Trained Females: A Randomized Controlled Trial',
  authors = 'Siedler MR, Lewis MH, Trexler ET, Lamadrid P, Waddell BJ, Bishop SF y cols.',
  year = 2023,
  journal = 'J Hum Kinet 86:117-132',
  doi = '10.5114/jhk/159960',
  pmid = '37181269',
  url = null,
  source_type = 'ensayo_controlado',
  evidence_grade = null,
  topic = 'nutricion',
  summary = 'En personas entrenadas no mejoran la pérdida de grasa ni el músculo; sirven como alivio psicológico. El beneficio de MATADOR fue en hombres con obesidad.',
  is_open_access = true,
  key_points = array['Regla del creador «Diet breaks casi obligatorios en procesos largos»: con matiz. En personas entrenadas no mejoran la pérdida de grasa ni el músculo; sirven como alivio psicológico. El beneficio de MATADOR fue en hombres con obesidad.', 'En el artículo, Campbell BI es el autor sénior; la primera autora es Siedler MR.']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '37181269' or lower(doi) = lower('10.5114/jhk/159960');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000020', 'The Effects of Intermittent Diet Breaks during 25% Energy Restriction on Body Composition and Resting Metabolic Rate in Resistance-Trained Females: A Randomized Controlled Trial', 'Siedler MR, Lewis MH, Trexler ET, Lamadrid P, Waddell BJ, Bishop SF y cols.', 2023, 'J Hum Kinet 86:117-132', '10.5114/jhk/159960', '37181269', null, 'ensayo_controlado', null, 'nutricion', 'En personas entrenadas no mejoran la pérdida de grasa ni el músculo; sirven como alivio psicológico. El beneficio de MATADOR fue en hombres con obesidad.', true, array['Regla del creador «Diet breaks casi obligatorios en procesos largos»: con matiz. En personas entrenadas no mejoran la pérdida de grasa ni el músculo; sirven como alivio psicológico. El beneficio de MATADOR fue en hombres con obesidad.', 'En el artículo, Campbell BI es el autor sénior; la primera autora es Siedler MR.']::text[], null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '37181269' or lower(doi) = lower('10.5114/jhk/159960'));

-- 21. Byrne NM y cols. (2018). Intermittent energy restriction: MATADOR study. Int J Obes.
update public.research_sources set
  title = 'Intermittent energy restriction improves weight loss efficiency in obese men: the MATADOR study',
  authors = 'Byrne NM, Sainsbury A, King NA, Hills AP, Wood RE',
  year = 2018,
  journal = 'Int J Obes (Lond) 42:129-138',
  doi = '10.1038/ijo.2017.206',
  pmid = '28925405',
  url = null,
  source_type = 'ensayo_controlado',
  evidence_grade = null,
  topic = 'nutricion',
  summary = 'En personas entrenadas no mejoran la pérdida de grasa ni el músculo; sirven como alivio psicológico. El beneficio de MATADOR fue en hombres con obesidad.',
  is_open_access = true,
  key_points = array['Regla del creador «Diet breaks casi obligatorios en procesos largos»: con matiz. En personas entrenadas no mejoran la pérdida de grasa ni el músculo; sirven como alivio psicológico. El beneficio de MATADOR fue en hombres con obesidad.']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '28925405' or lower(doi) = lower('10.1038/ijo.2017.206');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000021', 'Intermittent energy restriction improves weight loss efficiency in obese men: the MATADOR study', 'Byrne NM, Sainsbury A, King NA, Hills AP, Wood RE', 2018, 'Int J Obes (Lond) 42:129-138', '10.1038/ijo.2017.206', '28925405', null, 'ensayo_controlado', null, 'nutricion', 'En personas entrenadas no mejoran la pérdida de grasa ni el músculo; sirven como alivio psicológico. El beneficio de MATADOR fue en hombres con obesidad.', true, array['Regla del creador «Diet breaks casi obligatorios en procesos largos»: con matiz. En personas entrenadas no mejoran la pérdida de grasa ni el músculo; sirven como alivio psicológico. El beneficio de MATADOR fue en hombres con obesidad.']::text[], null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '28925405' or lower(doi) = lower('10.1038/ijo.2017.206'));

-- 22. Barakat C y cols. (2020). Body recomposition: can trained individuals build muscle and lose fat? Strength Cond
update public.research_sources set
  title = 'Body Recomposition: Can Trained Individuals Build Muscle and Lose Fat at the Same Time?',
  authors = 'Barakat C, Pearson J, Escalante G, Campbell B, De Souza EO',
  year = 2020,
  journal = 'Strength &amp; Conditioning Journal 42:7-21',
  doi = '10.1519/ssc.0000000000000584',
  pmid = null,
  url = null,
  source_type = 'opinion_experta',
  evidence_grade = 'B',
  topic = 'recomposicion',
  summary = 'Es posible, sobre todo en principiantes, personas que vuelven a entrenar o con más grasa corporal. En avanzados y delgados es lenta. Requiere proteína alta y entrenamiento progresivo (Barakat y cols., 2020). (Nivel B)',
  is_open_access = false,
  key_points = array['Regla del creador «Recomposición con mantenimiento (>14 % de grasa)»: respaldada. Posible también en entrenados, con proteína alta.', 'La menciona el creador original en sus videos.']::text[],
  body = null,
  library_place = '§1 Balance energético y composición corporal › Recomposición (perder grasa y ganar músculo a la vez)',
  in_library = true,
  verified_at = '2026-12-06'
where lower(doi) = lower('10.1519/ssc.0000000000000584');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000022', 'Body Recomposition: Can Trained Individuals Build Muscle and Lose Fat at the Same Time?', 'Barakat C, Pearson J, Escalante G, Campbell B, De Souza EO', 2020, 'Strength &amp; Conditioning Journal 42:7-21', '10.1519/ssc.0000000000000584', null, null, 'opinion_experta', 'B', 'recomposicion', 'Es posible, sobre todo en principiantes, personas que vuelven a entrenar o con más grasa corporal. En avanzados y delgados es lenta. Requiere proteína alta y entrenamiento progresivo (Barakat y cols., 2020). (Nivel B)', false, array['Regla del creador «Recomposición con mantenimiento (>14 % de grasa)»: respaldada. Posible también en entrenados, con proteína alta.', 'La menciona el creador original en sus videos.']::text[], null, '§1 Balance energético y composición corporal › Recomposición (perder grasa y ganar músculo a la vez)', true, '2026-12-06'
where not exists (select 1 from public.research_sources where lower(doi) = lower('10.1519/ssc.0000000000000584'));

-- 23. Trexler ET y cols. (2014). Metabolic adaptation to weight loss. J Int Soc Sports Nutr 11:7.
update public.research_sources set
  title = 'Metabolic adaptation to weight loss: implications for the athlete',
  authors = 'Trexler ET, Smith-Ryan AE, Norton LE',
  year = 2014,
  journal = 'J Int Soc Sports Nutr 11:7',
  doi = '10.1186/1550-2783-11-7',
  pmid = '24571926',
  url = null,
  source_type = 'opinion_experta',
  evidence_grade = null,
  topic = 'nutricion',
  summary = 'Ganar músculo y moverse más sí sube el gasto; el concepto de "techo" no está probado.',
  is_open_access = true,
  key_points = array['Regla del creador «Empujar el techo metabólico»: sin evidencia. Ganar músculo y moverse más sí sube el gasto; el concepto de "techo" no está probado.', 'Regla del creador «El metabolismo se adapta en déficit»: respaldada. Es real pero moderada; se compensa con pasos y ajustes.']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '24571926' or lower(doi) = lower('10.1186/1550-2783-11-7');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000023', 'Metabolic adaptation to weight loss: implications for the athlete', 'Trexler ET, Smith-Ryan AE, Norton LE', 2014, 'J Int Soc Sports Nutr 11:7', '10.1186/1550-2783-11-7', '24571926', null, 'opinion_experta', null, 'nutricion', 'Ganar músculo y moverse más sí sube el gasto; el concepto de "techo" no está probado.', true, array['Regla del creador «Empujar el techo metabólico»: sin evidencia. Ganar músculo y moverse más sí sube el gasto; el concepto de "techo" no está probado.', 'Regla del creador «El metabolismo se adapta en déficit»: respaldada. Es real pero moderada; se compensa con pasos y ajustes.']::text[], null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '24571926' or lower(doi) = lower('10.1186/1550-2783-11-7'));

-- 24. Westerterp KR (2004). Diet induced thermogenesis. Nutr Metab 1:5.
update public.research_sources set
  title = 'Diet induced thermogenesis',
  authors = 'Westerterp KR',
  year = 2004,
  journal = 'Nutr Metab (Lond) 1:5',
  doi = '10.1186/1743-7075-1-5',
  pmid = '15507147',
  url = null,
  source_type = 'opinion_experta',
  evidence_grade = null,
  topic = 'nutricion',
  summary = 'El efecto térmico de los alimentos es ~5–15 % del gasto diario; no existen "calorías negativas".',
  is_open_access = true,
  key_points = array['Regla del creador «Digerir lechuga gasta 50–70 % de sus calorías»: se corrige. El efecto térmico de los alimentos es ~5–15 % del gasto diario; no existen "calorías negativas".']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '15507147' or lower(doi) = lower('10.1186/1743-7075-1-5');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000024', 'Diet induced thermogenesis', 'Westerterp KR', 2004, 'Nutr Metab (Lond) 1:5', '10.1186/1743-7075-1-5', '15507147', null, 'opinion_experta', null, 'nutricion', 'El efecto térmico de los alimentos es ~5–15 % del gasto diario; no existen "calorías negativas".', true, array['Regla del creador «Digerir lechuga gasta 50–70 % de sus calorías»: se corrige. El efecto térmico de los alimentos es ~5–15 % del gasto diario; no existen "calorías negativas".']::text[], null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '15507147' or lower(doi) = lower('10.1186/1743-7075-1-5'));

-- 25. Ensayo de restricción continua vs intermitente, Coastal Carolina University (NCT06079658).
update public.research_sources set
  title = 'The Effects of Continuous vs. Intermittent Caloric Restriction on Fat Loss: A Randomized Controlled Trial',
  authors = 'Coastal Carolina University (NCT06079658)',
  year = null,
  journal = null,
  doi = null,
  pmid = null,
  url = 'https://clinicaltrials.gov/study/NCT06079658',
  source_type = 'ensayo_controlado',
  evidence_grade = null,
  topic = 'recomposicion',
  summary = 'La Base científica AMS la cita entre sus referencias (balance energético y fases).',
  is_open_access = true,
  key_points = array['La menciona el creador original en sus videos.']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where url = 'https://clinicaltrials.gov/study/NCT06079658';
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000025', 'The Effects of Continuous vs. Intermittent Caloric Restriction on Fat Loss: A Randomized Controlled Trial', 'Coastal Carolina University (NCT06079658)', null, null, null, null, 'https://clinicaltrials.gov/study/NCT06079658', 'ensayo_controlado', null, 'recomposicion', 'La Base científica AMS la cita entre sus referencias (balance energético y fases).', true, array['La menciona el creador original en sus videos.']::text[], null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where url = 'https://clinicaltrials.gov/study/NCT06079658');

-- 26. Morton RW y cols. (2018). Protein supplementation and resistance training: meta-analysis. Br J Sports Med 52:3
update public.research_sources set
  title = 'A systematic review, meta-analysis and meta-regression of the effect of protein supplementation on resistance training-induced gains in muscle mass and strength in healthy adults',
  authors = 'Morton RW, Murphy KT, McKellar SR, Schoenfeld BJ, Henselmans M, Helms E y cols.',
  year = 2018,
  journal = 'Br J Sports Med 52:376-384',
  doi = '10.1136/bjsports-2017-097608',
  pmid = '28698222',
  url = null,
  source_type = 'metaanalisis',
  evidence_grade = 'A',
  topic = 'nutricion',
  summary = 'En un metaanálisis de 49 estudios con 1 863 personas, la proteína aumentó la fuerza y la masa magra que da el entrenamiento. Por encima de unos 1,6 g/kg/día no hubo más ganancia (Morton y cols., 2018). El intervalo de confianza llega a ~2,2 g/kg, por eso se usa ese techo práctico. (Nivel A)',
  is_open_access = true,
  key_points = array['Regla del creador «Proteína 1,6 g/kg»: respaldada. 1,6 g/kg es el punto de corte promedio; usar 1,6–2,2 g/kg, y 1,9–2,4 en déficit.', 'Regla del creador «1,6 g por kilo de masa muscular (un video)»: se corrige. La cifra de los estudios es por kilo de peso corporal.']::text[],
  body = null,
  library_place = '§2 Proteína › Cantidad total',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '28698222' or lower(doi) = lower('10.1136/bjsports-2017-097608');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000026', 'A systematic review, meta-analysis and meta-regression of the effect of protein supplementation on resistance training-induced gains in muscle mass and strength in healthy adults', 'Morton RW, Murphy KT, McKellar SR, Schoenfeld BJ, Henselmans M, Helms E y cols.', 2018, 'Br J Sports Med 52:376-384', '10.1136/bjsports-2017-097608', '28698222', null, 'metaanalisis', 'A', 'nutricion', 'En un metaanálisis de 49 estudios con 1 863 personas, la proteína aumentó la fuerza y la masa magra que da el entrenamiento. Por encima de unos 1,6 g/kg/día no hubo más ganancia (Morton y cols., 2018). El intervalo de confianza llega a ~2,2 g/kg, por eso se usa ese techo práctico. (Nivel A)', true, array['Regla del creador «Proteína 1,6 g/kg»: respaldada. 1,6 g/kg es el punto de corte promedio; usar 1,6–2,2 g/kg, y 1,9–2,4 en déficit.', 'Regla del creador «1,6 g por kilo de masa muscular (un video)»: se corrige. La cifra de los estudios es por kilo de peso corporal.']::text[], null, '§2 Proteína › Cantidad total', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '28698222' or lower(doi) = lower('10.1136/bjsports-2017-097608'));

-- 27. Nunes EA y cols. (2022). Protein and lean mass: meta-analysis of 74 trials. J Cachexia Sarcopenia Muscle.
update public.research_sources set
  title = 'Systematic review and meta-analysis of protein intake to support muscle mass and function in healthy adults',
  authors = 'Nunes EA, Colenso-Semple L, McKellar SR, Yau T, Ali MU, Fitzpatrick-Lewis D y cols.',
  year = 2022,
  journal = 'J Cachexia Sarcopenia Muscle 13:795-810',
  doi = '10.1002/jcsm.12922',
  pmid = '35187864',
  url = null,
  source_type = 'metaanalisis',
  evidence_grade = null,
  topic = 'nutricion',
  summary = '1,6 g/kg es el punto de corte promedio; usar 1,6–2,2 g/kg, y 1,9–2,4 en déficit.',
  is_open_access = true,
  key_points = array['Regla del creador «Proteína 1,6 g/kg»: respaldada. 1,6 g/kg es el punto de corte promedio; usar 1,6–2,2 g/kg, y 1,9–2,4 en déficit.', 'La menciona el creador original en sus videos.']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '35187864' or lower(doi) = lower('10.1002/jcsm.12922');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000027', 'Systematic review and meta-analysis of protein intake to support muscle mass and function in healthy adults', 'Nunes EA, Colenso-Semple L, McKellar SR, Yau T, Ali MU, Fitzpatrick-Lewis D y cols.', 2022, 'J Cachexia Sarcopenia Muscle 13:795-810', '10.1002/jcsm.12922', '35187864', null, 'metaanalisis', null, 'nutricion', '1,6 g/kg es el punto de corte promedio; usar 1,6–2,2 g/kg, y 1,9–2,4 en déficit.', true, array['Regla del creador «Proteína 1,6 g/kg»: respaldada. 1,6 g/kg es el punto de corte promedio; usar 1,6–2,2 g/kg, y 1,9–2,4 en déficit.', 'La menciona el creador original en sus videos.']::text[], null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '35187864' or lower(doi) = lower('10.1002/jcsm.12922'));

-- 28. Refalo MC, Trexler ET, Helms ER (2025). Dietary protein and fat-free mass in energy-restricted, resistance-tra
update public.research_sources set
  title = 'Effect of Dietary Protein on Fat-Free Mass in Energy Restricted, Resistance-Trained Individuals: An Updated Systematic Review With Meta-Regression',
  authors = 'Refalo MC, Trexler ET, Helms ER',
  year = 2025,
  journal = 'Strength &amp; Conditioning Journal 48:398-412',
  doi = '10.1519/ssc.0000000000000888',
  pmid = null,
  url = null,
  source_type = 'metaanalisis',
  evidence_grade = 'B',
  topic = 'nutricion',
  summary = 'En déficit, una metarregresión (Refalo, Trexler y Helms, 2025) encontró una relación lineal: más proteína, mejor retención de masa libre de grasa. El efecto fue más claro en hombres, en personas más delgadas y en dietas de más de 4 semanas. Los autores la califican de exploratoria. (Nivel B)',
  is_open_access = false,
  key_points = array['Regla del creador «Déficit agresivo de 8 semanas solo con ≤15–16 % de grasa»: con matiz. Válido como fase corta, pero cuesta más masa magra; subir la proteína a 2,2–2,4 g/kg y mantener el volumen de entrenamiento.', 'Regla del creador «Subir un poco la proteína en déficit agresivo»: respaldada. Usar ~2,2–2,4 g/kg (o 2,3–3,1 g/kg de masa magra).']::text[],
  body = null,
  library_place = '§2 Proteína › Cantidad total',
  in_library = true,
  verified_at = '2026-12-06'
where lower(doi) = lower('10.1519/ssc.0000000000000888');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000028', 'Effect of Dietary Protein on Fat-Free Mass in Energy Restricted, Resistance-Trained Individuals: An Updated Systematic Review With Meta-Regression', 'Refalo MC, Trexler ET, Helms ER', 2025, 'Strength &amp; Conditioning Journal 48:398-412', '10.1519/ssc.0000000000000888', null, null, 'metaanalisis', 'B', 'nutricion', 'En déficit, una metarregresión (Refalo, Trexler y Helms, 2025) encontró una relación lineal: más proteína, mejor retención de masa libre de grasa. El efecto fue más claro en hombres, en personas más delgadas y en dietas de más de 4 semanas. Los autores la califican de exploratoria. (Nivel B)', false, array['Regla del creador «Déficit agresivo de 8 semanas solo con ≤15–16 % de grasa»: con matiz. Válido como fase corta, pero cuesta más masa magra; subir la proteína a 2,2–2,4 g/kg y mantener el volumen de entrenamiento.', 'Regla del creador «Subir un poco la proteína en déficit agresivo»: respaldada. Usar ~2,2–2,4 g/kg (o 2,3–3,1 g/kg de masa magra).']::text[], null, '§2 Proteína › Cantidad total', true, '2026-12-06'
where not exists (select 1 from public.research_sources where lower(doi) = lower('10.1519/ssc.0000000000000888'));

-- 29. Schoenfeld BJ, Aragon AA (2018). How much protein can the body use in a single meal? J Int Soc Sports Nutr.
update public.research_sources set
  title = 'How much protein can the body use in a single meal for muscle-building? Implications for daily protein distribution',
  authors = 'Schoenfeld BJ, Aragon AA',
  year = 2018,
  journal = 'J Int Soc Sports Nutr 15:10',
  doi = '10.1186/s12970-018-0215-1',
  pmid = '29497353',
  url = null,
  source_type = 'opinion_experta',
  evidence_grade = 'B',
  topic = 'nutricion',
  summary = 'Schoenfeld y Aragon (2018) proponen 0,4 g/kg por comida en al menos 4 comidas, y hasta 0,55 g/kg si se busca 2,2 g/kg al día. (Nivel B)',
  is_open_access = true,
  key_points = null,
  body = null,
  library_place = '§2 Proteína › Reparto en el día',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '29497353' or lower(doi) = lower('10.1186/s12970-018-0215-1');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000029', 'How much protein can the body use in a single meal for muscle-building? Implications for daily protein distribution', 'Schoenfeld BJ, Aragon AA', 2018, 'J Int Soc Sports Nutr 15:10', '10.1186/s12970-018-0215-1', '29497353', null, 'opinion_experta', 'B', 'nutricion', 'Schoenfeld y Aragon (2018) proponen 0,4 g/kg por comida en al menos 4 comidas, y hasta 0,55 g/kg si se busca 2,2 g/kg al día. (Nivel B)', true, null, null, '§2 Proteína › Reparto en el día', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '29497353' or lower(doi) = lower('10.1186/s12970-018-0215-1'));

-- 30. Trommelen J y cols. (2023). The anabolic response to protein ingestion has no upper limit. Cell Rep Med 4:1013
update public.research_sources set
  title = 'The anabolic response to protein ingestion during recovery from exercise has no upper limit in magnitude and duration in vivo in humans',
  authors = 'Trommelen J, van Lieshout GAA, Nyakayiru J, Holwerda AM, Smeets JSJ, Hendriks FK y cols.',
  year = 2023,
  journal = 'Cell Rep Med 4:101324',
  doi = '10.1016/j.xcrm.2023.101324',
  pmid = '38118410',
  url = null,
  source_type = 'estudio_agudo',
  evidence_grade = 'B',
  topic = 'nutricion',
  summary = 'Un estudio de 2023 (Trommelen y cols.) mostró que 100 g de proteína en una sola toma producen una respuesta anabólica mayor y más larga (más de 12 h) que 25 g. El "límite de 30 g por comida" es un mito; repartir sigue siendo práctico, pero no obligatorio. (Nivel B)',
  is_open_access = true,
  key_points = array['Regla del creador «Al menos 4 comidas con >25 g de proteína»: con matiz. Buena forma de repartir la proteína; comer más veces no mejora la composición por sí solo y no existe un tope de 30–40 g por comida.']::text[],
  body = null,
  library_place = '§2 Proteína › Reparto en el día',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '38118410' or lower(doi) = lower('10.1016/j.xcrm.2023.101324');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000030', 'The anabolic response to protein ingestion during recovery from exercise has no upper limit in magnitude and duration in vivo in humans', 'Trommelen J, van Lieshout GAA, Nyakayiru J, Holwerda AM, Smeets JSJ, Hendriks FK y cols.', 2023, 'Cell Rep Med 4:101324', '10.1016/j.xcrm.2023.101324', '38118410', null, 'estudio_agudo', 'B', 'nutricion', 'Un estudio de 2023 (Trommelen y cols.) mostró que 100 g de proteína en una sola toma producen una respuesta anabólica mayor y más larga (más de 12 h) que 25 g. El "límite de 30 g por comida" es un mito; repartir sigue siendo práctico, pero no obligatorio. (Nivel B)', true, array['Regla del creador «Al menos 4 comidas con >25 g de proteína»: con matiz. Buena forma de repartir la proteína; comer más veces no mejora la composición por sí solo y no existe un tope de 30–40 g por comida.']::text[], null, '§2 Proteína › Reparto en el día', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '38118410' or lower(doi) = lower('10.1016/j.xcrm.2023.101324'));

-- 31. Hevia-Larraín V y cols. (2021). High-protein plant-based vs omnivorous diet. Sports Med 51:1317.
update public.research_sources set
  title = 'High-Protein Plant-Based Diet Versus a Protein-Matched Omnivorous Diet to Support Resistance Training Adaptations: A Comparison Between Habitual Vegans and Omnivores',
  authors = 'Hevia-Larraín V, Gualano B, Longobardi I, Gil S, Fernandes AL, Costa LAR y cols.',
  year = 2021,
  journal = 'Sports Med 51:1317-1330',
  doi = '10.1007/s40279-021-01434-9',
  pmid = '33599941',
  url = null,
  source_type = 'ensayo_controlado',
  evidence_grade = 'B',
  topic = 'nutricion',
  summary = 'Con 1,6 g/kg/día, veganos y omnívoros ganaron la misma masa muscular y fuerza en 12 semanas (Hevia-Larraín y cols., 2021). Lo confirmó otro ensayo en 2023 con ~2 g/kg. Lo que importa es la cantidad total, no el origen. (Nivel B)',
  is_open_access = false,
  key_points = null,
  body = null,
  library_place = '§2 Proteína › Fuente de la proteína',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '33599941' or lower(doi) = lower('10.1007/s40279-021-01434-9');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000031', 'High-Protein Plant-Based Diet Versus a Protein-Matched Omnivorous Diet to Support Resistance Training Adaptations: A Comparison Between Habitual Vegans and Omnivores', 'Hevia-Larraín V, Gualano B, Longobardi I, Gil S, Fernandes AL, Costa LAR y cols.', 2021, 'Sports Med 51:1317-1330', '10.1007/s40279-021-01434-9', '33599941', null, 'ensayo_controlado', 'B', 'nutricion', 'Con 1,6 g/kg/día, veganos y omnívoros ganaron la misma masa muscular y fuerza en 12 semanas (Hevia-Larraín y cols., 2021). Lo confirmó otro ensayo en 2023 con ~2 g/kg. Lo que importa es la cantidad total, no el origen. (Nivel B)', false, null, null, '§2 Proteína › Fuente de la proteína', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '33599941' or lower(doi) = lower('10.1007/s40279-021-01434-9'));

-- 32. Monteyne AJ y cols. (2023). Vegan and omnivorous high protein diets support comparable hypertrophy. J Nutr 153
update public.research_sources set
  title = 'Vegan and Omnivorous High Protein Diets Support Comparable Daily Myofibrillar Protein Synthesis Rates and Skeletal Muscle Hypertrophy in Young Adults',
  authors = 'Monteyne AJ, Coelho MOC, Murton AJ, Abdelrahman DR, Blackwell JR, Koscien CP y cols.',
  year = 2023,
  journal = 'J Nutr 153:1680-1695',
  doi = '10.1016/j.tjnut.2023.02.023',
  pmid = '36822394',
  url = null,
  source_type = 'ensayo_controlado',
  evidence_grade = 'B',
  topic = 'nutricion',
  summary = 'Con 1,6 g/kg/día, veganos y omnívoros ganaron la misma masa muscular y fuerza en 12 semanas (Hevia-Larraín y cols., 2021). Lo confirmó otro ensayo en 2023 con ~2 g/kg. Lo que importa es la cantidad total, no el origen. (Nivel B)',
  is_open_access = true,
  key_points = null,
  body = null,
  library_place = '§2 Proteína › Fuente de la proteína',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '36822394' or lower(doi) = lower('10.1016/j.tjnut.2023.02.023');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000032', 'Vegan and Omnivorous High Protein Diets Support Comparable Daily Myofibrillar Protein Synthesis Rates and Skeletal Muscle Hypertrophy in Young Adults', 'Monteyne AJ, Coelho MOC, Murton AJ, Abdelrahman DR, Blackwell JR, Koscien CP y cols.', 2023, 'J Nutr 153:1680-1695', '10.1016/j.tjnut.2023.02.023', '36822394', null, 'ensayo_controlado', 'B', 'nutricion', 'Con 1,6 g/kg/día, veganos y omnívoros ganaron la misma masa muscular y fuerza en 12 semanas (Hevia-Larraín y cols., 2021). Lo confirmó otro ensayo en 2023 con ~2 g/kg. Lo que importa es la cantidad total, no el origen. (Nivel B)', true, null, null, '§2 Proteína › Fuente de la proteína', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '36822394' or lower(doi) = lower('10.1016/j.tjnut.2023.02.023'));

-- 33. Devries MC y cols. (2018). Kidney function and higher-protein diets: meta-analysis. J Nutr 148:1760.
update public.research_sources set
  title = 'Changes in Kidney Function Do Not Differ between Healthy Adults Consuming Higher- Compared with Lower- or Normal-Protein Diets: A Systematic Review and Meta-Analysis',
  authors = 'Devries MC, Sithamparapillai A, Brimble KS, Banfield L, Morton RW, Phillips SM',
  year = 2018,
  journal = 'J Nutr 148:1760-1775',
  doi = '10.1093/jn/nxy197',
  pmid = '30383278',
  url = null,
  source_type = 'metaanalisis',
  evidence_grade = 'A',
  topic = 'nutricion',
  summary = 'Un metaanálisis de 28 estudios (Devries y cols., 2018) concluyó que las dietas altas en proteína no dañan la función renal en adultos sanos. (Nivel A)',
  is_open_access = true,
  key_points = null,
  body = null,
  library_place = '§2 Proteína › Seguridad',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '30383278' or lower(doi) = lower('10.1093/jn/nxy197');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000033', 'Changes in Kidney Function Do Not Differ between Healthy Adults Consuming Higher- Compared with Lower- or Normal-Protein Diets: A Systematic Review and Meta-Analysis', 'Devries MC, Sithamparapillai A, Brimble KS, Banfield L, Morton RW, Phillips SM', 2018, 'J Nutr 148:1760-1775', '10.1093/jn/nxy197', '30383278', null, 'metaanalisis', 'A', 'nutricion', 'Un metaanálisis de 28 estudios (Devries y cols., 2018) concluyó que las dietas altas en proteína no dañan la función renal en adultos sanos. (Nivel A)', true, null, null, '§2 Proteína › Seguridad', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '30383278' or lower(doi) = lower('10.1093/jn/nxy197'));

-- 34. Schoenfeld BJ y cols. (2015). Meal frequency and body composition. Nutr Rev.
update public.research_sources set
  title = 'Effects of meal frequency on weight loss and body composition: a meta-analysis',
  authors = 'Schoenfeld BJ, Aragon AA, Krieger JW',
  year = 2015,
  journal = 'Nutr Rev 73:69-82',
  doi = '10.1093/nutrit/nuu017',
  pmid = '26024494',
  url = null,
  source_type = 'metaanalisis',
  evidence_grade = null,
  topic = 'nutricion',
  summary = 'Buena forma de repartir la proteína; comer más veces no mejora la composición por sí solo y no existe un tope de 30–40 g por comida.',
  is_open_access = false,
  key_points = array['Regla del creador «Al menos 4 comidas con >25 g de proteína»: con matiz. Buena forma de repartir la proteína; comer más veces no mejora la composición por sí solo y no existe un tope de 30–40 g por comida.']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '26024494' or lower(doi) = lower('10.1093/nutrit/nuu017');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000034', 'Effects of meal frequency on weight loss and body composition: a meta-analysis', 'Schoenfeld BJ, Aragon AA, Krieger JW', 2015, 'Nutr Rev 73:69-82', '10.1093/nutrit/nuu017', '26024494', null, 'metaanalisis', null, 'nutricion', 'Buena forma de repartir la proteína; comer más veces no mejora la composición por sí solo y no existe un tope de 30–40 g por comida.', false, array['Regla del creador «Al menos 4 comidas con >25 g de proteína»: con matiz. Buena forma de repartir la proteína; comer más veces no mejora la composición por sí solo y no existe un tope de 30–40 g por comida.']::text[], null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '26024494' or lower(doi) = lower('10.1093/nutrit/nuu017'));

-- 35. Leidy HJ y cols. (2011). Meal frequency, appetite and glucose. J Nutr.
update public.research_sources set
  title = 'The effect of eating frequency on appetite control and food intake: brief synopsis of controlled feeding studies',
  authors = 'Leidy HJ, Campbell WW',
  year = 2011,
  journal = 'J Nutr 141:154-7',
  doi = '10.3945/jn.109.114389',
  pmid = '21123467',
  url = null,
  source_type = 'opinion_experta',
  evidence_grade = null,
  topic = 'nutricion',
  summary = 'Buena forma de repartir la proteína; comer más veces no mejora la composición por sí solo y no existe un tope de 30–40 g por comida.',
  is_open_access = false,
  key_points = array['Regla del creador «Al menos 4 comidas con >25 g de proteína»: con matiz. Buena forma de repartir la proteína; comer más veces no mejora la composición por sí solo y no existe un tope de 30–40 g por comida.', 'La menciona el creador original en sus videos.']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '21123467' or lower(doi) = lower('10.3945/jn.109.114389');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000035', 'The effect of eating frequency on appetite control and food intake: brief synopsis of controlled feeding studies', 'Leidy HJ, Campbell WW', 2011, 'J Nutr 141:154-7', '10.3945/jn.109.114389', '21123467', null, 'opinion_experta', null, 'nutricion', 'Buena forma de repartir la proteína; comer más veces no mejora la composición por sí solo y no existe un tope de 30–40 g por comida.', false, array['Regla del creador «Al menos 4 comidas con >25 g de proteína»: con matiz. Buena forma de repartir la proteína; comer más veces no mejora la composición por sí solo y no existe un tope de 30–40 g por comida.', 'La menciona el creador original en sus videos.']::text[], null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '21123467' or lower(doi) = lower('10.3945/jn.109.114389'));

-- 36. Gardner CD y cols. (2018). Low-fat vs low-carbohydrate diet: DIETFITS randomized trial. JAMA 319:667.
update public.research_sources set
  title = 'Effect of Low-Fat vs Low-Carbohydrate Diet on 12-Month Weight Loss in Overweight Adults and the Association With Genotype Pattern or Insulin Secretion: The DIETFITS Randomized Clinical Trial',
  authors = 'Gardner CD, Trepanowski JF, Del Gobbo LC, Hauser ME, Rigdon J, Ioannidis JPA y cols.',
  year = 2018,
  journal = 'JAMA 319:667-679',
  doi = '10.1001/jama.2018.0245',
  pmid = '29466592',
  url = null,
  source_type = 'ensayo_controlado',
  evidence_grade = 'A',
  topic = 'nutricion',
  summary = 'Dieta baja en grasa y dieta baja en carbohidratos dieron la misma pérdida de peso a 12 meses (ensayo DIETFITS, Gardner y cols., JAMA 2018). Ninguna es superior si las calorías son iguales. (Nivel A)',
  is_open_access = true,
  key_points = array['Regla del creador «Carbohidratos altos todos los días; nada de low carb»: con matiz. Con calorías y proteína iguales, bajo en carbos y bajo en grasa pierden lo mismo; keto puede restar algo de masa magra (en parte agua). Carbos altos ayudan a rendir en sesiones largas.']::text[],
  body = null,
  library_place = '§3 Carbohidratos, grasas, fibra y horario de comidas › Carbohidratos y grasas',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '29466592' or lower(doi) = lower('10.1001/jama.2018.0245');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000036', 'Effect of Low-Fat vs Low-Carbohydrate Diet on 12-Month Weight Loss in Overweight Adults and the Association With Genotype Pattern or Insulin Secretion: The DIETFITS Randomized Clinical Trial', 'Gardner CD, Trepanowski JF, Del Gobbo LC, Hauser ME, Rigdon J, Ioannidis JPA y cols.', 2018, 'JAMA 319:667-679', '10.1001/jama.2018.0245', '29466592', null, 'ensayo_controlado', 'A', 'nutricion', 'Dieta baja en grasa y dieta baja en carbohidratos dieron la misma pérdida de peso a 12 meses (ensayo DIETFITS, Gardner y cols., JAMA 2018). Ninguna es superior si las calorías son iguales. (Nivel A)', true, array['Regla del creador «Carbohidratos altos todos los días; nada de low carb»: con matiz. Con calorías y proteína iguales, bajo en carbos y bajo en grasa pierden lo mismo; keto puede restar algo de masa magra (en parte agua). Carbos altos ayudan a rendir en sesiones largas.']::text[], null, '§3 Carbohidratos, grasas, fibra y horario de comidas › Carbohidratos y grasas', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '29466592' or lower(doi) = lower('10.1001/jama.2018.0245'));

-- 37. Vargas-Molina S y cols. (2022). Ketogenic diet in trained individuals.
update public.research_sources set
  title = 'Effects of the Ketogenic Diet on Muscle Hypertrophy in Resistance-Trained Men and Women: A Systematic Review and Meta-Analysis',
  authors = 'Vargas-Molina S, Gómez-Urquiza JL, García-Romero J, Benítez-Porres J',
  year = 2022,
  journal = 'Int J Environ Res Public Health 19',
  doi = '10.3390/ijerph191912629',
  pmid = '36231929',
  url = null,
  source_type = 'metaanalisis',
  evidence_grade = null,
  topic = 'nutricion',
  summary = 'Con calorías y proteína iguales, bajo en carbos y bajo en grasa pierden lo mismo; keto puede restar algo de masa magra (en parte agua). Carbos altos ayudan a rendir en sesiones largas.',
  is_open_access = true,
  key_points = array['Regla del creador «Carbohidratos altos todos los días; nada de low carb»: con matiz. Con calorías y proteína iguales, bajo en carbos y bajo en grasa pierden lo mismo; keto puede restar algo de masa magra (en parte agua). Carbos altos ayudan a rendir en sesiones largas.']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '36231929' or lower(doi) = lower('10.3390/ijerph191912629');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000037', 'Effects of the Ketogenic Diet on Muscle Hypertrophy in Resistance-Trained Men and Women: A Systematic Review and Meta-Analysis', 'Vargas-Molina S, Gómez-Urquiza JL, García-Romero J, Benítez-Porres J', 2022, 'Int J Environ Res Public Health 19', '10.3390/ijerph191912629', '36231929', null, 'metaanalisis', null, 'nutricion', 'Con calorías y proteína iguales, bajo en carbos y bajo en grasa pierden lo mismo; keto puede restar algo de masa magra (en parte agua). Carbos altos ayudan a rendir en sesiones largas.', true, array['Regla del creador «Carbohidratos altos todos los días; nada de low carb»: con matiz. Con calorías y proteína iguales, bajo en carbos y bajo en grasa pierden lo mismo; keto puede restar algo de masa magra (en parte agua). Carbos altos ayudan a rendir en sesiones largas.']::text[], null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '36231929' or lower(doi) = lower('10.3390/ijerph191912629'));

-- 38. Reynolds A y cols. (2019). Carbohydrate quality and human health. Lancet 393:434.
update public.research_sources set
  title = 'Carbohydrate quality and human health: a series of systematic reviews and meta-analyses',
  authors = 'Reynolds A, Mann J, Cummings J, Winter N, Mete E, Te Morenga L',
  year = 2019,
  journal = 'Lancet 393:434-445',
  doi = '10.1016/S0140-6736(18)31809-9',
  pmid = '30638909',
  url = null,
  source_type = 'metaanalisis',
  evidence_grade = 'A',
  topic = 'nutricion',
  summary = 'Un conjunto de metaanálisis encargado por la OMS (Reynolds y cols., Lancet 2019) encontró la mayor reducción de riesgo con 25–29 g de fibra al día. Cada 8 g más al día redujo muertes y enfermedades crónicas entre 5 y 27 %. Comer más fibra también se asoció a menos peso y colesterol. (Nivel A)',
  is_open_access = false,
  key_points = array['Regla del creador «Fibra 15–20 g por 1000 kcal»: respaldada. Por encima del mínimo oficial (14 g/1000 kcal); el mayor beneficio aparece desde 25–29 g/día.']::text[],
  body = null,
  library_place = '§3 Carbohidratos, grasas, fibra y horario de comidas › Fibra y calidad de los alimentos',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '30638909' or lower(doi) = lower('10.1016/S0140-6736(18)31809-9');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000038', 'Carbohydrate quality and human health: a series of systematic reviews and meta-analyses', 'Reynolds A, Mann J, Cummings J, Winter N, Mete E, Te Morenga L', 2019, 'Lancet 393:434-445', '10.1016/S0140-6736(18)31809-9', '30638909', null, 'metaanalisis', 'A', 'nutricion', 'Un conjunto de metaanálisis encargado por la OMS (Reynolds y cols., Lancet 2019) encontró la mayor reducción de riesgo con 25–29 g de fibra al día. Cada 8 g más al día redujo muertes y enfermedades crónicas entre 5 y 27 %. Comer más fibra también se asoció a menos peso y colesterol. (Nivel A)', false, array['Regla del creador «Fibra 15–20 g por 1000 kcal»: respaldada. Por encima del mínimo oficial (14 g/1000 kcal); el mayor beneficio aparece desde 25–29 g/día.']::text[], null, '§3 Carbohidratos, grasas, fibra y horario de comidas › Fibra y calidad de los alimentos', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '30638909' or lower(doi) = lower('10.1016/S0140-6736(18)31809-9'));

-- 39. Howarth NC y cols. (2001). Dietary fiber and weight regulation. Nutr Rev.
update public.research_sources set
  title = 'Dietary fiber and weight regulation',
  authors = 'Howarth NC, Saltzman E, Roberts SB',
  year = 2001,
  journal = 'Nutr Rev 59:129-39',
  doi = '10.1111/j.1753-4887.2001.tb07001.x',
  pmid = '11396693',
  url = null,
  source_type = 'opinion_experta',
  evidence_grade = null,
  topic = 'nutricion',
  summary = '+14 g/día de fibra se asoció a ~10 % menos de ingesta.',
  is_open_access = false,
  key_points = array['Regla del creador «La fibra da saciedad (~400 kcal menos)»: respaldada. +14 g/día de fibra se asoció a ~10 % menos de ingesta.', 'La menciona el creador original en sus videos.']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '11396693' or lower(doi) = lower('10.1111/j.1753-4887.2001.tb07001.x');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000039', 'Dietary fiber and weight regulation', 'Howarth NC, Saltzman E, Roberts SB', 2001, 'Nutr Rev 59:129-39', '10.1111/j.1753-4887.2001.tb07001.x', '11396693', null, 'opinion_experta', null, 'nutricion', '+14 g/día de fibra se asoció a ~10 % menos de ingesta.', false, array['Regla del creador «La fibra da saciedad (~400 kcal menos)»: respaldada. +14 g/día de fibra se asoció a ~10 % menos de ingesta.', 'La menciona el creador original en sus videos.']::text[], null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '11396693' or lower(doi) = lower('10.1111/j.1753-4887.2001.tb07001.x'));

-- 40. Spencer CN y cols. (2021). Dietary fiber and response to immunotherapy. Science.
update public.research_sources set
  title = 'Dietary fiber and probiotics influence the gut microbiome and melanoma immunotherapy response',
  authors = 'Spencer CN, McQuade JL, Gopalakrishnan V, McCulloch JA, Vetizou M, Cogdill AP y cols.',
  year = 2021,
  journal = 'Science 374:1632-1640',
  doi = '10.1126/science.aaz7015',
  pmid = '34941392',
  url = null,
  source_type = 'estudio_longitudinal',
  evidence_grade = null,
  topic = 'nutricion',
  summary = 'La Base científica AMS la cita entre sus referencias (carbohidratos, fibra y horario de comidas).',
  is_open_access = true,
  key_points = array['La menciona el creador original en sus videos.']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '34941392' or lower(doi) = lower('10.1126/science.aaz7015');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000040', 'Dietary fiber and probiotics influence the gut microbiome and melanoma immunotherapy response', 'Spencer CN, McQuade JL, Gopalakrishnan V, McCulloch JA, Vetizou M, Cogdill AP y cols.', 2021, 'Science 374:1632-1640', '10.1126/science.aaz7015', '34941392', null, 'estudio_longitudinal', null, 'nutricion', 'La Base científica AMS la cita entre sus referencias (carbohidratos, fibra y horario de comidas).', true, array['La menciona el creador original en sus videos.']::text[], null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '34941392' or lower(doi) = lower('10.1126/science.aaz7015'));

-- 41. Hall KD y cols. (2019). Ultra-processed diets cause excess calorie intake. Cell Metab 30:67.
update public.research_sources set
  title = 'Ultra-Processed Diets Cause Excess Calorie Intake and Weight Gain: An Inpatient Randomized Controlled Trial of Ad Libitum Food Intake',
  authors = 'Hall KD, Ayuketah A, Brychta R, Cai H, Cassimatis T, Chen KY y cols.',
  year = 2019,
  journal = 'Cell Metab 30:67-77.e3',
  doi = '10.1016/j.cmet.2019.05.008',
  pmid = '31105044',
  url = null,
  source_type = 'ensayo_controlado',
  evidence_grade = 'B',
  topic = 'nutricion',
  summary = 'En un ensayo del NIH (Hall y cols., 2019), con la dieta ultraprocesada las personas comieron unas 500 kcal más al día y ganaron 0,9 kg en 2 semanas. Con la dieta sin procesar perdieron 0,9 kg. Ambas dietas ofrecían las mismas calorías, azúcar, grasa y fibra. (Nivel B)',
  is_open_access = true,
  key_points = array['Regla del creador «Ultraprocesados y eat real food»: respaldada. Basar la dieta en alimentos poco procesados facilita el déficit.']::text[],
  body = null,
  library_place = '§3 Carbohidratos, grasas, fibra y horario de comidas › Fibra y calidad de los alimentos',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '31105044' or lower(doi) = lower('10.1016/j.cmet.2019.05.008');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000041', 'Ultra-Processed Diets Cause Excess Calorie Intake and Weight Gain: An Inpatient Randomized Controlled Trial of Ad Libitum Food Intake', 'Hall KD, Ayuketah A, Brychta R, Cai H, Cassimatis T, Chen KY y cols.', 2019, 'Cell Metab 30:67-77.e3', '10.1016/j.cmet.2019.05.008', '31105044', null, 'ensayo_controlado', 'B', 'nutricion', 'En un ensayo del NIH (Hall y cols., 2019), con la dieta ultraprocesada las personas comieron unas 500 kcal más al día y ganaron 0,9 kg en 2 semanas. Con la dieta sin procesar perdieron 0,9 kg. Ambas dietas ofrecían las mismas calorías, azúcar, grasa y fibra. (Nivel B)', true, array['Regla del creador «Ultraprocesados y eat real food»: respaldada. Basar la dieta en alimentos poco procesados facilita el déficit.']::text[], null, '§3 Carbohidratos, grasas, fibra y horario de comidas › Fibra y calidad de los alimentos', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '31105044' or lower(doi) = lower('10.1016/j.cmet.2019.05.008'));

-- 42. Liu D y cols. (2022). Calorie restriction with or without time-restricted eating. N Engl J Med 386:1495.
update public.research_sources set
  title = 'Calorie Restriction with or without Time-Restricted Eating in Weight Loss',
  authors = 'Liu D, Huang Y, Huang C, Yang S, Wei X, Zhang P y cols.',
  year = 2022,
  journal = 'N Engl J Med 386:1495-1504',
  doi = '10.1056/NEJMoa2114833',
  pmid = '35443107',
  url = null,
  source_type = 'ensayo_controlado',
  evidence_grade = 'A',
  topic = 'nutricion',
  summary = 'En un ensayo de 12 meses (Liu y cols., NEJM 2022), comer en una ventana de 8 horas más restricción calórica no fue mejor que solo la restricción calórica. No mejoró peso, grasa ni marcadores metabólicos. (Nivel A)',
  is_open_access = false,
  key_points = array['Regla del creador «Entrenar en ayunas destruye el progreso»: se corrige. Comer antes ayuda a rendir en sesiones largas, pero no hay prueba de menos músculo a largo plazo; el ayuno intermitente no es superior ni inferior si se cumple la proteína.']::text[],
  body = null,
  library_place = '§3 Carbohidratos, grasas, fibra y horario de comidas › Horario de comidas y ayuno intermitente',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '35443107' or lower(doi) = lower('10.1056/NEJMoa2114833');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000042', 'Calorie Restriction with or without Time-Restricted Eating in Weight Loss', 'Liu D, Huang Y, Huang C, Yang S, Wei X, Zhang P y cols.', 2022, 'N Engl J Med 386:1495-1504', '10.1056/NEJMoa2114833', '35443107', null, 'ensayo_controlado', 'A', 'nutricion', 'En un ensayo de 12 meses (Liu y cols., NEJM 2022), comer en una ventana de 8 horas más restricción calórica no fue mejor que solo la restricción calórica. No mejoró peso, grasa ni marcadores metabólicos. (Nivel A)', false, array['Regla del creador «Entrenar en ayunas destruye el progreso»: se corrige. Comer antes ayuda a rendir en sesiones largas, pero no hay prueba de menos músculo a largo plazo; el ayuno intermitente no es superior ni inferior si se cumple la proteína.']::text[], null, '§3 Carbohidratos, grasas, fibra y horario de comidas › Horario de comidas y ayuno intermitente', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '35443107' or lower(doi) = lower('10.1056/NEJMoa2114833'));

-- 43. Lin S y cols. (2023). Time-restricted eating without calorie counting. Ann Intern Med 176:885.
update public.research_sources set
  title = 'Time-Restricted Eating Without Calorie Counting for Weight Loss in a Racially Diverse Population : A Randomized Controlled Trial',
  authors = 'Lin S, Cienfuegos S, Ezpeleta M, Gabel K, Pavlou V, Mulas A y cols.',
  year = 2023,
  journal = 'Ann Intern Med 176:885-895',
  doi = '10.7326/M23-0052',
  pmid = '37364268',
  url = null,
  source_type = 'ensayo_controlado',
  evidence_grade = 'B',
  topic = 'nutricion',
  summary = 'Otro ensayo de 12 meses (Lin y cols., 2023) mostró lo mismo: la ventana de 8 horas funciona mejor que no hacer nada, pero no mejor que reducir calorías. (Nivel B)',
  is_open_access = true,
  key_points = null,
  body = null,
  library_place = '§3 Carbohidratos, grasas, fibra y horario de comidas › Horario de comidas y ayuno intermitente',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '37364268' or lower(doi) = lower('10.7326/M23-0052');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000043', 'Time-Restricted Eating Without Calorie Counting for Weight Loss in a Racially Diverse Population : A Randomized Controlled Trial', 'Lin S, Cienfuegos S, Ezpeleta M, Gabel K, Pavlou V, Mulas A y cols.', 2023, 'Ann Intern Med 176:885-895', '10.7326/M23-0052', '37364268', null, 'ensayo_controlado', 'B', 'nutricion', 'Otro ensayo de 12 meses (Lin y cols., 2023) mostró lo mismo: la ventana de 8 horas funciona mejor que no hacer nada, pero no mejor que reducir calorías. (Nivel B)', true, null, null, '§3 Carbohidratos, grasas, fibra y horario de comidas › Horario de comidas y ayuno intermitente', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '37364268' or lower(doi) = lower('10.7326/M23-0052'));

-- 44. King A y cols. (2022). Carbohydrate before and during resistance exercise. Sports Med.
update public.research_sources set
  title = 'The Ergogenic Effects of Acute Carbohydrate Feeding on Resistance Exercise Performance: A Systematic Review and Meta-analysis',
  authors = 'King A, Helms E, Zinn C, Jukic I',
  year = 2022,
  journal = 'Sports Med 52:2691-2712',
  doi = '10.1007/s40279-022-01716-w',
  pmid = '35809162',
  url = null,
  source_type = 'metaanalisis',
  evidence_grade = null,
  topic = 'nutricion',
  summary = 'Con calorías y proteína iguales, bajo en carbos y bajo en grasa pierden lo mismo; keto puede restar algo de masa magra (en parte agua). Carbos altos ayudan a rendir en sesiones largas.',
  is_open_access = true,
  key_points = array['Regla del creador «Carbohidratos altos todos los días; nada de low carb»: con matiz. Con calorías y proteína iguales, bajo en carbos y bajo en grasa pierden lo mismo; keto puede restar algo de masa magra (en parte agua). Carbos altos ayudan a rendir en sesiones largas.', 'Regla del creador «Entrenar en ayunas destruye el progreso»: se corrige. Comer antes ayuda a rendir en sesiones largas, pero no hay prueba de menos músculo a largo plazo; el ayuno intermitente no es superior ni inferior si se cumple la proteína.', 'La menciona el creador original en sus videos.']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '35809162' or lower(doi) = lower('10.1007/s40279-022-01716-w');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000044', 'The Ergogenic Effects of Acute Carbohydrate Feeding on Resistance Exercise Performance: A Systematic Review and Meta-analysis', 'King A, Helms E, Zinn C, Jukic I', 2022, 'Sports Med 52:2691-2712', '10.1007/s40279-022-01716-w', '35809162', null, 'metaanalisis', null, 'nutricion', 'Con calorías y proteína iguales, bajo en carbos y bajo en grasa pierden lo mismo; keto puede restar algo de masa magra (en parte agua). Carbos altos ayudan a rendir en sesiones largas.', true, array['Regla del creador «Carbohidratos altos todos los días; nada de low carb»: con matiz. Con calorías y proteína iguales, bajo en carbos y bajo en grasa pierden lo mismo; keto puede restar algo de masa magra (en parte agua). Carbos altos ayudan a rendir en sesiones largas.', 'Regla del creador «Entrenar en ayunas destruye el progreso»: se corrige. Comer antes ayuda a rendir en sesiones largas, pero no hay prueba de menos músculo a largo plazo; el ayuno intermitente no es superior ni inferior si se cumple la proteína.', 'La menciona el creador original en sus videos.']::text[], null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '35809162' or lower(doi) = lower('10.1007/s40279-022-01716-w'));

-- 45. Dai Z y cols. (2024). Time-restricted eating plus exercise. Adv Nutr.
update public.research_sources set
  title = 'The Effect of Time-Restricted Eating Combined with Exercise on Body Composition and Metabolic Health: A Systematic Review and Meta-Analysis',
  authors = 'Dai Z, Wan K, Miyashita M, Ho RS, Zheng C, Poon ET y cols.',
  year = 2024,
  journal = 'Adv Nutr 15:100262',
  doi = '10.1016/j.advnut.2024.100262',
  pmid = '38897385',
  url = null,
  source_type = 'metaanalisis',
  evidence_grade = null,
  topic = 'nutricion',
  summary = 'Comer antes ayuda a rendir en sesiones largas, pero no hay prueba de menos músculo a largo plazo; el ayuno intermitente no es superior ni inferior si se cumple la proteína.',
  is_open_access = true,
  key_points = array['Regla del creador «Entrenar en ayunas destruye el progreso»: se corrige. Comer antes ayuda a rendir en sesiones largas, pero no hay prueba de menos músculo a largo plazo; el ayuno intermitente no es superior ni inferior si se cumple la proteína.', 'La menciona el creador original en sus videos.']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '38897385' or lower(doi) = lower('10.1016/j.advnut.2024.100262');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000045', 'The Effect of Time-Restricted Eating Combined with Exercise on Body Composition and Metabolic Health: A Systematic Review and Meta-Analysis', 'Dai Z, Wan K, Miyashita M, Ho RS, Zheng C, Poon ET y cols.', 2024, 'Adv Nutr 15:100262', '10.1016/j.advnut.2024.100262', '38897385', null, 'metaanalisis', null, 'nutricion', 'Comer antes ayuda a rendir en sesiones largas, pero no hay prueba de menos músculo a largo plazo; el ayuno intermitente no es superior ni inferior si se cumple la proteína.', true, array['Regla del creador «Entrenar en ayunas destruye el progreso»: se corrige. Comer antes ayuda a rendir en sesiones largas, pero no hay prueba de menos músculo a largo plazo; el ayuno intermitente no es superior ni inferior si se cumple la proteína.', 'La menciona el creador original en sus videos.']::text[], null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '38897385' or lower(doi) = lower('10.1016/j.advnut.2024.100262'));

-- 46. de Ataide e Silva T y cols. (2013). Carbohydrate mouth rinse and performance. Nutrients.
update public.research_sources set
  title = 'Can carbohydrate mouth rinse improve performance during exercise? A systematic review',
  authors = 'de Ataide e Silva T, Di Cavalcanti Alves de Souza ME, de Amorim JF, Stathis CG, Leandro CG, Lima-Silva AE',
  year = 2013,
  journal = 'Nutrients 6:1-10',
  doi = '10.3390/nu6010001',
  pmid = '24451304',
  url = null,
  source_type = 'revision_sistematica',
  evidence_grade = null,
  topic = 'nutricion',
  summary = 'La Base científica AMS la cita entre sus referencias (carbohidratos, fibra y horario de comidas).',
  is_open_access = true,
  key_points = array['La menciona el creador original en sus videos.']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '24451304' or lower(doi) = lower('10.3390/nu6010001');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000046', 'Can carbohydrate mouth rinse improve performance during exercise? A systematic review', 'de Ataide e Silva T, Di Cavalcanti Alves de Souza ME, de Amorim JF, Stathis CG, Leandro CG, Lima-Silva AE', 2013, 'Nutrients 6:1-10', '10.3390/nu6010001', '24451304', null, 'revision_sistematica', null, 'nutricion', 'La Base científica AMS la cita entre sus referencias (carbohidratos, fibra y horario de comidas).', true, array['La menciona el creador original en sus videos.']::text[], null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '24451304' or lower(doi) = lower('10.3390/nu6010001'));

-- 47. Fernández-Elías VE y cols. (2015). Glycogen and water storage. Eur J Appl Physiol.
update public.research_sources set
  title = 'Relationship between muscle water and glycogen recovery after prolonged exercise in the heat in humans',
  authors = 'Fernández-Elías VE, Ortega JF, Nelson RK, Mora-Rodriguez R',
  year = 2015,
  journal = 'Eur J Appl Physiol 115:1919-26',
  doi = '10.1007/s00421-015-3175-z',
  pmid = '25911631',
  url = null,
  source_type = 'ensayo_controlado',
  evidence_grade = null,
  topic = 'nutricion',
  summary = 'Explica subidas de peso al aumentar carbos.',
  is_open_access = false,
  key_points = array['Regla del creador «Cada g de carbohidrato guarda 3–4 g de agua»: respaldada. Explica subidas de peso al aumentar carbos.']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '25911631' or lower(doi) = lower('10.1007/s00421-015-3175-z');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000047', 'Relationship between muscle water and glycogen recovery after prolonged exercise in the heat in humans', 'Fernández-Elías VE, Ortega JF, Nelson RK, Mora-Rodriguez R', 2015, 'Eur J Appl Physiol 115:1919-26', '10.1007/s00421-015-3175-z', '25911631', null, 'ensayo_controlado', null, 'nutricion', 'Explica subidas de peso al aumentar carbos.', false, array['Regla del creador «Cada g de carbohidrato guarda 3–4 g de agua»: respaldada. Explica subidas de peso al aumentar carbos.']::text[], null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '25911631' or lower(doi) = lower('10.1007/s00421-015-3175-z'));

-- 48. Pelland JC y cols. (2026). The resistance training dose-response: weekly volume and frequency. Sports Med (pre
update public.research_sources set
  title = 'The Resistance Training Dose Response: Meta-Regressions Exploring the Effects of Weekly Volume and Frequency on Muscle Hypertrophy and Strength Gains',
  authors = 'Pelland JC, Remmert JF, Robinson ZP, Hinson SR, Zourdos MC',
  year = 2026,
  journal = 'Sports Med 56:481-505',
  doi = '10.1007/s40279-025-02344-w',
  pmid = '41343037',
  url = null,
  source_type = 'metaanalisis',
  evidence_grade = 'A',
  topic = 'entrenamiento',
  summary = 'La metarregresión más completa (Pelland y cols., Sports Medicine 2026; 35 estudios, 220 efectos) mostró que más series semanales dan más crecimiento, pero cada serie extra aporta menos. (Nivel A)',
  is_open_access = false,
  key_points = array['Regla del creador «Volumen: importa la sesión, el semanal no significa nada»: se corrige. El volumen semanal sí importa: más series dan más crecimiento con rendimientos decrecientes. Por sesión rinde hasta ~6–11 series por músculo.', 'Regla del creador «Máximo ~10 series por músculo a la semana; ~2 series por ejercicio»: se corrige. ~10 series es el punto de partida (ACSM 2026), no el techo; usar 10–20 según respuesta y recuperación.', 'Regla del creador «1 serie 3 veces > 8 series en una sesión»: con matiz. Con el mismo volumen semanal la frecuencia cambia poco; repartir sirve para que cada serie sea de calidad.']::text[],
  body = '§4 Hipertrofia (ganar músculo) › Frecuencia
Con el mismo volumen semanal, la frecuencia apenas cambia la hipertrofia. Su utilidad es repartir el volumen para que cada sesión sea de calidad (Pelland y cols., 2026). (Nivel B)

§5 Fuerza, progresión, descargas y sobreentrenamiento › Fuerza máxima
La fuerza tiene rendimientos decrecientes muy rápidos con el volumen: pocas series directas por sesión dan casi todo el beneficio (Pelland y cols., 2026; Remmert y cols., 2025). (Nivel A)',
  library_place = '§4 Hipertrofia (ganar músculo) › Volumen',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '41343037' or lower(doi) = lower('10.1007/s40279-025-02344-w');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000048', 'The Resistance Training Dose Response: Meta-Regressions Exploring the Effects of Weekly Volume and Frequency on Muscle Hypertrophy and Strength Gains', 'Pelland JC, Remmert JF, Robinson ZP, Hinson SR, Zourdos MC', 2026, 'Sports Med 56:481-505', '10.1007/s40279-025-02344-w', '41343037', null, 'metaanalisis', 'A', 'entrenamiento', 'La metarregresión más completa (Pelland y cols., Sports Medicine 2026; 35 estudios, 220 efectos) mostró que más series semanales dan más crecimiento, pero cada serie extra aporta menos. (Nivel A)', false, array['Regla del creador «Volumen: importa la sesión, el semanal no significa nada»: se corrige. El volumen semanal sí importa: más series dan más crecimiento con rendimientos decrecientes. Por sesión rinde hasta ~6–11 series por músculo.', 'Regla del creador «Máximo ~10 series por músculo a la semana; ~2 series por ejercicio»: se corrige. ~10 series es el punto de partida (ACSM 2026), no el techo; usar 10–20 según respuesta y recuperación.', 'Regla del creador «1 serie 3 veces > 8 series en una sesión»: con matiz. Con el mismo volumen semanal la frecuencia cambia poco; repartir sirve para que cada serie sea de calidad.']::text[], '§4 Hipertrofia (ganar músculo) › Frecuencia
Con el mismo volumen semanal, la frecuencia apenas cambia la hipertrofia. Su utilidad es repartir el volumen para que cada sesión sea de calidad (Pelland y cols., 2026). (Nivel B)

§5 Fuerza, progresión, descargas y sobreentrenamiento › Fuerza máxima
La fuerza tiene rendimientos decrecientes muy rápidos con el volumen: pocas series directas por sesión dan casi todo el beneficio (Pelland y cols., 2026; Remmert y cols., 2025). (Nivel A)', '§4 Hipertrofia (ganar músculo) › Volumen', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '41343037' or lower(doi) = lower('10.1007/s40279-025-02344-w'));

-- 49. Remmert JF y cols. (2025). Per-session volume and hypertrophy/strength. SportRxiv.
update public.research_sources set
  title = 'Is There Too Much of a Good Thing?',
  authors = 'Remmert J, Pelland J, Robinson Z, Hinson S, Zourdos M',
  year = 2025,
  journal = null,
  doi = '10.51224/srxiv.537',
  pmid = null,
  url = null,
  source_type = 'metaanalisis',
  evidence_grade = 'A',
  topic = 'entrenamiento',
  summary = 'Por sesión, la hipertrofia sigue mejorando hasta unas 11 series "fraccionadas" por músculo, con rendimientos decrecientes. Para fuerza, los rendimientos caen ya después de unas 2 series directas (Remmert y cols., 2025). (Nivel B)',
  is_open_access = false,
  key_points = array['Regla del creador «Volumen: importa la sesión, el semanal no significa nada»: se corrige. El volumen semanal sí importa: más series dan más crecimiento con rendimientos decrecientes. Por sesión rinde hasta ~6–11 series por músculo.']::text[],
  body = '§5 Fuerza, progresión, descargas y sobreentrenamiento › Fuerza máxima
La fuerza tiene rendimientos decrecientes muy rápidos con el volumen: pocas series directas por sesión dan casi todo el beneficio (Pelland y cols., 2026; Remmert y cols., 2025). (Nivel A)',
  library_place = '§4 Hipertrofia (ganar músculo) › Volumen',
  in_library = true,
  verified_at = '2026-12-06'
where lower(doi) = lower('10.51224/srxiv.537');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000049', 'Is There Too Much of a Good Thing?', 'Remmert J, Pelland J, Robinson Z, Hinson S, Zourdos M', 2025, null, '10.51224/srxiv.537', null, null, 'metaanalisis', 'A', 'entrenamiento', 'Por sesión, la hipertrofia sigue mejorando hasta unas 11 series "fraccionadas" por músculo, con rendimientos decrecientes. Para fuerza, los rendimientos caen ya después de unas 2 series directas (Remmert y cols., 2025). (Nivel B)', false, array['Regla del creador «Volumen: importa la sesión, el semanal no significa nada»: se corrige. El volumen semanal sí importa: más series dan más crecimiento con rendimientos decrecientes. Por sesión rinde hasta ~6–11 series por músculo.']::text[], '§5 Fuerza, progresión, descargas y sobreentrenamiento › Fuerza máxima
La fuerza tiene rendimientos decrecientes muy rápidos con el volumen: pocas series directas por sesión dan casi todo el beneficio (Pelland y cols., 2026; Remmert y cols., 2025). (Nivel A)', '§4 Hipertrofia (ganar músculo) › Volumen', true, '2026-12-06'
where not exists (select 1 from public.research_sources where lower(doi) = lower('10.51224/srxiv.537'));

-- 50. Robinson ZP y cols. (2024). Proximity to failure, strength and hypertrophy: meta-regressions. Sports Med.
update public.research_sources set
  title = 'Exploring the Dose-Response Relationship Between Estimated Resistance Training Proximity to Failure, Strength Gain, and Muscle Hypertrophy: A Series of Meta-Regressions',
  authors = 'Robinson ZP, Pelland JC, Remmert JF, Refalo MC, Jukic I, Steele J y cols.',
  year = 2024,
  journal = 'Sports Med 54:2209-2231',
  doi = '10.1007/s40279-024-02069-2',
  pmid = '38970765',
  url = null,
  source_type = 'metaanalisis',
  evidence_grade = 'A',
  topic = 'entrenamiento',
  summary = 'Una serie de metarregresiones (Robinson y cols., Sports Medicine 2024; 55 estudios) encontró que acercarse al fallo sí mejora la hipertrofia, pero no cambia mucho la fuerza. (Nivel A)',
  is_open_access = false,
  key_points = array['Regla del creador «Entrenar cerca del fallo; la intensidad es el pilar n.º 1»: respaldada. 0–2 RIR en hipertrofia; el fallo total es opcional y da más fatiga.', 'Regla del creador «Solo las ~5 últimas repeticiones son efectivas»: sin evidencia. Modelo teórico; la evidencia apoya acercarse al fallo, no contar "reps efectivas".']::text[],
  body = '§5 Fuerza, progresión, descargas y sobreentrenamiento › Fuerza máxima
Llegar cerca del fallo casi no cambia la ganancia de fuerza (Robinson y cols., 2024).',
  library_place = '§4 Hipertrofia (ganar músculo) › Cercanía al fallo',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '38970765' or lower(doi) = lower('10.1007/s40279-024-02069-2');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000050', 'Exploring the Dose-Response Relationship Between Estimated Resistance Training Proximity to Failure, Strength Gain, and Muscle Hypertrophy: A Series of Meta-Regressions', 'Robinson ZP, Pelland JC, Remmert JF, Refalo MC, Jukic I, Steele J y cols.', 2024, 'Sports Med 54:2209-2231', '10.1007/s40279-024-02069-2', '38970765', null, 'metaanalisis', 'A', 'entrenamiento', 'Una serie de metarregresiones (Robinson y cols., Sports Medicine 2024; 55 estudios) encontró que acercarse al fallo sí mejora la hipertrofia, pero no cambia mucho la fuerza. (Nivel A)', false, array['Regla del creador «Entrenar cerca del fallo; la intensidad es el pilar n.º 1»: respaldada. 0–2 RIR en hipertrofia; el fallo total es opcional y da más fatiga.', 'Regla del creador «Solo las ~5 últimas repeticiones son efectivas»: sin evidencia. Modelo teórico; la evidencia apoya acercarse al fallo, no contar "reps efectivas".']::text[], '§5 Fuerza, progresión, descargas y sobreentrenamiento › Fuerza máxima
Llegar cerca del fallo casi no cambia la ganancia de fuerza (Robinson y cols., 2024).', '§4 Hipertrofia (ganar músculo) › Cercanía al fallo', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '38970765' or lower(doi) = lower('10.1007/s40279-024-02069-2'));

-- 51. Refalo MC y cols. (2023). Proximity-to-failure and hypertrophy: meta-analysis. Sports Med 53:649.
update public.research_sources set
  title = 'Influence of Resistance Training Proximity-to-Failure on Skeletal Muscle Hypertrophy: A Systematic Review with Meta-analysis',
  authors = 'Refalo MC, Helms ER, Trexler ET, Hamilton DL, Fyfe JJ',
  year = 2023,
  journal = 'Sports Med 53:649-665',
  doi = '10.1007/s40279-022-01784-y',
  pmid = '36334240',
  url = null,
  source_type = 'metaanalisis',
  evidence_grade = 'A',
  topic = 'entrenamiento',
  summary = 'Llegar al fallo total solo da una ventaja trivial frente a quedarse cerca (Refalo y cols., 2023). En entrenados, ir al fallo o dejar 1–2 repeticiones en reserva dio la misma hipertrofia en 8 semanas (Refalo y cols., 2024), y el fallo genera más fatiga. (Nivel A)',
  is_open_access = true,
  key_points = array['Regla del creador «Entrenar cerca del fallo; la intensidad es el pilar n.º 1»: respaldada. 0–2 RIR en hipertrofia; el fallo total es opcional y da más fatiga.']::text[],
  body = null,
  library_place = '§4 Hipertrofia (ganar músculo) › Cercanía al fallo',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '36334240' or lower(doi) = lower('10.1007/s40279-022-01784-y');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000051', 'Influence of Resistance Training Proximity-to-Failure on Skeletal Muscle Hypertrophy: A Systematic Review with Meta-analysis', 'Refalo MC, Helms ER, Trexler ET, Hamilton DL, Fyfe JJ', 2023, 'Sports Med 53:649-665', '10.1007/s40279-022-01784-y', '36334240', null, 'metaanalisis', 'A', 'entrenamiento', 'Llegar al fallo total solo da una ventaja trivial frente a quedarse cerca (Refalo y cols., 2023). En entrenados, ir al fallo o dejar 1–2 repeticiones en reserva dio la misma hipertrofia en 8 semanas (Refalo y cols., 2024), y el fallo genera más fatiga. (Nivel A)', true, array['Regla del creador «Entrenar cerca del fallo; la intensidad es el pilar n.º 1»: respaldada. 0–2 RIR en hipertrofia; el fallo total es opcional y da más fatiga.']::text[], null, '§4 Hipertrofia (ganar músculo) › Cercanía al fallo', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '36334240' or lower(doi) = lower('10.1007/s40279-022-01784-y'));

-- 52. Refalo MC y cols. (2024). Training to failure vs repetitions-in-reserve in trained individuals. J Sports Sci 4
update public.research_sources set
  title = 'Similar muscle hypertrophy following eight weeks of resistance training to momentary muscular failure or with repetitions-in-reserve in resistance-trained individuals',
  authors = 'Refalo MC, Helms ER, Robinson ZP, Hamilton DL, Fyfe JJ',
  year = 2024,
  journal = 'J Sports Sci 42:85-101',
  doi = '10.1080/02640414.2024.2321021',
  pmid = '38393985',
  url = null,
  source_type = 'ensayo_controlado',
  evidence_grade = null,
  topic = 'entrenamiento',
  summary = '0–2 RIR en hipertrofia; el fallo total es opcional y da más fatiga.',
  is_open_access = false,
  key_points = array['Regla del creador «Entrenar cerca del fallo; la intensidad es el pilar n.º 1»: respaldada. 0–2 RIR en hipertrofia; el fallo total es opcional y da más fatiga.']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '38393985' or lower(doi) = lower('10.1080/02640414.2024.2321021');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000052', 'Similar muscle hypertrophy following eight weeks of resistance training to momentary muscular failure or with repetitions-in-reserve in resistance-trained individuals', 'Refalo MC, Helms ER, Robinson ZP, Hamilton DL, Fyfe JJ', 2024, 'J Sports Sci 42:85-101', '10.1080/02640414.2024.2321021', '38393985', null, 'ensayo_controlado', null, 'entrenamiento', '0–2 RIR en hipertrofia; el fallo total es opcional y da más fatiga.', false, array['Regla del creador «Entrenar cerca del fallo; la intensidad es el pilar n.º 1»: respaldada. 0–2 RIR en hipertrofia; el fallo total es opcional y da más fatiga.']::text[], null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '38393985' or lower(doi) = lower('10.1080/02640414.2024.2321021'));

-- 53. Schoenfeld BJ y cols. (2017). Low- vs high-load training: meta-analysis. J Strength Cond Res 31:3508.
update public.research_sources set
  title = 'Strength and Hypertrophy Adaptations Between Low- vs. High-Load Resistance Training: A Systematic Review and Meta-analysis',
  authors = 'Schoenfeld BJ, Grgic J, Ogborn D, Krieger JW',
  year = 2017,
  journal = 'J Strength Cond Res 31:3508-3523',
  doi = '10.1519/JSC.0000000000002200',
  pmid = '28834797',
  url = null,
  source_type = 'metaanalisis',
  evidence_grade = 'A',
  topic = 'entrenamiento',
  summary = 'Con cargas bajas (≤60 % de 1RM) y altas (>60 %) se gana el mismo músculo si las series llegan cerca del fallo. La fuerza máxima mejora más con cargas altas (Schoenfeld y cols., 2017; López y cols., 2021). (Nivel A)',
  is_open_access = false,
  key_points = array['Regla del creador «Rango 6–10 reps; nunca >12 en brazos»: con matiz. Funciona, pero 5–30 reps dan el mismo músculo cerca del fallo; las cargas altas son mejores para la fuerza máxima.']::text[],
  body = '§5 Fuerza, progresión, descargas y sobreentrenamiento › Fuerza máxima
La fuerza máxima (1RM) mejora más con cargas altas, por encima de ~60–80 % de 1RM, que con cargas bajas (Schoenfeld y cols., 2017; López y cols., 2021). (Nivel A)',
  library_place = '§4 Hipertrofia (ganar músculo) › Carga y rango de repeticiones',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '28834797' or lower(doi) = lower('10.1519/JSC.0000000000002200');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000053', 'Strength and Hypertrophy Adaptations Between Low- vs. High-Load Resistance Training: A Systematic Review and Meta-analysis', 'Schoenfeld BJ, Grgic J, Ogborn D, Krieger JW', 2017, 'J Strength Cond Res 31:3508-3523', '10.1519/JSC.0000000000002200', '28834797', null, 'metaanalisis', 'A', 'entrenamiento', 'Con cargas bajas (≤60 % de 1RM) y altas (>60 %) se gana el mismo músculo si las series llegan cerca del fallo. La fuerza máxima mejora más con cargas altas (Schoenfeld y cols., 2017; López y cols., 2021). (Nivel A)', false, array['Regla del creador «Rango 6–10 reps; nunca >12 en brazos»: con matiz. Funciona, pero 5–30 reps dan el mismo músculo cerca del fallo; las cargas altas son mejores para la fuerza máxima.']::text[], '§5 Fuerza, progresión, descargas y sobreentrenamiento › Fuerza máxima
La fuerza máxima (1RM) mejora más con cargas altas, por encima de ~60–80 % de 1RM, que con cargas bajas (Schoenfeld y cols., 2017; López y cols., 2021). (Nivel A)', '§4 Hipertrofia (ganar músculo) › Carga y rango de repeticiones', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '28834797' or lower(doi) = lower('10.1519/JSC.0000000000002200'));

-- 54. Lopez P y cols. (2021). Resistance training load effects: network meta-analysis. Med Sci Sports Exerc 53:1206.
update public.research_sources set
  title = 'Resistance Training Load Effects on Muscle Hypertrophy and Strength Gain: Systematic Review and Network Meta-analysis',
  authors = 'Lopez P, Radaelli R, Taaffe DR, Newton RU, Galvão DA, Trajano GS y cols.',
  year = 2021,
  journal = 'Med Sci Sports Exerc 53:1206-1216',
  doi = '10.1249/MSS.0000000000002585',
  pmid = '33433148',
  url = null,
  source_type = 'metaanalisis',
  evidence_grade = 'A',
  topic = 'entrenamiento',
  summary = 'Con cargas bajas (≤60 % de 1RM) y altas (>60 %) se gana el mismo músculo si las series llegan cerca del fallo. La fuerza máxima mejora más con cargas altas (Schoenfeld y cols., 2017; López y cols., 2021). (Nivel A)',
  is_open_access = true,
  key_points = array['Regla del creador «Rango 6–10 reps; nunca >12 en brazos»: con matiz. Funciona, pero 5–30 reps dan el mismo músculo cerca del fallo; las cargas altas son mejores para la fuerza máxima.']::text[],
  body = '§5 Fuerza, progresión, descargas y sobreentrenamiento › Fuerza máxima
La fuerza máxima (1RM) mejora más con cargas altas, por encima de ~60–80 % de 1RM, que con cargas bajas (Schoenfeld y cols., 2017; López y cols., 2021). (Nivel A)',
  library_place = '§4 Hipertrofia (ganar músculo) › Carga y rango de repeticiones',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '33433148' or lower(doi) = lower('10.1249/MSS.0000000000002585');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000054', 'Resistance Training Load Effects on Muscle Hypertrophy and Strength Gain: Systematic Review and Network Meta-analysis', 'Lopez P, Radaelli R, Taaffe DR, Newton RU, Galvão DA, Trajano GS y cols.', 2021, 'Med Sci Sports Exerc 53:1206-1216', '10.1249/MSS.0000000000002585', '33433148', null, 'metaanalisis', 'A', 'entrenamiento', 'Con cargas bajas (≤60 % de 1RM) y altas (>60 %) se gana el mismo músculo si las series llegan cerca del fallo. La fuerza máxima mejora más con cargas altas (Schoenfeld y cols., 2017; López y cols., 2021). (Nivel A)', true, array['Regla del creador «Rango 6–10 reps; nunca >12 en brazos»: con matiz. Funciona, pero 5–30 reps dan el mismo músculo cerca del fallo; las cargas altas son mejores para la fuerza máxima.']::text[], '§5 Fuerza, progresión, descargas y sobreentrenamiento › Fuerza máxima
La fuerza máxima (1RM) mejora más con cargas altas, por encima de ~60–80 % de 1RM, que con cargas bajas (Schoenfeld y cols., 2017; López y cols., 2021). (Nivel A)', '§4 Hipertrofia (ganar músculo) › Carga y rango de repeticiones', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '33433148' or lower(doi) = lower('10.1249/MSS.0000000000002585'));

-- 55. Schoenfeld BJ y cols. (2017). Weekly volume and hypertrophy. J Sports Sci.
update public.research_sources set
  title = 'Dose-response relationship between weekly resistance training volume and increases in muscle mass: A systematic review and meta-analysis',
  authors = 'Schoenfeld BJ, Ogborn D, Krieger JW',
  year = 2017,
  journal = 'J Sports Sci 35:1073-1082',
  doi = '10.1080/02640414.2016.1210197',
  pmid = '27433992',
  url = null,
  source_type = 'metaanalisis',
  evidence_grade = null,
  topic = 'entrenamiento',
  summary = 'El volumen semanal sí importa: más series dan más crecimiento con rendimientos decrecientes. Por sesión rinde hasta ~6–11 series por músculo.',
  is_open_access = false,
  key_points = array['Regla del creador «Volumen: importa la sesión, el semanal no significa nada»: se corrige. El volumen semanal sí importa: más series dan más crecimiento con rendimientos decrecientes. Por sesión rinde hasta ~6–11 series por músculo.']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '27433992' or lower(doi) = lower('10.1080/02640414.2016.1210197');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000055', 'Dose-response relationship between weekly resistance training volume and increases in muscle mass: A systematic review and meta-analysis', 'Schoenfeld BJ, Ogborn D, Krieger JW', 2017, 'J Sports Sci 35:1073-1082', '10.1080/02640414.2016.1210197', '27433992', null, 'metaanalisis', null, 'entrenamiento', 'El volumen semanal sí importa: más series dan más crecimiento con rendimientos decrecientes. Por sesión rinde hasta ~6–11 series por músculo.', false, array['Regla del creador «Volumen: importa la sesión, el semanal no significa nada»: se corrige. El volumen semanal sí importa: más series dan más crecimiento con rendimientos decrecientes. Por sesión rinde hasta ~6–11 series por músculo.']::text[], null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '27433992' or lower(doi) = lower('10.1080/02640414.2016.1210197'));

-- 56. Schoenfeld BJ y cols. (2016). Training frequency and hypertrophy. Sports Med.
update public.research_sources set
  title = 'Effects of Resistance Training Frequency on Measures of Muscle Hypertrophy: A Systematic Review and Meta-Analysis',
  authors = 'Schoenfeld BJ, Ogborn D, Krieger JW',
  year = 2016,
  journal = 'Sports Med 46:1689-1697',
  doi = '10.1007/s40279-016-0543-8',
  pmid = '27102172',
  url = null,
  source_type = 'metaanalisis',
  evidence_grade = null,
  topic = 'entrenamiento',
  summary = 'Con el mismo volumen semanal la frecuencia cambia poco; repartir sirve para que cada serie sea de calidad.',
  is_open_access = false,
  key_points = array['Regla del creador «1 serie 3 veces > 8 series en una sesión»: con matiz. Con el mismo volumen semanal la frecuencia cambia poco; repartir sirve para que cada serie sea de calidad.']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '27102172' or lower(doi) = lower('10.1007/s40279-016-0543-8');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000056', 'Effects of Resistance Training Frequency on Measures of Muscle Hypertrophy: A Systematic Review and Meta-Analysis', 'Schoenfeld BJ, Ogborn D, Krieger JW', 2016, 'Sports Med 46:1689-1697', '10.1007/s40279-016-0543-8', '27102172', null, 'metaanalisis', null, 'entrenamiento', 'Con el mismo volumen semanal la frecuencia cambia poco; repartir sirve para que cada serie sea de calidad.', false, array['Regla del creador «1 serie 3 veces > 8 series en una sesión»: con matiz. Con el mismo volumen semanal la frecuencia cambia poco; repartir sirve para que cada serie sea de calidad.']::text[], null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '27102172' or lower(doi) = lower('10.1007/s40279-016-0543-8'));

-- 57. Schoenfeld BJ y cols. (2016). Rest interval 1 vs 3 minutes. J Strength Cond Res.
update public.research_sources set
  title = 'Longer Interset Rest Periods Enhance Muscle Strength and Hypertrophy in Resistance-Trained Men',
  authors = 'Schoenfeld BJ, Pope ZK, Benik FM, Hester GM, Sellers J, Nooner JL y cols.',
  year = 2016,
  journal = 'J Strength Cond Res 30:1805-12',
  doi = '10.1519/JSC.0000000000001272',
  pmid = '26605807',
  url = null,
  source_type = 'ensayo_controlado',
  evidence_grade = null,
  topic = 'entrenamiento',
  summary = 'Más de 60 s; 2–3 min en compuestos. 3 min superó a 1 min en entrenados.',
  is_open_access = false,
  key_points = array['Regla del creador «Descanso 3–5 min en compuestos; 40 s es perjudicial»: respaldada. Más de 60 s; 2–3 min en compuestos. 3 min superó a 1 min en entrenados.']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '26605807' or lower(doi) = lower('10.1519/JSC.0000000000001272');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000057', 'Longer Interset Rest Periods Enhance Muscle Strength and Hypertrophy in Resistance-Trained Men', 'Schoenfeld BJ, Pope ZK, Benik FM, Hester GM, Sellers J, Nooner JL y cols.', 2016, 'J Strength Cond Res 30:1805-12', '10.1519/JSC.0000000000001272', '26605807', null, 'ensayo_controlado', null, 'entrenamiento', 'Más de 60 s; 2–3 min en compuestos. 3 min superó a 1 min en entrenados.', false, array['Regla del creador «Descanso 3–5 min en compuestos; 40 s es perjudicial»: respaldada. Más de 60 s; 2–3 min en compuestos. 3 min superó a 1 min en entrenados.']::text[], null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '26605807' or lower(doi) = lower('10.1519/JSC.0000000000001272'));

-- 58. Singer A y cols. (2024). Inter-set rest interval and hypertrophy: Bayesian meta-analysis. Front Sports Act Liv
update public.research_sources set
  title = 'Give it a rest: a systematic review with Bayesian meta-analysis on the effect of inter-set rest interval duration on muscle hypertrophy',
  authors = 'Singer A, Wolf M, Generoso L, Arias E, Delcastillo K, Echevarria E y cols.',
  year = 2024,
  journal = 'Front Sports Act Living 6:1429789',
  doi = '10.3389/fspor.2024.1429789',
  pmid = '39205815',
  url = null,
  source_type = 'metaanalisis',
  evidence_grade = 'B',
  topic = 'entrenamiento',
  summary = 'Un metaanálisis bayesiano (Singer y cols., 2024) sugiere un beneficio pequeño con descansos de más de 60 segundos. Probablemente porque se mantiene el peso y las repeticiones en la siguiente serie. (Nivel B)',
  is_open_access = true,
  key_points = array['Regla del creador «Descanso 3–5 min en compuestos; 40 s es perjudicial»: respaldada. Más de 60 s; 2–3 min en compuestos. 3 min superó a 1 min en entrenados.']::text[],
  body = null,
  library_place = '§4 Hipertrofia (ganar músculo) › Descanso entre series',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '39205815' or lower(doi) = lower('10.3389/fspor.2024.1429789');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000058', 'Give it a rest: a systematic review with Bayesian meta-analysis on the effect of inter-set rest interval duration on muscle hypertrophy', 'Singer A, Wolf M, Generoso L, Arias E, Delcastillo K, Echevarria E y cols.', 2024, 'Front Sports Act Living 6:1429789', '10.3389/fspor.2024.1429789', '39205815', null, 'metaanalisis', 'B', 'entrenamiento', 'Un metaanálisis bayesiano (Singer y cols., 2024) sugiere un beneficio pequeño con descansos de más de 60 segundos. Probablemente porque se mantiene el peso y las repeticiones en la siguiente serie. (Nivel B)', true, array['Regla del creador «Descanso 3–5 min en compuestos; 40 s es perjudicial»: respaldada. Más de 60 s; 2–3 min en compuestos. 3 min superó a 1 min en entrenados.']::text[], null, '§4 Hipertrofia (ganar músculo) › Descanso entre series', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '39205815' or lower(doi) = lower('10.3389/fspor.2024.1429789'));

-- 59. Wolf M y cols. (2023). Partial vs full range of motion: meta-analysis. Int J Strength Cond.
update public.research_sources set
  title = 'Partial Vs Full Range of Motion Resistance Training: A Systematic Review and Meta-Analysis',
  authors = 'Wolf M, Androulakis-Korakakis P, Fisher J, Schoenfeld B, Steele J',
  year = 2023,
  journal = 'Int''l Journal of Strength &amp; Conditioning 3',
  doi = '10.47206/ijsc.v3i1.182',
  pmid = null,
  url = null,
  source_type = 'metaanalisis',
  evidence_grade = 'B',
  topic = 'entrenamiento',
  summary = 'El rango completo supera al parcial en general (Wolf y cols., 2023). Entrenar con el músculo estirado parece favorecer el crecimiento. (Nivel B)',
  is_open_access = false,
  key_points = array['Regla del creador «Elegir ejercicios por biomecánica y perfil de resistencia»: respaldada. Rango completo con énfasis en la posición estirada.']::text[],
  body = null,
  library_place = '§4 Hipertrofia (ganar músculo) › Rango de movimiento',
  in_library = true,
  verified_at = '2026-12-06'
where lower(doi) = lower('10.47206/ijsc.v3i1.182');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000059', 'Partial Vs Full Range of Motion Resistance Training: A Systematic Review and Meta-Analysis', 'Wolf M, Androulakis-Korakakis P, Fisher J, Schoenfeld B, Steele J', 2023, 'Int''l Journal of Strength &amp; Conditioning 3', '10.47206/ijsc.v3i1.182', null, null, 'metaanalisis', 'B', 'entrenamiento', 'El rango completo supera al parcial en general (Wolf y cols., 2023). Entrenar con el músculo estirado parece favorecer el crecimiento. (Nivel B)', false, array['Regla del creador «Elegir ejercicios por biomecánica y perfil de resistencia»: respaldada. Rango completo con énfasis en la posición estirada.']::text[], null, '§4 Hipertrofia (ganar músculo) › Rango de movimiento', true, '2026-12-06'
where not exists (select 1 from public.research_sources where lower(doi) = lower('10.47206/ijsc.v3i1.182'));

-- 60. Wolf M y cols. (2025). Lengthened partials vs full ROM in trained individuals. PeerJ 13:e18904.
update public.research_sources set
  title = 'Lengthened partial repetitions elicit similar muscular adaptations as full range of motion repetitions during resistance training in trained individuals',
  authors = 'Wolf M, Androulakis Korakakis P, Piñero A, Mohan AE, Hermann T, Augustin F y cols.',
  year = 2025,
  journal = 'PeerJ 13:e18904',
  doi = '10.7717/peerj.18904',
  pmid = '39959841',
  url = null,
  source_type = 'ensayo_controlado',
  evidence_grade = 'C',
  topic = 'entrenamiento',
  summary = 'En entrenados, las parciales en la posición estirada ("lengthened partials") dieron resultados similares al rango completo (Wolf y cols., 2025). Son una opción, no una obligación. (Nivel C)',
  is_open_access = true,
  key_points = null,
  body = null,
  library_place = '§4 Hipertrofia (ganar músculo) › Rango de movimiento',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '39959841' or lower(doi) = lower('10.7717/peerj.18904');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000060', 'Lengthened partial repetitions elicit similar muscular adaptations as full range of motion repetitions during resistance training in trained individuals', 'Wolf M, Androulakis Korakakis P, Piñero A, Mohan AE, Hermann T, Augustin F y cols.', 2025, 'PeerJ 13:e18904', '10.7717/peerj.18904', '39959841', null, 'ensayo_controlado', 'C', 'entrenamiento', 'En entrenados, las parciales en la posición estirada ("lengthened partials") dieron resultados similares al rango completo (Wolf y cols., 2025). Son una opción, no una obligación. (Nivel C)', true, null, null, '§4 Hipertrofia (ganar músculo) › Rango de movimiento', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '39959841' or lower(doi) = lower('10.7717/peerj.18904'));

-- 61. Kassiano W y cols. (2023). Range of motion and hypertrophy: systematic review. J Strength Cond Res 37:1135.
update public.research_sources set
  title = 'Which ROMs Lead to Rome? A Systematic Review of the Effects of Range of Motion on Muscle Hypertrophy',
  authors = 'Kassiano W, Costa B, Nunes JP, Ribeiro AS, Schoenfeld BJ, Cyrino ES',
  year = 2023,
  journal = 'J Strength Cond Res 37:1135-1144',
  doi = '10.1519/JSC.0000000000004415',
  pmid = '36662126',
  url = null,
  source_type = 'revision_sistematica',
  evidence_grade = null,
  topic = 'entrenamiento',
  summary = 'Rango completo con énfasis en la posición estirada.',
  is_open_access = false,
  key_points = array['Regla del creador «Elegir ejercicios por biomecánica y perfil de resistencia»: respaldada. Rango completo con énfasis en la posición estirada.']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '36662126' or lower(doi) = lower('10.1519/JSC.0000000000004415');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000061', 'Which ROMs Lead to Rome? A Systematic Review of the Effects of Range of Motion on Muscle Hypertrophy', 'Kassiano W, Costa B, Nunes JP, Ribeiro AS, Schoenfeld BJ, Cyrino ES', 2023, 'J Strength Cond Res 37:1135-1144', '10.1519/JSC.0000000000004415', '36662126', null, 'revision_sistematica', null, 'entrenamiento', 'Rango completo con énfasis en la posición estirada.', false, array['Regla del creador «Elegir ejercicios por biomecánica y perfil de resistencia»: respaldada. Rango completo con énfasis en la posición estirada.']::text[], null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '36662126' or lower(doi) = lower('10.1519/JSC.0000000000004415'));

-- 62. Schoenfeld BJ y cols. (2018). Mind-muscle connection and hypertrophy. Eur J Sport Sci.
update public.research_sources set
  title = 'Differential effects of attentional focus strategies during long-term resistance training',
  authors = 'Schoenfeld BJ, Vigotsky A, Contreras B, Golden S, Alto A, Larson R y cols.',
  year = 2018,
  journal = 'Eur J Sport Sci 18:705-712',
  doi = '10.1080/17461391.2018.1447020',
  pmid = '29533715',
  url = null,
  source_type = 'ensayo_controlado',
  evidence_grade = null,
  topic = 'entrenamiento',
  summary = 'En aislamientos, enfocarse en el músculo aumentó la hipertrofia del bíceps; no hace falta "sentir" un ejercicio para que funcione.',
  is_open_access = false,
  key_points = array['Regla del creador «La conexión mente-músculo no existe»: se corrige. En aislamientos, enfocarse en el músculo aumentó la hipertrofia del bíceps; no hace falta "sentir" un ejercicio para que funcione.']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '29533715' or lower(doi) = lower('10.1080/17461391.2018.1447020');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000062', 'Differential effects of attentional focus strategies during long-term resistance training', 'Schoenfeld BJ, Vigotsky A, Contreras B, Golden S, Alto A, Larson R y cols.', 2018, 'Eur J Sport Sci 18:705-712', '10.1080/17461391.2018.1447020', '29533715', null, 'ensayo_controlado', null, 'entrenamiento', 'En aislamientos, enfocarse en el músculo aumentó la hipertrofia del bíceps; no hace falta "sentir" un ejercicio para que funcione.', false, array['Regla del creador «La conexión mente-músculo no existe»: se corrige. En aislamientos, enfocarse en el músculo aumentó la hipertrofia del bíceps; no hace falta "sentir" un ejercicio para que funcione.']::text[], null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '29533715' or lower(doi) = lower('10.1080/17461391.2018.1447020'));

-- 63. Grgic J y cols. (2019). Time of day and resistance training adaptations. Chronobiol Int 36:449.
update public.research_sources set
  title = 'The effects of time of day-specific resistance training on adaptations in skeletal muscle hypertrophy and muscle strength: A systematic review and meta-analysis',
  authors = 'Grgic J, Lazinica B, Garofolini A, Schoenfeld BJ, Saner NJ, Mikulic P',
  year = 2019,
  journal = 'Chronobiol Int 36:449-460',
  doi = '10.1080/07420528.2019.1567524',
  pmid = '30704301',
  url = null,
  source_type = 'metaanalisis',
  evidence_grade = null,
  topic = 'entrenamiento',
  summary = 'La hora del día no cambia la hipertrofia ni la fuerza a largo plazo; elegir la hora que se pueda sostener.',
  is_open_access = false,
  key_points = array['Regla del creador «Entrenar a primera hora como no negociable»: sin evidencia. La hora del día no cambia la hipertrofia ni la fuerza a largo plazo; elegir la hora que se pueda sostener.']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '30704301' or lower(doi) = lower('10.1080/07420528.2019.1567524');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000063', 'The effects of time of day-specific resistance training on adaptations in skeletal muscle hypertrophy and muscle strength: A systematic review and meta-analysis', 'Grgic J, Lazinica B, Garofolini A, Schoenfeld BJ, Saner NJ, Mikulic P', 2019, 'Chronobiol Int 36:449-460', '10.1080/07420528.2019.1567524', '30704301', null, 'metaanalisis', null, 'entrenamiento', 'La hora del día no cambia la hipertrofia ni la fuerza a largo plazo; elegir la hora que se pueda sostener.', false, array['Regla del creador «Entrenar a primera hora como no negociable»: sin evidencia. La hora del día no cambia la hipertrofia ni la fuerza a largo plazo; elegir la hora que se pueda sostener.']::text[], null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '30704301' or lower(doi) = lower('10.1080/07420528.2019.1567524'));

-- 64. Bruggisser F y cols. (2023). Best time of day for strength and endurance training. Sports Med Open 9:34.
update public.research_sources set
  title = 'Best Time of Day for Strength and Endurance Training to Improve Health and Performance? A Systematic Review with Meta-analysis',
  authors = 'Bruggisser F, Knaier R, Roth R, Wang W, Qian J, Scheer FAJL',
  year = 2023,
  journal = 'Sports Med Open 9:34',
  doi = '10.1186/s40798-023-00577-5',
  pmid = '37208462',
  url = null,
  source_type = 'metaanalisis',
  evidence_grade = null,
  topic = 'entrenamiento',
  summary = 'La hora del día no cambia la hipertrofia ni la fuerza a largo plazo; elegir la hora que se pueda sostener.',
  is_open_access = true,
  key_points = array['Regla del creador «Entrenar a primera hora como no negociable»: sin evidencia. La hora del día no cambia la hipertrofia ni la fuerza a largo plazo; elegir la hora que se pueda sostener.']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '37208462' or lower(doi) = lower('10.1186/s40798-023-00577-5');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000064', 'Best Time of Day for Strength and Endurance Training to Improve Health and Performance? A Systematic Review with Meta-analysis', 'Bruggisser F, Knaier R, Roth R, Wang W, Qian J, Scheer FAJL', 2023, 'Sports Med Open 9:34', '10.1186/s40798-023-00577-5', '37208462', null, 'metaanalisis', null, 'entrenamiento', 'La hora del día no cambia la hipertrofia ni la fuerza a largo plazo; elegir la hora que se pueda sostener.', true, array['Regla del creador «Entrenar a primera hora como no negociable»: sin evidencia. La hora del día no cambia la hipertrofia ni la fuerza a largo plazo; elegir la hora que se pueda sostener.']::text[], null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '37208462' or lower(doi) = lower('10.1186/s40798-023-00577-5'));

-- 65. Behm DG y cols. (2016). Acute effects of muscle stretching on performance. Appl Physiol Nutr Metab.
update public.research_sources set
  title = 'Acute effects of muscle stretching on physical performance, range of motion, and injury incidence in healthy active individuals: a systematic review',
  authors = 'Behm DG, Blazevich AJ, Kay AD, McHugh M',
  year = 2016,
  journal = 'Appl Physiol Nutr Metab 41:1-11',
  doi = '10.1139/apnm-2015-0235',
  pmid = '26642915',
  url = null,
  source_type = 'revision_sistematica',
  evidence_grade = null,
  topic = 'entrenamiento',
  summary = 'El estiramiento estático baja ~3,7 % el rendimiento inmediato; con calentamiento dinámico después el efecto es mínimo.',
  is_open_access = false,
  key_points = array['Regla del creador «No estirar antes de pesas»: con matiz. El estiramiento estático baja ~3,7 % el rendimiento inmediato; con calentamiento dinámico después el efecto es mínimo.']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '26642915' or lower(doi) = lower('10.1139/apnm-2015-0235');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000065', 'Acute effects of muscle stretching on physical performance, range of motion, and injury incidence in healthy active individuals: a systematic review', 'Behm DG, Blazevich AJ, Kay AD, McHugh M', 2016, 'Appl Physiol Nutr Metab 41:1-11', '10.1139/apnm-2015-0235', '26642915', null, 'revision_sistematica', null, 'entrenamiento', 'El estiramiento estático baja ~3,7 % el rendimiento inmediato; con calentamiento dinámico después el efecto es mínimo.', false, array['Regla del creador «No estirar antes de pesas»: con matiz. El estiramiento estático baja ~3,7 % el rendimiento inmediato; con calentamiento dinámico después el efecto es mínimo.']::text[], null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '26642915' or lower(doi) = lower('10.1139/apnm-2015-0235'));

-- 66. Roberts LA y cols. (2015). Cold water immersion attenuates muscle gains. J Physiol.
update public.research_sources set
  title = 'Post-exercise cold water immersion attenuates acute anabolic signalling and long-term adaptations in muscle to strength training',
  authors = 'Roberts LA, Raastad T, Markworth JF, Figueiredo VC, Egner IM, Shield A y cols.',
  year = 2015,
  journal = 'J Physiol 593:4285-301',
  doi = '10.1113/JP270570',
  pmid = '26174323',
  url = null,
  source_type = 'ensayo_controlado',
  evidence_grade = null,
  topic = 'entrenamiento',
  summary = 'Evitar agua fría justo después de pesas si la meta es músculo.',
  is_open_access = true,
  key_points = array['Regla del creador «Baños de hielo frenan la hipertrofia»: respaldada. Evitar agua fría justo después de pesas si la meta es músculo.']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '26174323' or lower(doi) = lower('10.1113/JP270570');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000066', 'Post-exercise cold water immersion attenuates acute anabolic signalling and long-term adaptations in muscle to strength training', 'Roberts LA, Raastad T, Markworth JF, Figueiredo VC, Egner IM, Shield A y cols.', 2015, 'J Physiol 593:4285-301', '10.1113/JP270570', '26174323', null, 'ensayo_controlado', null, 'entrenamiento', 'Evitar agua fría justo después de pesas si la meta es músculo.', true, array['Regla del creador «Baños de hielo frenan la hipertrofia»: respaldada. Evitar agua fría justo después de pesas si la meta es músculo.']::text[], null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '26174323' or lower(doi) = lower('10.1113/JP270570'));

-- 67. Schumann M y cols. (2022). Concurrent aerobic and strength training: meta-analysis. Sports Med 52:601.
update public.research_sources set
  title = 'Compatibility of Concurrent Aerobic and Strength Training for Skeletal Muscle Size and Function: An Updated Systematic Review and Meta-Analysis',
  authors = 'Schumann M, Feuerbacher JF, Sünkeler M, Freitag N, Rønnestad BR, Doma K y cols.',
  year = 2022,
  journal = 'Sports Med 52:601-612',
  doi = '10.1007/s40279-021-01587-7',
  pmid = '34757594',
  url = null,
  source_type = 'metaanalisis',
  evidence_grade = 'A',
  topic = 'entrenamiento',
  summary = 'Un metaanálisis de 43 estudios (Schumann y cols., 2022) concluyó que combinar cardio y fuerza no reduce la hipertrofia ni la fuerza máxima. Solo puede frenar la fuerza explosiva, sobre todo si se hacen en la misma sesión. (Nivel A)',
  is_open_access = true,
  key_points = array['Regla del creador «El cardio no mata las ganancias»: respaldada. No reduce hipertrofia ni fuerza máxima; separarlo de las pesas.']::text[],
  body = null,
  library_place = '§6 Cardio, entrenamiento concurrente y pasos › Cardio y músculo (entrenamiento concurrente)',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '34757594' or lower(doi) = lower('10.1007/s40279-021-01587-7');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000067', 'Compatibility of Concurrent Aerobic and Strength Training for Skeletal Muscle Size and Function: An Updated Systematic Review and Meta-Analysis', 'Schumann M, Feuerbacher JF, Sünkeler M, Freitag N, Rønnestad BR, Doma K y cols.', 2022, 'Sports Med 52:601-612', '10.1007/s40279-021-01587-7', '34757594', null, 'metaanalisis', 'A', 'entrenamiento', 'Un metaanálisis de 43 estudios (Schumann y cols., 2022) concluyó que combinar cardio y fuerza no reduce la hipertrofia ni la fuerza máxima. Solo puede frenar la fuerza explosiva, sobre todo si se hacen en la misma sesión. (Nivel A)', true, array['Regla del creador «El cardio no mata las ganancias»: respaldada. No reduce hipertrofia ni fuerza máxima; separarlo de las pesas.']::text[], null, '§6 Cardio, entrenamiento concurrente y pasos › Cardio y músculo (entrenamiento concurrente)', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '34757594' or lower(doi) = lower('10.1007/s40279-021-01587-7'));

-- 68. Lundberg TR y cols. (2022). Concurrent training and muscle fiber hypertrophy. Sports Med 52:2391.
update public.research_sources set
  title = 'The Effects of Concurrent Aerobic and Strength Training on Muscle Fiber Hypertrophy: A Systematic Review and Meta-Analysis',
  authors = 'Lundberg TR, Feuerbacher JF, Sünkeler M, Schumann M',
  year = 2022,
  journal = 'Sports Med 52:2391-2403',
  doi = '10.1007/s40279-022-01688-x',
  pmid = '35476184',
  url = null,
  source_type = 'metaanalisis',
  evidence_grade = 'B',
  topic = 'entrenamiento',
  summary = 'A nivel de fibra muscular puede haber una interferencia pequeña, mayor si el cardio es correr en lugar de bicicleta (Lundberg y cols., 2022). (Nivel B)',
  is_open_access = true,
  key_points = null,
  body = null,
  library_place = '§6 Cardio, entrenamiento concurrente y pasos › Cardio y músculo (entrenamiento concurrente)',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '35476184' or lower(doi) = lower('10.1007/s40279-022-01688-x');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000068', 'The Effects of Concurrent Aerobic and Strength Training on Muscle Fiber Hypertrophy: A Systematic Review and Meta-Analysis', 'Lundberg TR, Feuerbacher JF, Sünkeler M, Schumann M', 2022, 'Sports Med 52:2391-2403', '10.1007/s40279-022-01688-x', '35476184', null, 'metaanalisis', 'B', 'entrenamiento', 'A nivel de fibra muscular puede haber una interferencia pequeña, mayor si el cardio es correr en lugar de bicicleta (Lundberg y cols., 2022). (Nivel B)', true, null, null, '§6 Cardio, entrenamiento concurrente y pasos › Cardio y músculo (entrenamiento concurrente)', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '35476184' or lower(doi) = lower('10.1007/s40279-022-01688-x'));

-- 69. Paluch AE y cols. (2022). Daily steps and all-cause mortality: 15 cohorts. Lancet Public Health 7:e219.
update public.research_sources set
  title = 'Daily steps and all-cause mortality: a meta-analysis of 15 international cohorts',
  authors = 'Paluch AE, Bajpai S, Bassett DR, Carnethon MR, Ekelund U, Evenson KR y cols.',
  year = 2022,
  journal = 'Lancet Public Health 7:e219-e228',
  doi = '10.1016/S2468-2667(21)00302-9',
  pmid = '35247352',
  url = null,
  source_type = 'metaanalisis',
  evidence_grade = 'B',
  topic = 'entrenamiento',
  summary = 'Un metaanálisis de 15 cohortes internacionales (Paluch y cols., Lancet Public Health 2022) mostró que el riesgo de muerte baja hasta 8 000–10 000 pasos al día en menores de 60 años, y hasta 6 000–8 000 en mayores de 60. Es una asociación, no una prueba de causa. (Nivel B)',
  is_open_access = true,
  key_points = array['Regla del creador «Mínimo ~10 000 pasos»: con matiz. El beneficio en mortalidad llega a 8 000–10 000 (<60 años) y 6 000–8 000 (≥60); los 10 000 vienen de una campaña publicitaria.']::text[],
  body = null,
  library_place = '§6 Cardio, entrenamiento concurrente y pasos › Pasos diarios',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '35247352' or lower(doi) = lower('10.1016/S2468-2667(21)00302-9');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000069', 'Daily steps and all-cause mortality: a meta-analysis of 15 international cohorts', 'Paluch AE, Bajpai S, Bassett DR, Carnethon MR, Ekelund U, Evenson KR y cols.', 2022, 'Lancet Public Health 7:e219-e228', '10.1016/S2468-2667(21)00302-9', '35247352', null, 'metaanalisis', 'B', 'entrenamiento', 'Un metaanálisis de 15 cohortes internacionales (Paluch y cols., Lancet Public Health 2022) mostró que el riesgo de muerte baja hasta 8 000–10 000 pasos al día en menores de 60 años, y hasta 6 000–8 000 en mayores de 60. Es una asociación, no una prueba de causa. (Nivel B)', true, array['Regla del creador «Mínimo ~10 000 pasos»: con matiz. El beneficio en mortalidad llega a 8 000–10 000 (<60 años) y 6 000–8 000 (≥60); los 10 000 vienen de una campaña publicitaria.']::text[], null, '§6 Cardio, entrenamiento concurrente y pasos › Pasos diarios', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '35247352' or lower(doi) = lower('10.1016/S2468-2667(21)00302-9'));

-- 70. Nedeltcheva AV y cols. (2010). Insufficient sleep undermines dietary efforts to reduce adiposity. Ann Intern M
update public.research_sources set
  title = 'Insufficient sleep undermines dietary efforts to reduce adiposity',
  authors = 'Nedeltcheva AV, Kilkus JM, Imperial J, Schoeller DA, Penev PD',
  year = 2010,
  journal = 'Ann Intern Med 153:435-41',
  doi = '10.7326/0003-4819-153-7-201010050-00006',
  pmid = '20921542',
  url = null,
  source_type = 'ensayo_controlado',
  evidence_grade = 'B',
  topic = 'salud',
  summary = 'En dieta, dormir 5,5 horas en vez de 8,5 dio la misma pérdida de peso, pero con mucha menos grasa y más masa magra perdida (Nedeltcheva y cols., 2010). (Nivel B)',
  is_open_access = true,
  key_points = array['Regla del creador «Dormir <7 h en déficit hace perder más músculo»: respaldada. Con el mismo déficit, dormir 5,5 h bajó 55 % la grasa perdida.', 'La menciona el creador original en sus videos.']::text[],
  body = null,
  library_place = '§7 Sueño y recuperación › Sueño y músculo',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '20921542' or lower(doi) = lower('10.7326/0003-4819-153-7-201010050-00006');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000070', 'Insufficient sleep undermines dietary efforts to reduce adiposity', 'Nedeltcheva AV, Kilkus JM, Imperial J, Schoeller DA, Penev PD', 2010, 'Ann Intern Med 153:435-41', '10.7326/0003-4819-153-7-201010050-00006', '20921542', null, 'ensayo_controlado', 'B', 'salud', 'En dieta, dormir 5,5 horas en vez de 8,5 dio la misma pérdida de peso, pero con mucha menos grasa y más masa magra perdida (Nedeltcheva y cols., 2010). (Nivel B)', true, array['Regla del creador «Dormir <7 h en déficit hace perder más músculo»: respaldada. Con el mismo déficit, dormir 5,5 h bajó 55 % la grasa perdida.', 'La menciona el creador original en sus videos.']::text[], null, '§7 Sueño y recuperación › Sueño y músculo', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '20921542' or lower(doi) = lower('10.7326/0003-4819-153-7-201010050-00006'));

-- 71. Wang X y cols. (2018). Sleep restriction during caloric restriction. Sleep.
update public.research_sources set
  title = 'Influence of sleep restriction on weight loss outcomes associated with caloric restriction',
  authors = 'Wang X, Sparks JR, Bowyer KP, Youngstedt SD',
  year = 2018,
  journal = 'Sleep 41',
  doi = '10.1093/sleep/zsy027',
  pmid = '29438540',
  url = null,
  source_type = 'ensayo_controlado',
  evidence_grade = null,
  topic = 'salud',
  summary = 'Dormir menos entre semana redujo la grasa perdida aunque se durmiera más el fin de semana.',
  is_open_access = true,
  key_points = array['Regla del creador «Recuperar sueño el fin de semana no compensa»: respaldada. Dormir menos entre semana redujo la grasa perdida aunque se durmiera más el fin de semana.', 'La menciona el creador original en sus videos.']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '29438540' or lower(doi) = lower('10.1093/sleep/zsy027');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000071', 'Influence of sleep restriction on weight loss outcomes associated with caloric restriction', 'Wang X, Sparks JR, Bowyer KP, Youngstedt SD', 2018, 'Sleep 41', '10.1093/sleep/zsy027', '29438540', null, 'ensayo_controlado', null, 'salud', 'Dormir menos entre semana redujo la grasa perdida aunque se durmiera más el fin de semana.', true, array['Regla del creador «Recuperar sueño el fin de semana no compensa»: respaldada. Dormir menos entre semana redujo la grasa perdida aunque se durmiera más el fin de semana.', 'La menciona el creador original en sus videos.']::text[], null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '29438540' or lower(doi) = lower('10.1093/sleep/zsy027'));

-- 72. Lamon S y cols. (2021). Acute sleep deprivation and muscle protein synthesis. Physiol Rep 9:e14660.
update public.research_sources set
  title = 'The effect of acute sleep deprivation on skeletal muscle protein synthesis and the hormonal environment',
  authors = 'Lamon S, Morabito A, Arentson-Lantz E, Knowles O, Vincent GE, Condo D y cols.',
  year = 2021,
  journal = 'Physiol Rep 9:e14660',
  doi = '10.14814/phy2.14660',
  pmid = '33400856',
  url = null,
  source_type = 'estudio_agudo',
  evidence_grade = 'B',
  topic = 'salud',
  summary = 'Una sola noche sin dormir redujo la síntesis de proteína muscular en 18 %, subió el cortisol en 21 % y bajó la testosterona en 24 % (Lamon y cols., 2021). (Nivel B)',
  is_open_access = true,
  key_points = array['Regla del creador «Dormir poco baja la testosterona»: respaldada. ~10–15 % menos con 1 semana a ~5 h; −24 % con 1 noche sin dormir.']::text[],
  body = null,
  library_place = '§7 Sueño y recuperación › Sueño y músculo',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '33400856' or lower(doi) = lower('10.14814/phy2.14660');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000072', 'The effect of acute sleep deprivation on skeletal muscle protein synthesis and the hormonal environment', 'Lamon S, Morabito A, Arentson-Lantz E, Knowles O, Vincent GE, Condo D y cols.', 2021, 'Physiol Rep 9:e14660', '10.14814/phy2.14660', '33400856', null, 'estudio_agudo', 'B', 'salud', 'Una sola noche sin dormir redujo la síntesis de proteína muscular en 18 %, subió el cortisol en 21 % y bajó la testosterona en 24 % (Lamon y cols., 2021). (Nivel B)', true, array['Regla del creador «Dormir poco baja la testosterona»: respaldada. ~10–15 % menos con 1 semana a ~5 h; −24 % con 1 noche sin dormir.']::text[], null, '§7 Sueño y recuperación › Sueño y músculo', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '33400856' or lower(doi) = lower('10.14814/phy2.14660'));

-- 73. Leproult R, Van Cauter E (2011). Sleep restriction and testosterone. JAMA.
update public.research_sources set
  title = 'Effect of 1 week of sleep restriction on testosterone levels in young healthy men',
  authors = 'Leproult R, Van Cauter E',
  year = 2011,
  journal = 'JAMA 305:2173-4',
  doi = '10.1001/jama.2011.710',
  pmid = '21632481',
  url = null,
  source_type = 'estudio_agudo',
  evidence_grade = null,
  topic = 'salud',
  summary = '~10–15 % menos con 1 semana a ~5 h; −24 % con 1 noche sin dormir.',
  is_open_access = true,
  key_points = array['Regla del creador «Dormir poco baja la testosterona»: respaldada. ~10–15 % menos con 1 semana a ~5 h; −24 % con 1 noche sin dormir.']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '21632481' or lower(doi) = lower('10.1001/jama.2011.710');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000073', 'Effect of 1 week of sleep restriction on testosterone levels in young healthy men', 'Leproult R, Van Cauter E', 2011, 'JAMA 305:2173-4', '10.1001/jama.2011.710', '21632481', null, 'estudio_agudo', null, 'salud', '~10–15 % menos con 1 semana a ~5 h; −24 % con 1 noche sin dormir.', true, array['Regla del creador «Dormir poco baja la testosterona»: respaldada. ~10–15 % menos con 1 semana a ~5 h; −24 % con 1 noche sin dormir.']::text[], null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '21632481' or lower(doi) = lower('10.1001/jama.2011.710'));

-- 74. Gardiner C y cols. (2023). The effect of caffeine on subsequent sleep. Sleep Med Rev 69:101764.
update public.research_sources set
  title = 'The effect of caffeine on subsequent sleep: A systematic review and meta-analysis',
  authors = 'Gardiner C, Weakley J, Burke LM, Roach GD, Sargent C, Maniar N y cols.',
  year = 2023,
  journal = 'Sleep Med Rev 69:101764',
  doi = '10.1016/j.smrv.2023.101764',
  pmid = '36870101',
  url = null,
  source_type = 'metaanalisis',
  evidence_grade = 'A',
  topic = 'salud',
  summary = 'Un metaanálisis de 24 estudios (Gardiner y cols., 2023) encontró que la cafeína reduce el sueño total en 45 minutos y el sueño profundo en unos 11 minutos. (Nivel A)',
  is_open_access = false,
  key_points = array['Regla del creador «Cafeína 3–6 mg/kg antes de entrenar»: respaldada. Igual a la ISSN; cortar ~8–10 h antes de dormir.']::text[],
  body = null,
  library_place = '§7 Sueño y recuperación › Cafeína y sueño',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '36870101' or lower(doi) = lower('10.1016/j.smrv.2023.101764');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000074', 'The effect of caffeine on subsequent sleep: A systematic review and meta-analysis', 'Gardiner C, Weakley J, Burke LM, Roach GD, Sargent C, Maniar N y cols.', 2023, 'Sleep Med Rev 69:101764', '10.1016/j.smrv.2023.101764', '36870101', null, 'metaanalisis', 'A', 'salud', 'Un metaanálisis de 24 estudios (Gardiner y cols., 2023) encontró que la cafeína reduce el sueño total en 45 minutos y el sueño profundo en unos 11 minutos. (Nivel A)', false, array['Regla del creador «Cafeína 3–6 mg/kg antes de entrenar»: respaldada. Igual a la ISSN; cortar ~8–10 h antes de dormir.']::text[], null, '§7 Sueño y recuperación › Cafeína y sueño', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '36870101' or lower(doi) = lower('10.1016/j.smrv.2023.101764'));

-- 75. Gardiner CL y cols. (2025). Caffeine dose and timing before bedtime. Sleep.
update public.research_sources set
  title = 'Dose and timing effects of caffeine on subsequent sleep: a randomized clinical crossover trial',
  authors = 'Gardiner CL, Weakley J, Burke LM, Fernandez F, Johnston RD, Leota J y cols.',
  year = 2025,
  journal = 'Sleep 48',
  doi = '10.1093/sleep/zsae230',
  pmid = '39377163',
  url = null,
  source_type = 'ensayo_controlado',
  evidence_grade = null,
  topic = 'salud',
  summary = 'La Base científica AMS la cita entre sus referencias (sueño).',
  is_open_access = true,
  key_points = null,
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '39377163' or lower(doi) = lower('10.1093/sleep/zsae230');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000075', 'Dose and timing effects of caffeine on subsequent sleep: a randomized clinical crossover trial', 'Gardiner CL, Weakley J, Burke LM, Fernandez F, Johnston RD, Leota J y cols.', 2025, 'Sleep 48', '10.1093/sleep/zsae230', '39377163', null, 'ensayo_controlado', null, 'salud', 'La Base científica AMS la cita entre sus referencias (sueño).', true, null, null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '39377163' or lower(doi) = lower('10.1093/sleep/zsae230'));

-- 76. Haghayegh S y cols. (2019). Warm bathing before bedtime and sleep. Sleep Med Rev.
update public.research_sources set
  title = 'Before-bedtime passive body heating by warm shower or bath to improve sleep: A systematic review and meta-analysis',
  authors = 'Haghayegh S, Khoshnevis S, Smolensky MH, Diller KR, Castriotta RJ',
  year = 2019,
  journal = 'Sleep Med Rev 46:124-135',
  doi = '10.1016/j.smrv.2019.04.008',
  pmid = '31102877',
  url = null,
  source_type = 'metaanalisis',
  evidence_grade = null,
  topic = 'salud',
  summary = '40–42,5 °C mejora la calidad del sueño y acorta el tiempo para dormirse.',
  is_open_access = false,
  key_points = array['Regla del creador «Baño o ducha caliente 1–2 h antes de dormir»: respaldada. 40–42,5 °C mejora la calidad del sueño y acorta el tiempo para dormirse.', 'La menciona el creador original en sus videos.']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '31102877' or lower(doi) = lower('10.1016/j.smrv.2019.04.008');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000076', 'Before-bedtime passive body heating by warm shower or bath to improve sleep: A systematic review and meta-analysis', 'Haghayegh S, Khoshnevis S, Smolensky MH, Diller KR, Castriotta RJ', 2019, 'Sleep Med Rev 46:124-135', '10.1016/j.smrv.2019.04.008', '31102877', null, 'metaanalisis', null, 'salud', '40–42,5 °C mejora la calidad del sueño y acorta el tiempo para dormirse.', false, array['Regla del creador «Baño o ducha caliente 1–2 h antes de dormir»: respaldada. 40–42,5 °C mejora la calidad del sueño y acorta el tiempo para dormirse.', 'La menciona el creador original en sus videos.']::text[], null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '31102877' or lower(doi) = lower('10.1016/j.smrv.2019.04.008'));

-- 77. Benton D y cols. (2022). Carbohydrate intake and sleep. Front Nutr.
update public.research_sources set
  title = 'Carbohydrate and sleep: An evaluation of putative mechanisms',
  authors = 'Benton D, Bloxham A, Gaylor C, Brennan A, Young HA',
  year = 2022,
  journal = 'Front Nutr 9:933898',
  doi = '10.3389/fnut.2022.933898',
  pmid = '36211524',
  url = null,
  source_type = 'opinion_experta',
  evidence_grade = null,
  topic = 'salud',
  summary = 'La revisión que él mismo muestra cuestiona ese mecanismo; cenar carbohidratos es aceptable, pero no por esa razón.',
  is_open_access = true,
  key_points = array['Regla del creador «Carbohidratos en la noche ayudan a dormir por la serotonina»: se corrige. La revisión que él mismo muestra cuestiona ese mecanismo; cenar carbohidratos es aceptable, pero no por esa razón.', 'La menciona el creador original en sus videos.']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '36211524' or lower(doi) = lower('10.3389/fnut.2022.933898');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000077', 'Carbohydrate and sleep: An evaluation of putative mechanisms', 'Benton D, Bloxham A, Gaylor C, Brennan A, Young HA', 2022, 'Front Nutr 9:933898', '10.3389/fnut.2022.933898', '36211524', null, 'opinion_experta', null, 'salud', 'La revisión que él mismo muestra cuestiona ese mecanismo; cenar carbohidratos es aceptable, pero no por esa razón.', true, array['Regla del creador «Carbohidratos en la noche ayudan a dormir por la serotonina»: se corrige. La revisión que él mismo muestra cuestiona ese mecanismo; cenar carbohidratos es aceptable, pero no por esa razón.', 'La menciona el creador original en sus videos.']::text[], null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '36211524' or lower(doi) = lower('10.3389/fnut.2022.933898'));

-- 78. Cruz-Sanabria F y cols. (2024). Melatonin timing and efficacy. J Pineal Res.
update public.research_sources set
  title = 'Optimizing the Time and Dose of Melatonin as a Sleep-Promoting Drug: A Systematic Review of Randomized Controlled Trials and Dose-Response Meta-Analysis',
  authors = 'Cruz-Sanabria F, Bruno S, Crippa A, Frumento P, Scarselli M, Skene DJ y cols.',
  year = 2024,
  journal = 'J Pineal Res 76:e12985',
  doi = '10.1111/jpi.12985',
  pmid = '38888087',
  url = null,
  source_type = 'metaanalisis',
  evidence_grade = null,
  topic = 'salud',
  summary = 'El momento de la toma predice el efecto; consultar si se usa a diario.',
  is_open_access = false,
  key_points = array['Regla del creador «Melatonina 0,5–3 mg, 2–3 h antes»: respaldada. El momento de la toma predice el efecto; consultar si se usa a diario.']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '38888087' or lower(doi) = lower('10.1111/jpi.12985');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000078', 'Optimizing the Time and Dose of Melatonin as a Sleep-Promoting Drug: A Systematic Review of Randomized Controlled Trials and Dose-Response Meta-Analysis', 'Cruz-Sanabria F, Bruno S, Crippa A, Frumento P, Scarselli M, Skene DJ y cols.', 2024, 'J Pineal Res 76:e12985', '10.1111/jpi.12985', '38888087', null, 'metaanalisis', null, 'salud', 'El momento de la toma predice el efecto; consultar si se usa a diario.', false, array['Regla del creador «Melatonina 0,5–3 mg, 2–3 h antes»: respaldada. El momento de la toma predice el efecto; consultar si se usa a diario.']::text[], null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '38888087' or lower(doi) = lower('10.1111/jpi.12985'));

-- 79. Pilz S y cols. (2011). Vitamin D and testosterone in men. Horm Metab Res.
update public.research_sources set
  title = 'Effect of vitamin D supplementation on testosterone levels in men',
  authors = 'Pilz S, Frisch S, Koertke H, Kuhn J, Dreier J, Obermayer-Pietsch B y cols.',
  year = 2011,
  journal = 'Horm Metab Res 43:223-5',
  doi = '10.1055/s-0030-1269854',
  pmid = '21154195',
  url = null,
  source_type = 'ensayo_controlado',
  evidence_grade = null,
  topic = 'suplementacion',
  summary = 'Solo en un estudio pequeño con hombres con déficit; no se repitió en hombres sin déficit.',
  is_open_access = false,
  key_points = array['Regla del creador «Vitamina D sube la testosterona»: con matiz. Solo en un estudio pequeño con hombres con déficit; no se repitió en hombres sin déficit.', 'La menciona el creador original en sus videos.']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '21154195' or lower(doi) = lower('10.1055/s-0030-1269854');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000079', 'Effect of vitamin D supplementation on testosterone levels in men', 'Pilz S, Frisch S, Koertke H, Kuhn J, Dreier J, Obermayer-Pietsch B y cols.', 2011, 'Horm Metab Res 43:223-5', '10.1055/s-0030-1269854', '21154195', null, 'ensayo_controlado', null, 'suplementacion', 'Solo en un estudio pequeño con hombres con déficit; no se repitió en hombres sin déficit.', false, array['Regla del creador «Vitamina D sube la testosterona»: con matiz. Solo en un estudio pequeño con hombres con déficit; no se repitió en hombres sin déficit.', 'La menciona el creador original en sus videos.']::text[], null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '21154195' or lower(doi) = lower('10.1055/s-0030-1269854'));

-- 80. Forrest KY, Stuhldreher WL (2011). Prevalence of vitamin D deficiency in US adults. Nutr Res.
update public.research_sources set
  title = 'Prevalence and correlates of vitamin D deficiency in US adults',
  authors = 'Forrest KY, Stuhldreher WL',
  year = 2011,
  journal = 'Nutr Res 31:48-54',
  doi = '10.1016/j.nutres.2010.12.001',
  pmid = '21310306',
  url = null,
  source_type = 'estudio_longitudinal',
  evidence_grade = null,
  topic = 'suplementacion',
  summary = 'Dato de EE. UU. (41,6 %); varía por país y no justifica suplementar sin medir.',
  is_open_access = false,
  key_points = array['Regla del creador «40 % de los hombres tiene déficit de vitamina D»: con matiz. Dato de EE. UU. (41,6 %); varía por país y no justifica suplementar sin medir.']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '21310306' or lower(doi) = lower('10.1016/j.nutres.2010.12.001');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000080', 'Prevalence and correlates of vitamin D deficiency in US adults', 'Forrest KY, Stuhldreher WL', 2011, 'Nutr Res 31:48-54', '10.1016/j.nutres.2010.12.001', '21310306', null, 'estudio_longitudinal', null, 'suplementacion', 'Dato de EE. UU. (41,6 %); varía por país y no justifica suplementar sin medir.', false, array['Regla del creador «40 % de los hombres tiene déficit de vitamina D»: con matiz. Dato de EE. UU. (41,6 %); varía por país y no justifica suplementar sin medir.']::text[], null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '21310306' or lower(doi) = lower('10.1016/j.nutres.2010.12.001'));

-- 81. Costello R y cols. (2023). Re-evaluation of the magnesium upper limit. Adv Nutr 14:973.
update public.research_sources set
  title = 'Perspective: Call for Re-evaluation of the Tolerable Upper Intake Level for Magnesium Supplementation in Adults',
  authors = 'Costello R, Rosanoff A, Nielsen F, West C',
  year = 2023,
  journal = 'Adv Nutr 14:973-982',
  doi = '10.1016/j.advnut.2023.06.008',
  pmid = '37487817',
  url = null,
  source_type = 'opinion_experta',
  evidence_grade = null,
  topic = 'suplementacion',
  summary = 'La Base científica AMS la cita entre sus referencias (suplementos, hormonas, hidratación y alcohol).',
  is_open_access = true,
  key_points = null,
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '37487817' or lower(doi) = lower('10.1016/j.advnut.2023.06.008');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000081', 'Perspective: Call for Re-evaluation of the Tolerable Upper Intake Level for Magnesium Supplementation in Adults', 'Costello R, Rosanoff A, Nielsen F, West C', 2023, 'Adv Nutr 14:973-982', '10.1016/j.advnut.2023.06.008', '37487817', null, 'opinion_experta', null, 'suplementacion', 'La Base científica AMS la cita entre sus referencias (suplementos, hormonas, hidratación y alcohol).', true, null, null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '37487817' or lower(doi) = lower('10.1016/j.advnut.2023.06.008'));

-- 82. EFSA (2012). Safety of long-term omega-3 intake.
update public.research_sources set
  title = 'Scientific Opinion on the Tolerable Upper Intake Level of eicosapentaenoic acid (EPA), docosahexaenoic acid (DHA) and docosapentaenoic acid (DPA)',
  authors = '',
  year = 2012,
  journal = 'EFSA J 10:2815',
  doi = '10.2903/j.efsa.2012.2815',
  pmid = '42016086',
  url = null,
  source_type = 'guia_oficial',
  evidence_grade = null,
  topic = 'suplementacion',
  summary = 'Seguro hasta 5 g/día; sin beneficio demostrado para el físico.',
  is_open_access = true,
  key_points = array['Regla del creador «Omega 3: 3–4 g de EPA+DHA»: con matiz. Seguro hasta 5 g/día; sin beneficio demostrado para el físico.']::text[],
  body = null,
  library_place = null,
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '42016086' or lower(doi) = lower('10.2903/j.efsa.2012.2815');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000082', 'Scientific Opinion on the Tolerable Upper Intake Level of eicosapentaenoic acid (EPA), docosahexaenoic acid (DHA) and docosapentaenoic acid (DPA)', '', 2012, 'EFSA J 10:2815', '10.2903/j.efsa.2012.2815', '42016086', null, 'guia_oficial', null, 'suplementacion', 'Seguro hasta 5 g/día; sin beneficio demostrado para el físico.', true, array['Regla del creador «Omega 3: 3–4 g de EPA+DHA»: con matiz. Seguro hasta 5 g/día; sin beneficio demostrado para el físico.']::text[], null, null, true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '42016086' or lower(doi) = lower('10.2903/j.efsa.2012.2815'));

-- 83. Parr EB y cols. (2014). Alcohol impairs post-exercise myofibrillar protein synthesis. PLoS One 9:e88384.
update public.research_sources set
  title = 'Alcohol ingestion impairs maximal post-exercise rates of myofibrillar protein synthesis following a single bout of concurrent training',
  authors = 'Parr EB, Camera DM, Areta JL, Burke LM, Phillips SM, Hawley JA y cols.',
  year = 2014,
  journal = 'PLoS One 9:e88384',
  doi = '10.1371/journal.pone.0088384',
  pmid = '24533082',
  url = null,
  source_type = 'ensayo_controlado',
  evidence_grade = 'B',
  topic = 'salud',
  summary = 'En un ensayo cruzado (Parr y cols., 2014), tomar alcohol después de entrenar redujo la síntesis de proteína muscular en 24 % aunque se tomara proteína, y en 37 % con carbohidratos. (Nivel B)',
  is_open_access = true,
  key_points = array['Regla del creador «Alcohol no aporta nada»: respaldada. Dosis altas tras entrenar bajan 24–37 % la síntesis muscular.']::text[],
  body = null,
  library_place = '§9 Hidratación, alcohol y estrés › Alcohol',
  in_library = true,
  verified_at = '2026-12-06'
where pmid = '24533082' or lower(doi) = lower('10.1371/journal.pone.0088384');
insert into public.research_sources
  (id, title, authors, year, journal, doi, pmid, url, source_type, evidence_grade, topic, summary, is_open_access, key_points, body, library_place, in_library, verified_at)
select '20000000-0000-4000-8000-000000000083', 'Alcohol ingestion impairs maximal post-exercise rates of myofibrillar protein synthesis following a single bout of concurrent training', 'Parr EB, Camera DM, Areta JL, Burke LM, Phillips SM, Hawley JA y cols.', 2014, 'PLoS One 9:e88384', '10.1371/journal.pone.0088384', '24533082', null, 'ensayo_controlado', 'B', 'salud', 'En un ensayo cruzado (Parr y cols., 2014), tomar alcohol después de entrenar redujo la síntesis de proteína muscular en 24 % aunque se tomara proteína, y en 37 % con carbohidratos. (Nivel B)', true, array['Regla del creador «Alcohol no aporta nada»: respaldada. Dosis altas tras entrenar bajan 24–37 % la síntesis muscular.']::text[], null, '§9 Hidratación, alcohol y estrés › Alcohol', true, '2026-12-06'
where not exists (select 1 from public.research_sources where pmid = '24533082' or lower(doi) = lower('10.1371/journal.pone.0088384'));
