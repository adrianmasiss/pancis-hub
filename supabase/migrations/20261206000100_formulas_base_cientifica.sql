-- Las constantes de la app que chocaban con la Base científica AMS (dic 2026)
-- pasan a una versión 2 con sus cifras. La versión 1 queda inactiva (no se
-- borra: la historia de qué se usó y cuándo es parte de la trazabilidad).
--
--   protein_ranges     §2, §10: 1,6–2,2 g/kg; 1,9–2,4 en déficit.
--   weekly_set_ranges  §4, §10, §11.2: 10–20 series duras por músculo a la
--                      semana; ~10 es el punto de partida, no el techo.

update public.formula_versions set is_active = false
where key in ('protein_ranges', 'weekly_set_ranges') and version = 1;

insert into public.formula_versions
  (id, key, version, value, unit, claim_ref, evidence_grade,
   is_product_parameter, rationale, limitations, approved_by, approved_at)
values
  ('30000000-0000-4000-8000-000000000001',
   'protein_ranges', 2,
   '{"mantenimiento": {"min": 1.6, "max": 2.2},
     "recomposicion": {"min": 1.6, "max": 2.2},
     "ganancia_muscular": {"min": 1.6, "max": 2.2},
     "perdida_grasa": {"min": 1.9, "max": 2.4}}'::jsonb,
   'g/kg de peso corporal',
   'Base científica §2', 'A', false,
   'Base científica AMS §2 y §10: 1,6 g/kg es el punto de corte promedio y el intervalo de confianza llega a ~2,2 (Morton 2018). En déficit, más proteína conserva mejor la masa magra: 1,9–2,4 g/kg (Refalo, Trexler y Helms 2025; ISSN 2017). La app usa 1,6 fuera de déficit y 2,0 en déficit (2,2 en el agresivo).',
   'Por kilo de peso corporal, no de masa muscular. Sobreestima con un IMC alto. El efecto en déficit fue más claro en hombres, en personas delgadas y en dietas de más de 4 semanas.',
   'Base científica AMS', now()),
  ('30000000-0000-4000-8000-000000000002',
   'weekly_set_ranges', 2,
   '{"mantenimiento": {"min": 2, "max": 6},
     "principiante": {"min": 10, "max": 20},
     "intermedio": {"min": 10, "max": 20},
     "avanzado": {"min": 10, "max": 20}}'::jsonb,
   'series duras por musculo y semana',
   'Base científica §4', 'A', false,
   'Base científica AMS §4, §10 y §11.2: el volumen semanal sí importa, con rendimientos decrecientes (Pelland 2026; Schoenfeld 2017). ~10 series es el punto de partida (ACSM 2026), no el techo: se usa 10–20 según respuesta y recuperación. Corrige el máximo de ~10 series y las 2 series por ejercicio del coach.',
   'Por sesión rinde hasta ~6–11 series por músculo (Remmert 2025). La muestra de referencia es de adultos jóvenes, ~79 % hombres. El mantenimiento (2–6) no lo trata la Base científica.',
   'Base científica AMS', now())
on conflict (id) do nothing;

insert into public.formula_version_sources (formula_version_id, research_source_id, role, note)
select '30000000-0000-4000-8000-000000000001'::uuid, id, 'sustenta', nota
from (values
  ('28698222', null, 'Punto de corte de ~1,6 g/kg; intervalo hasta ~2,2.'),
  ('28642676', null, 'ISSN: 1,4–2,0 g/kg en activos; 2,3–3,1 g/kg de masa magra en déficit.'),
  (null, '10.1519/ssc.0000000000000888', 'En déficit, más proteína retiene más masa libre de grasa.')
) as v(pmid, doi, nota)
join public.research_sources r
  on (v.pmid is not null and r.pmid = v.pmid)
  or (v.doi is not null and lower(r.doi) = v.doi)
on conflict do nothing;

insert into public.formula_version_sources (formula_version_id, research_source_id, role, note)
select '30000000-0000-4000-8000-000000000002'::uuid, id, 'sustenta', nota
from (values
  ('41843416', null, '~10 series semanales como punto de partida, no como techo.'),
  ('41343037', null, 'Más volumen semanal, más hipertrofia, con rendimientos decrecientes.'),
  ('27433992', null, 'Relación dosis-respuesta entre series semanales y músculo.'),
  (null, '10.51224/srxiv.537', 'Por sesión rinde hasta ~6–11 series por músculo.')
) as v(pmid, doi, nota)
join public.research_sources r
  on (v.pmid is not null and r.pmid = v.pmid)
  or (v.doi is not null and lower(r.doi) = v.doi)
on conflict do nothing;
