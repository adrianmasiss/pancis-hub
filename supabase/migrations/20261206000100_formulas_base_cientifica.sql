-- protein_ranges pasa a versión 2 (dic 2026). Jerarquía: el documento
-- principal da la cifra por defecto (1,6 g/kg) y la Base científica da el
-- margen para variar con criterio (§2: tope ~2,2; en déficit hasta 2,4).
-- La versión 1 queda inactiva, no se borra (trazabilidad).
-- weekly_set_ranges no cambia: sus rangos ya son el margen (~10 semanales
-- como punto de partida, hasta 20).

update public.formula_versions set is_active = false
where key = 'protein_ranges' and version = 1;

insert into public.formula_versions
  (id, key, version, value, unit, claim_ref, evidence_grade,
   is_product_parameter, rationale, limitations, approved_by, approved_at)
values
  ('30000000-0000-4000-8000-000000000001',
   'protein_ranges', 2,
   '{"mantenimiento": {"min": 1.6, "max": 2.2},
     "recomposicion": {"min": 1.6, "max": 2.2},
     "ganancia_muscular": {"min": 1.6, "max": 2.2},
     "perdida_grasa": {"min": 1.6, "max": 2.4}}'::jsonb,
   'g/kg de peso corporal',
   'Base científica §2', 'A', false,
   'Documento principal §4 y §0B: 1,6 g/kg, el punto de corte promedio (Morton 2018), cuyo intervalo llega a ~2,2. Base científica §2: en déficit, más proteína conserva mejor la masa magra (1,9–2,4 g/kg; Refalo, Trexler y Helms 2025; ISSN 2017). La app usa 1,6 y, como variante, 2,0 en déficit con ≤12 % de grasa y 2,2 en el agresivo.',
   'Por kilo de peso corporal, no de masa muscular. Sobreestima con un IMC alto. El efecto en déficit fue más claro en hombres, en personas delgadas y en dietas de más de 4 semanas.',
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
