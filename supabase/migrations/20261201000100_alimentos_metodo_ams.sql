-- Alimentos base del Método AMS (tabla «Alimentos base y sus macros» de las
-- Plantillas), como alimentos del catálogo. Son la base del generador de
-- comidas (src/features/method/lib/foods.ts tiene los mismos id).
insert into public.foods
  (id, name, food_group, serving_amount, serving_unit, grams_per_serving,
   calories, protein_g, carbohydrate_g, fat_g, fiber_g, cooked_state,
   verified, source)
values
  ('bbb05a1a-151b-5ae5-9f78-d3f1b3906340', 'Pechuga de pollo cocida', 'proteina', 100, 'g', 100, 165.0, 31.0, 0.0, 3.6, 0.0, 'cocido', true, 'Método AMS (tabla de alimentos base)'),
  ('8cd75b83-48ab-57c2-8c82-5ae3d7b069a9', 'Res magra cocida (posta, lomo)', 'proteina', 100, 'g', 100, 190.0, 29.0, 0.0, 8.0, 0.0, 'cocido', true, 'Método AMS (tabla de alimentos base)'),
  ('a723a8a2-b34b-578d-8563-d16fe6a1b8ad', 'Tilapia o pescado blanco cocido', 'proteina', 100, 'g', 100, 128.0, 26.0, 0.0, 2.7, 0.0, 'cocido', true, 'Método AMS (tabla de alimentos base)'),
  ('9c30a9a7-dea9-5820-b1c5-244d86dab3cb', 'Atún en agua, escurrido', 'proteina', 100, 'g', 100, 116.0, 26.0, 0.0, 1.0, 0.0, 'cocido', true, 'Método AMS (tabla de alimentos base)'),
  ('a99487cd-ba82-5202-a721-a17c7379febd', 'Huevo entero', 'proteina', 100, 'g', 100, 144.0, 12.0, 0.0, 9.6, 0.0, 'cocido', true, 'Método AMS (tabla de alimentos base)'),
  ('077f6b66-5a40-54cc-a320-cf892445edc3', 'Claras de huevo', 'proteina', 100, 'g', 100, 52.0, 11.0, 1.0, 0.2, 0.0, 'cocido', true, 'Método AMS (tabla de alimentos base)'),
  ('1f74ab10-440d-5503-8acf-e14c0f5c50bb', 'Proteína whey', 'proteina', 100, 'g', 100, 400.0, 80.0, 10.0, 5.0, 0.0, 'crudo', true, 'Método AMS (tabla de alimentos base)'),
  ('c5c39ed7-533b-5de8-811e-f1b21306c981', 'Yogur griego 0 %', 'lacteo', 100, 'g', 100, 58.82, 10.0, 3.53, 0.41, 0.0, 'crudo', true, 'Método AMS (tabla de alimentos base)'),
  ('2de46b6d-b429-56eb-ad1b-93bfbc6fd427', 'Leche descremada', 'lacteo', 100, 'g', 100, 34.0, 3.2, 4.8, 0.08, 0.0, 'crudo', true, 'Método AMS (tabla de alimentos base)'),
  ('985ff06c-1a04-500f-8b93-c9aa59f44654', 'Arroz blanco cocido', 'carbohidrato', 100, 'g', 100, 130.0, 3.0, 28.0, 0.3, 0.0, 'cocido', true, 'Método AMS (tabla de alimentos base)'),
  ('a0575726-6d8a-5cbb-9f77-9dd769607638', 'Frijoles negros cocidos', 'legumbre', 100, 'g', 100, 132.0, 9.0, 24.0, 0.5, 9.0, 'cocido', true, 'Método AMS (tabla de alimentos base)'),
  ('4080491a-1be3-5a14-881e-dc29f551cb30', 'Papa cocida o asada', 'carbohidrato', 100, 'g', 100, 87.0, 2.0, 20.0, 0.1, 2.0, 'cocido', true, 'Método AMS (tabla de alimentos base)'),
  ('b557c1c5-6e11-52d0-a88e-ee71e3250b5e', 'Camote cocido', 'carbohidrato', 100, 'g', 100, 90.0, 2.0, 21.0, 0.2, 3.0, 'cocido', true, 'Método AMS (tabla de alimentos base)'),
  ('c5c527f9-66a1-5bb9-bab6-3a56b2569dab', 'Avena (seca)', 'carbohidrato', 100, 'g', 100, 380.0, 12.5, 67.5, 6.5, 10.0, 'crudo', true, 'Método AMS (tabla de alimentos base)'),
  ('dc109efa-7cf2-5871-b643-dc6019263d48', 'Pan integral', 'carbohidrato', 100, 'g', 100, 246.67, 13.33, 40.0, 3.33, 6.67, 'cocido', true, 'Método AMS (tabla de alimentos base)'),
  ('4c864bcb-1e6b-568b-9a56-5a0cfd17ebe9', 'Tortilla de maíz', 'carbohidrato', 100, 'g', 100, 216.67, 6.67, 43.33, 3.0, 6.67, 'cocido', true, 'Método AMS (tabla de alimentos base)'),
  ('f065b771-8c35-5cc8-8f77-dad5b3240a22', 'Plátano maduro horneado', 'carbohidrato', 100, 'g', 100, 116.0, 1.0, 31.0, 0.2, 2.0, 'cocido', true, 'Método AMS (tabla de alimentos base)'),
  ('946caf40-a52f-5831-bcc3-dfc3716d41a8', 'Banano', 'fruta', 100, 'g', 100, 89.17, 0.83, 23.33, 0.33, 2.5, 'crudo', true, 'Método AMS (tabla de alimentos base)'),
  ('60e05172-c66c-5b3e-913f-9541dc157661', 'Berries (frescas o congeladas)', 'fruta', 100, 'g', 100, 50.0, 1.0, 12.0, 0.3, 4.0, 'crudo', true, 'Método AMS (tabla de alimentos base)'),
  ('879d25be-2663-5672-9ff3-925b0670d8b9', 'Sandía', 'fruta', 100, 'g', 100, 30.0, 0.67, 7.67, 0.2, 0.33, 'crudo', true, 'Método AMS (tabla de alimentos base)'),
  ('9f51f3f7-8e87-5f24-887b-9747634859c9', 'Manzana', 'fruta', 100, 'g', 100, 52.0, 0.0, 14.0, 0.2, 2.67, 'crudo', true, 'Método AMS (tabla de alimentos base)'),
  ('f5966df4-c710-58c4-bf24-61adf5af9a1e', 'Papaya', 'fruta', 100, 'g', 100, 42.67, 0.67, 10.67, 0.27, 2.0, 'crudo', true, 'Método AMS (tabla de alimentos base)'),
  ('46bb927f-6d2b-54cf-8938-718442f479d7', 'Piña', 'fruta', 100, 'g', 100, 50.0, 0.5, 13.0, 0.1, 1.5, 'crudo', true, 'Método AMS (tabla de alimentos base)'),
  ('c0e5c422-a010-5ee8-8bc8-6a13558b546e', 'Mango', 'fruta', 100, 'g', 100, 60.0, 1.0, 15.0, 0.4, 1.5, 'crudo', true, 'Método AMS (tabla de alimentos base)'),
  ('73b85c67-bd9d-5760-906e-afdb1ee49d41', 'Vegetales cocidos mixtos', 'verdura', 100, 'g', 100, 35.0, 2.0, 7.0, 0.3, 3.0, 'cocido', true, 'Método AMS (tabla de alimentos base)'),
  ('7e13ec25-618a-5c38-a8a4-16490a4d1ce7', 'Ensalada (espinaca, lechuga, tomate, pepino)', 'verdura', 100, 'g', 100, 22.0, 1.67, 3.67, 0.3, 2.0, 'crudo', true, 'Método AMS (tabla de alimentos base)'),
  ('848e5296-e29c-58c0-abcc-9959d92090b7', 'Aguacate', 'grasa', 100, 'g', 100, 160.0, 2.0, 8.0, 14.6, 6.0, 'crudo', true, 'Método AMS (tabla de alimentos base)'),
  ('ca4c91cb-467c-518c-ac0b-e89681f38c09', 'Aceite de oliva', 'grasa', 100, 'g', 100, 880.0, 0.0, 0.0, 100.0, 0.0, 'crudo', true, 'Método AMS (tabla de alimentos base)'),
  ('dc672920-8339-5296-9ae6-23063a518d18', 'Mantequilla de maní', 'grasa', 100, 'g', 100, 586.67, 26.67, 20.0, 50.0, 6.67, 'crudo', true, 'Método AMS (tabla de alimentos base)'),
  ('c0f4f44e-7ea4-5edd-ab1e-cfebd2db1a3a', 'Chía', 'grasa', 100, 'g', 100, 490.0, 20.0, 40.0, 31.0, 30.0, 'crudo', true, 'Método AMS (tabla de alimentos base)'),
  ('6a84a819-a1e2-5cbe-938a-ee8118f21bfc', 'Miel', 'otro', 100, 'g', 100, 300.0, 0.0, 80.0, 0.0, 0.0, 'crudo', true, 'Método AMS (tabla de alimentos base)'),
  ('575d635c-4361-5a3f-8b60-f2392e587ce4', 'Muslo de pollo sin piel cocido', 'proteina', 100, 'g', 100, 179.0, 25.0, 0.0, 8.2, 0.0, 'cocido', true, 'Método AMS (tabla de alimentos base)'),
  ('f9d71e3f-fb0e-5dd4-99dc-6be418e1f505', 'Salmón cocido', 'proteina', 100, 'g', 100, 206.0, 22.0, 0.0, 12.0, 0.0, 'cocido', true, 'Método AMS (tabla de alimentos base)'),
  ('f2d703c5-3f8e-5b78-a86d-76a5e3b35f8e', 'Camarones cocidos', 'proteina', 100, 'g', 100, 99.0, 24.0, 0.0, 0.3, 0.0, 'cocido', true, 'Método AMS (tabla de alimentos base)'),
  ('9c665e91-c1ad-562a-851e-d9c84a3a68bc', 'Tofu firme', 'proteina', 100, 'g', 100, 144.0, 17.0, 3.0, 9.0, 2.0, 'crudo', true, 'Método AMS (tabla de alimentos base)'),
  ('9c27e2f7-89e1-5212-90d3-ea1487620030', 'Queso bajo en grasa', 'lacteo', 100, 'g', 100, 180.0, 23.33, 3.33, 8.0, 0.0, 'crudo', true, 'Método AMS (tabla de alimentos base)'),
  ('e18ba73d-f0b5-5189-af45-ef066b3ff8c2', 'Cottage 1 %', 'lacteo', 100, 'g', 100, 72.0, 12.0, 3.0, 1.0, 0.0, 'crudo', true, 'Método AMS (tabla de alimentos base)'),
  ('f810bde7-f97a-5929-a159-e734262c0635', 'Lentejas cocidas', 'legumbre', 100, 'g', 100, 116.0, 9.0, 20.0, 0.4, 8.0, 'cocido', true, 'Método AMS (tabla de alimentos base)'),
  ('747abcf9-4055-52f5-9617-8cf39cd8faa1', 'Garbanzos cocidos', 'legumbre', 100, 'g', 100, 164.0, 9.0, 27.0, 2.6, 8.0, 'cocido', true, 'Método AMS (tabla de alimentos base)'),
  ('05f97ad7-8de5-5d3b-b502-d78519ee0de7', 'Pasta cocida', 'carbohidrato', 100, 'g', 100, 158.0, 6.0, 31.0, 0.9, 2.0, 'cocido', true, 'Método AMS (tabla de alimentos base)'),
  ('4572225f-8682-5894-a616-f9a9cdf471dd', 'Granola', 'carbohidrato', 100, 'g', 100, 450.0, 10.0, 65.0, 16.0, 7.5, 'crudo', true, 'Método AMS (tabla de alimentos base)')
on conflict (id) do update set
  name = excluded.name,
  calories = excluded.calories,
  protein_g = excluded.protein_g,
  carbohydrate_g = excluded.carbohydrate_g,
  fat_g = excluded.fat_g,
  fiber_g = excluded.fiber_g,
  cooked_state = excluded.cooked_state;

-- Decisiones del generador (Guía §16.8): versión de reglas, plantilla y
-- validación. Null en las dietas que no salen del generador.
alter table public.diet_templates add column if not exists generation jsonb;
