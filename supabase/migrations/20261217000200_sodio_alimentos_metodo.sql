-- GENERADO por scripts/sodio-alimentos-metodo.mjs (consultado 2026-12-16).
-- Sodio (mg por 100 g) de los alimentos base del Método AMS, leído de USDA
-- FoodData Central. Los que no tienen un registro equivalente quedan en null
-- (sin dato): whey.
-- Solo datos: no cambia columnas.

update public.foods f
set sodium_mg = v.mg
from (values
  ('bbb05a1a-151b-5ae5-9f78-d3f1b3906340'::uuid, 74), -- pollo: FDC 171477
  ('8cd75b83-48ab-57c2-8c82-5ae3d7b069a9'::uuid, 67), -- res_magra: FDC 170633
  ('a723a8a2-b34b-578d-8563-d16fe6a1b8ad'::uuid, 56), -- tilapia: FDC 175177
  ('9c30a9a7-dea9-5820-b1c5-244d86dab3cb'::uuid, 219), -- atun: FDC 334194
  ('a99487cd-ba82-5202-a721-a17c7379febd'::uuid, 142), -- huevo: FDC 171287
  ('077f6b66-5a40-54cc-a320-cf892445edc3'::uuid, 166), -- claras: FDC 172183
  ('c5c39ed7-533b-5de8-811e-f1b21306c981'::uuid, 36), -- yogur_griego: FDC 330137
  ('2de46b6d-b429-56eb-ad1b-93bfbc6fd427'::uuid, 41), -- leche_descremada: FDC 746776
  ('985ff06c-1a04-500f-8b93-c9aa59f44654'::uuid, 1), -- arroz: FDC 168878
  ('a0575726-6d8a-5cbb-9f77-9dd769607638'::uuid, 1), -- frijoles: FDC 173735
  ('4080491a-1be3-5a14-881e-dc29f551cb30'::uuid, 5), -- papa: FDC 170440
  ('b557c1c5-6e11-52d0-a88e-ee71e3250b5e'::uuid, 27), -- camote: FDC 168484
  ('c5c527f9-66a1-5bb9-bab6-3a56b2569dab'::uuid, 2), -- avena: FDC 169705
  ('dc109efa-7cf2-5871-b643-dc6019263d48'::uuid, 455), -- pan_integral: FDC 172688
  ('4c864bcb-1e6b-568b-9a56-5a0cfd17ebe9'::uuid, 45), -- tortilla_maiz: FDC 175036
  ('f065b771-8c35-5cc8-8f77-dad5b3240a22'::uuid, 2), -- maduro: FDC 169131
  ('946caf40-a52f-5831-bcc3-dfc3716d41a8'::uuid, 1), -- banano: FDC 173944
  ('60e05172-c66c-5b3e-913f-9541dc157661'::uuid, 1), -- berries: FDC 167762
  ('879d25be-2663-5672-9ff3-925b0670d8b9'::uuid, 1), -- sandia: FDC 167765
  ('9f51f3f7-8e87-5f24-887b-9747634859c9'::uuid, 1), -- manzana: FDC 171688
  ('f5966df4-c710-58c4-bf24-61adf5af9a1e'::uuid, 8), -- papaya: FDC 169926
  ('46bb927f-6d2b-54cf-8938-718442f479d7'::uuid, 1), -- pina: FDC 169124
  ('c0e5c422-a010-5ee8-8bc8-6a13558b546e'::uuid, 1), -- mango: FDC 169910
  ('73b85c67-bd9d-5760-906e-afdb1ee49d41'::uuid, 35), -- vegetales: FDC 170472
  ('7e13ec25-618a-5c38-a8a4-16490a4d1ce7'::uuid, 39), -- ensalada: FDC 2709822
  ('848e5296-e29c-58c0-abcc-9959d92090b7'::uuid, 7), -- aguacate: FDC 171705
  ('ca4c91cb-467c-518c-ac0b-e89681f38c09'::uuid, 2), -- aceite: FDC 171413
  ('dc672920-8339-5296-9ae6-23063a518d18'::uuid, 220.7), -- mani: FDC 2262072
  ('c0f4f44e-7ea4-5edd-ab1e-cfebd2db1a3a'::uuid, 16), -- chia: FDC 170554
  ('6a84a819-a1e2-5cbe-938a-ee8118f21bfc'::uuid, 4), -- miel: FDC 169640
  ('575d635c-4361-5a3f-8b60-f2392e587ce4'::uuid, 106), -- muslo_pollo: FDC 172388
  ('f9d71e3f-fb0e-5dd4-99dc-6be418e1f505'::uuid, 61), -- salmon: FDC 175168
  ('f2d703c5-3f8e-5b78-a86d-76a5e3b35f8e'::uuid, 111), -- camarones: FDC 175180
  ('9c665e91-c1ad-562a-851e-d9c84a3a68bc'::uuid, 14), -- tofu: FDC 172475
  ('9c27e2f7-89e1-5212-90d3-ea1487620030'::uuid, 873), -- queso_bajo: FDC 173439
  ('e18ba73d-f0b5-5189-af45-ef066b3ff8c2'::uuid, 406), -- cottage: FDC 173417
  ('f810bde7-f97a-5929-a159-e734262c0635'::uuid, 2), -- lentejas: FDC 172421
  ('747abcf9-4055-52f5-9617-8cf39cd8faa1'::uuid, 7), -- garbanzos: FDC 173757
  ('05f97ad7-8de5-5d3b-b502-d78519ee0de7'::uuid, 1), -- pasta: FDC 169737
  ('4572225f-8682-5894-a616-f9a9cdf471dd'::uuid, 26) -- granola: FDC 171646
) as v(id, mg)
where f.id = v.id;
