-- Solo lectura. Propone un reemplazo para cada uno de los 51 ejercicios
-- descartados, respetando el equipo (decisión del 2026-12-07):
--   1. misma familia con el mismo equipo o menos; dentro de eso, primero los
--      que usan el mismo implemento principal y el nombre más parecido;
--   2. si no hay, misma familia con peso corporal o mancuernas;
--   3. si tampoco, «elegir a mano».
-- Los bancos cuentan como mobiliario básico (press en el piso con mancuernas
-- → press plano con mancuernas). Necesita las etiquetas v2 del catálogo: en
-- producción, antes de la migración 20261207000000, correr dentro de
-- BEGIN; <esa migración>; <este archivo>; ROLLBACK;
with q(id, family) as (values
  ('048f75b4-5642-4bf6-a7b2-9606590784be'::uuid, 'press_plano'),
  ('09377458-5c8f-4f9f-a171-24f1f459d37b'::uuid, 'press_inclinado'),
  ('1002a144-0bea-4499-a6da-a419a538e6e4'::uuid, 'triceps_pushdown'),
  ('118fe687-6245-47da-b805-c55dfd81fa94'::uuid, 'calistenia_avanzada'),
  ('11bab157-d31e-47b9-8c01-df5701ac66a6'::uuid, 'elevacion_lateral'),
  ('17b8e28c-96c6-4659-b860-3d2e6404f13c'::uuid, 'peso_muerto_sumo'),
  ('190e2877-d4ce-4806-8502-8f0f1813c63a'::uuid, 'peso_muerto_sumo'),
  ('2ad65927-e177-424a-ac39-e4642aa2d8a6'::uuid, 'calistenia_avanzada'),
  ('2ae84e1a-30c6-4dbf-956f-4d3b3c79a1a9'::uuid, 'core_dinamico'),
  ('3062aeb1-0612-4ee6-935c-09fb3d2074eb'::uuid, 'press_inclinado'),
  ('326f12ac-96dc-419d-8493-5eb6663d57e2'::uuid, 'elevacion_piernas'),
  ('33fd9934-7d1b-4681-bad6-02a34963655e'::uuid, 'flexion'),
  ('35a083e2-c3f0-4e03-8ca0-ff3203aa0a54'::uuid, 'calistenia_avanzada'),
  ('40afbc65-7abb-403f-a311-75607825b1fb'::uuid, 'pullover'),
  ('41c64dc4-6d9b-4390-a20c-815fc56117f6'::uuid, 'press_inclinado'),
  ('4f52b01e-cfff-4e92-94df-8143fd2751fb'::uuid, 'calistenia_avanzada'),
  ('5c273ad0-4bbf-48f7-a18c-4999a5291f7c'::uuid, 'pullover'),
  ('6138d551-0db6-4b8d-ae2c-9cb50af0a71a'::uuid, 'triceps_overhead'),
  ('697b4d3b-2249-469b-a1a6-5ce6f521ea91'::uuid, 'press_plano'),
  ('6a97b5f6-176d-41a9-8c00-acfa2fcbb537'::uuid, 'elevacion_y'),
  ('709fb45d-76c4-4269-be22-4ae3462ff56d'::uuid, 'elevacion_frontal'),
  ('74c426c3-194b-4b0d-96cb-16fa0c0f87b2'::uuid, 'press_plano'),
  ('77d3e93e-1dcc-4a97-bb78-e48eaba14cc4'::uuid, 'press_declinado'),
  ('872a6d61-bc64-4c66-ba3d-e2f183f511c5'::uuid, 'pullover'),
  ('9538e398-f0de-4c11-8956-18340ea85a6d'::uuid, 'peso_muerto'),
  ('99eb24d0-07cf-4749-b3d8-b1ccae57b599'::uuid, 'peso_muerto'),
  ('9ef62cb0-0984-439e-8c01-9a5df60334f5'::uuid, 'pullover'),
  ('9fbc98aa-fe0b-4c01-8a84-a3c72e9d0047'::uuid, 'isometrico_varios'),
  ('a1d1c7fc-0eaf-4820-a7be-81c26048c444'::uuid, 'press_plano'),
  ('a89b961c-a8f4-4c4b-897c-ea3aeed47cfe'::uuid, 'press_vertical'),
  ('a9cbc138-254f-4ccf-8b11-8acddf61c3ef'::uuid, 'pullover'),
  ('b500cc1f-baca-4d79-b93c-9e01887bf49f'::uuid, 'calistenia_avanzada'),
  ('b6159df1-3e68-4e47-b31c-1aab75c5fa30'::uuid, 'triceps_pushdown'),
  ('b7b6f199-5f78-43d5-9202-3d0d48386f89'::uuid, 'superman'),
  ('bb398050-66b0-4aef-acf7-76f338c57a93'::uuid, 'press_plano'),
  ('bf537b25-8630-4a2f-a253-3f847140117d'::uuid, 'dominada'),
  ('c032a62c-29b6-49eb-ae25-711490b2857a'::uuid, 'peso_muerto_sumo'),
  ('c97bd5bd-da9a-467a-98ef-087d2856c9bc'::uuid, 'elevacion_y'),
  ('cda9b8ab-7b54-4faf-addc-7d344891b6d7'::uuid, 'curl_biceps'),
  ('ce0d4201-2031-47c4-88d9-e6aaf9824682'::uuid, 'press_plano'),
  ('db7b177c-517a-4dc2-a4aa-2a24b1be8a11'::uuid, 'pullover'),
  ('dde53258-d609-402e-87e1-12e825670801'::uuid, 'aperturas'),
  ('dfe6b3d5-98b1-4659-a6e8-55363986519e'::uuid, 'pullover_brazos_rectos'),
  ('e0a23137-74c4-41b7-8438-ebfdc3269fe3'::uuid, 'curl_muneca'),
  ('e2f36c3f-d284-489c-bfea-24c2b7814948'::uuid, 'press_plano'),
  ('e5e1d3a9-f65f-4cb1-86fa-e88ebe7f3c8c'::uuid, 'flexion'),
  ('e96a15bb-6c76-4879-a7a3-c4db36ba6f94'::uuid, 'molino'),
  ('eee6d4c9-fbf1-405c-a95b-0774202ad473'::uuid, 'get_up'),
  ('f08fb124-9389-4514-b8dd-26e2508ecfaa'::uuid, 'press_plano'),
  ('f31075ff-778c-48a2-8b77-d88cade167b5'::uuid, 'estiramiento'),
  ('fa4acfb2-5990-498f-8794-f9b71abeace6'::uuid, 'patada_gluteo')
),
-- Equipo permitido por el equipo antiguo (texto) del ejercicio quitado, y
-- su implemento principal.
allow(equipment, items, main) as (values
  ('mancuernas', '["mancuernas","banco_plano","banco_ajustable","banco_declinado"]'::jsonb, array['mancuernas']),
  ('barra', '["barra_olimpica","discos","barra_z","rack_sentadilla","banco_plano","banco_ajustable","banco_declinado"]'::jsonb, array['barra_olimpica','barra_z']),
  ('polea', '["polea_alta","polea_baja","polea_doble_crossover","remo_sentado_polea","banco_plano","banco_ajustable"]'::jsonb, array['polea_alta','polea_baja','polea_doble_crossover','remo_sentado_polea']),
  ('kettlebell', '["kettlebell","banco_plano"]'::jsonb, array['kettlebell']),
  ('banda', '["bandas_elasticas","minibandas"]'::jsonb, array['bandas_elasticas','minibandas']),
  ('balon', '["fitball","balon_medicinal","mancuernas"]'::jsonb, array['fitball','balon_medicinal']),
  ('maquina', '["smith","press_pecho_maquina","pec_deck","press_hombro_maquina","elevacion_lateral_maquina","remo_maquina","pullover_maquina","dominadas_asistidas_maquina","curl_biceps_maquina","triceps_maquina","abdominal_maquina","fondos_maquina","jalon_maquina","prensa_piernas","hack_squat","extension_cuadriceps","curl_femoral_sentado","curl_femoral_acostado","curl_femoral_de_pie","hip_thrust_maquina","abductores_maquina","aductores_maquina","gluteo_patada_maquina","gemelo_pie_maquina","gemelo_sentado_maquina","hiperextension_maquina","banco_plano","banco_ajustable","banco_declinado"]'::jsonb, array['smith','press_pecho_maquina','pec_deck','press_hombro_maquina','pullover_maquina','triceps_maquina','curl_biceps_maquina']),
  ('peso corporal', '["barra_dominadas","paralelas_fondos","banco_plano","cajon_step"]'::jsonb, array[]::text[]),
  ('', '[]'::jsonb, array[]::text[])
),
quit as (
  select q.id, q.family, e.name, coalesce(e.equipment, '') as equipment
  from q join public.exercise_catalog e on e.id = q.id
),
cand as (
  select c.id, c.name, c.family_v2, c.equipment_required, c.tag_confidence
  from public.exercise_catalog c
  where c.deleted_at is null
    and c.tags_v2_version = 'ams-2026-12'
    and c.id not in (select id from q)
)
select
  quit.name as quitado,
  quit.equipment as equipo_antes,
  quit.family as familia,
  coalesce(best.nivel::text, 'a mano') as nivel,
  best.name as propuesta,
  best.equipment_required as equipo_propuesta,
  best.tag_confidence as confianza,
  best.id as propuesta_id,
  quit.id as quitado_id
from quit
left join allow on allow.equipment = quit.equipment
left join lateral (
  select c.*, t.nivel
  from cand c
  cross join lateral (select case
      when c.equipment_required <@ coalesce(allow.items, '[]'::jsonb) then 1
      when c.equipment_required <@ '["mancuernas","banco_plano","banco_ajustable"]'::jsonb then 2
    end as nivel) t
  where c.family_v2 = quit.family and t.nivel is not null
  order by t.nivel,
    (c.equipment_required ?| coalesce(allow.main, array[]::text[])) desc,
    extensions.similarity(c.name, quit.name) desc,
    c.tag_confidence, c.name
  limit 1
) best on true
order by quit.family, quit.name;
