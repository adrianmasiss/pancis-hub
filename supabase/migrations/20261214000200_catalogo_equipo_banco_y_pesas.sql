-- Paso 5: ejercicios que necesitan banco (o la pesa que usan sobre la pelota)
-- pero no lo tenían en equipment_required. Sin esto, alguien en casa sin
-- banco recibiría curls en banco Scott o en banco inclinado, y alguien sin
-- pesas, ejercicios «con peso» sobre la pelota.
-- Solo agrega el ítem que falta (idempotente); no cambia columnas.
UPDATE public.exercise_catalog AS c
SET equipment_required = c.equipment_required || to_jsonb(v.item)
FROM (VALUES
  ('af31e841-ef8a-42bb-9198-1c2262d9f959', 'banco_predicador'), -- Curl de bíceps en banco Scott con barra Z y agarre supino
  ('6bfd7963-0712-4141-9f15-694baf1cbc9e', 'banco_ajustable'),  -- Curl martillo a una mano en banco inclinado
  ('ffeaf0d5-dacb-4125-b9b2-b64edc37c76a', 'banco_predicador'), -- Curl martillo a una mano en banco predicador
  ('eb4570ba-da84-49a7-aa72-56072d1ef575', 'banco_predicador'), -- Curl martillo alterno en banco Scott con mancuernas
  ('3fdb17ac-d38e-4e06-8562-099ef262605d', 'banco_ajustable'),  -- Curl martillo en banco inclinado
  ('30861167-8bb1-47be-a777-2d34df546a02', 'banco_ajustable'),  -- Curl martillo inclinado con mancuernas (sentado en banco inclinado)
  ('6ec7fd09-0ab9-405e-ab21-f876e2494c20', 'banco_predicador'), -- Curl predicador a una mano con agarre supino
  ('fc759958-c6d7-406c-93c4-5fd219abe9c0', 'banco_predicador'), -- Curl predicador inverso con mancuerna
  ('e18dafca-90dd-4572-9541-f2242980415b', 'banco_predicador'), -- Curl Zottman en banco Scott con mancuernas
  ('4c73c1f5-fbf5-49f2-ba2f-5478ddc560c4', 'banco_predicador'), -- Curl Zottman predicador a una mano
  ('ddda1266-31e8-4366-bb5d-8185c9c0671f', 'banco_predicador'), -- Zottman curl en banco Scott
  ('b7e9c51b-15fa-41f6-98a1-7bae76c70dce', 'banco_ajustable'),  -- Encogimientos declinados con mancuernas
  ('72fada6f-ef66-4fbc-8021-2083c86a632d', 'banco_ajustable'),  -- Encogimientos inclinados con mancuernas
  ('689d7ba0-fb1f-4a65-a709-3a0ea08a82e3', 'banco_plano'),      -- Extensión de tríceps sentado inclinado con mancuerna (sentado en banco)
  ('06846f38-4fe2-4e93-97bb-1f54968d0a4d', 'mancuernas'),       -- Crunch con peso sobre la cabeza en pelota (disco o mancuerna)
  ('9f2b97c2-5dcf-4380-bc4e-d6654ec275b9', 'mancuernas'),       -- Giro con peso sentado en pelota (disco o mancuerna)
  ('87741479-6812-41c5-a71c-d5ef82caa662', 'mancuernas'),       -- Flexión lateral con peso sobre pelota (un peso en una mano)
  ('1bb8e364-0ca6-42e9-919e-837f38c0f250', 'balon_medicinal')   -- Curl de bíceps sentado con peso en pelota (sostiene un balón medicinal)
) AS v(id, item)
WHERE c.id = v.id::uuid
  AND NOT (c.equipment_required ? v.item);
