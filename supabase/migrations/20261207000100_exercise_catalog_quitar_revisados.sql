-- Pancis Hub · exercise_catalog · quitar 51 ejercicios descartados en la revisión manual (dic 2026)
-- Copia de docs/contexto/02-biblioteca-ejercicios/20261207_exercise_catalog_quitar_revisados.sql
-- con una guarda agregada en el paso 2 (ver docs/DECISIONS.md, 2026-12-07):
-- la política de lectura de exercise_catalog oculta los borrados, así que una
-- rutina que todavía use uno de estos ejercicios se quedaría sin él. Si hay
-- alguno en una rutina no borrada, la migración se detiene y no cambia nada:
-- primero se reemplaza (scripts/sql/quitados-en-uso.sql lo lista).
-- El historial (workout_sets, sesiones) no se toca: es borrado suave.
BEGIN;

DO $$
DECLARE en_uso int;
BEGIN
  SELECT count(*) INTO en_uso
  FROM public.workout_plan_exercises wpe
  JOIN public.workout_plan_days d ON d.id = wpe.workout_plan_day_id
  JOIN public.workout_plans p ON p.id = d.workout_plan_id
  WHERE p.deleted_at IS NULL
    AND wpe.exercise_id IN (
  '048f75b4-5642-4bf6-a7b2-9606590784be',
  '09377458-5c8f-4f9f-a171-24f1f459d37b',
  '1002a144-0bea-4499-a6da-a419a538e6e4',
  '118fe687-6245-47da-b805-c55dfd81fa94',
  '11bab157-d31e-47b9-8c01-df5701ac66a6',
  '17b8e28c-96c6-4659-b860-3d2e6404f13c',
  '190e2877-d4ce-4806-8502-8f0f1813c63a',
  '2ad65927-e177-424a-ac39-e4642aa2d8a6',
  '2ae84e1a-30c6-4dbf-956f-4d3b3c79a1a9',
  '3062aeb1-0612-4ee6-935c-09fb3d2074eb',
  '326f12ac-96dc-419d-8493-5eb6663d57e2',
  '33fd9934-7d1b-4681-bad6-02a34963655e',
  '35a083e2-c3f0-4e03-8ca0-ff3203aa0a54',
  '40afbc65-7abb-403f-a311-75607825b1fb',
  '41c64dc4-6d9b-4390-a20c-815fc56117f6',
  '4f52b01e-cfff-4e92-94df-8143fd2751fb',
  '5c273ad0-4bbf-48f7-a18c-4999a5291f7c',
  '6138d551-0db6-4b8d-ae2c-9cb50af0a71a',
  '697b4d3b-2249-469b-a1a6-5ce6f521ea91',
  '6a97b5f6-176d-41a9-8c00-acfa2fcbb537',
  '709fb45d-76c4-4269-be22-4ae3462ff56d',
  '74c426c3-194b-4b0d-96cb-16fa0c0f87b2',
  '77d3e93e-1dcc-4a97-bb78-e48eaba14cc4',
  '872a6d61-bc64-4c66-ba3d-e2f183f511c5',
  '9538e398-f0de-4c11-8956-18340ea85a6d',
  '99eb24d0-07cf-4749-b3d8-b1ccae57b599',
  '9ef62cb0-0984-439e-8c01-9a5df60334f5',
  '9fbc98aa-fe0b-4c01-8a84-a3c72e9d0047',
  'a1d1c7fc-0eaf-4820-a7be-81c26048c444',
  'a89b961c-a8f4-4c4b-897c-ea3aeed47cfe',
  'a9cbc138-254f-4ccf-8b11-8acddf61c3ef',
  'b500cc1f-baca-4d79-b93c-9e01887bf49f',
  'b6159df1-3e68-4e47-b31c-1aab75c5fa30',
  'b7b6f199-5f78-43d5-9202-3d0d48386f89',
  'bb398050-66b0-4aef-acf7-76f338c57a93',
  'bf537b25-8630-4a2f-a253-3f847140117d',
  'c032a62c-29b6-49eb-ae25-711490b2857a',
  'c97bd5bd-da9a-467a-98ef-087d2856c9bc',
  'cda9b8ab-7b54-4faf-addc-7d344891b6d7',
  'ce0d4201-2031-47c4-88d9-e6aaf9824682',
  'db7b177c-517a-4dc2-a4aa-2a24b1be8a11',
  'dde53258-d609-402e-87e1-12e825670801',
  'dfe6b3d5-98b1-4659-a6e8-55363986519e',
  'e0a23137-74c4-41b7-8438-ebfdc3269fe3',
  'e2f36c3f-d284-489c-bfea-24c2b7814948',
  'e5e1d3a9-f65f-4cb1-86fa-e88ebe7f3c8c',
  'e96a15bb-6c76-4879-a7a3-c4db36ba6f94',
  'eee6d4c9-fbf1-405c-a95b-0774202ad473',
  'f08fb124-9389-4514-b8dd-26e2508ecfaa',
  'f31075ff-778c-48a2-8b77-d88cade167b5',
  'fa4acfb2-5990-498f-8794-f9b71abeace6'
    );
  IF en_uso > 0 THEN
    RAISE EXCEPTION 'Hay % ejercicios de rutinas que usan alguno de los 51 descartados. Reemplázalos antes (scripts/sql/quitados-en-uso.sql).', en_uso;
  END IF;
END $$;

UPDATE public.exercise_catalog SET deleted_at = now(), updated_at = now()
WHERE deleted_at IS NULL AND id IN (
  '048f75b4-5642-4bf6-a7b2-9606590784be',
  '09377458-5c8f-4f9f-a171-24f1f459d37b',
  '1002a144-0bea-4499-a6da-a419a538e6e4',
  '118fe687-6245-47da-b805-c55dfd81fa94',
  '11bab157-d31e-47b9-8c01-df5701ac66a6',
  '17b8e28c-96c6-4659-b860-3d2e6404f13c',
  '190e2877-d4ce-4806-8502-8f0f1813c63a',
  '2ad65927-e177-424a-ac39-e4642aa2d8a6',
  '2ae84e1a-30c6-4dbf-956f-4d3b3c79a1a9',
  '3062aeb1-0612-4ee6-935c-09fb3d2074eb',
  '326f12ac-96dc-419d-8493-5eb6663d57e2',
  '33fd9934-7d1b-4681-bad6-02a34963655e',
  '35a083e2-c3f0-4e03-8ca0-ff3203aa0a54',
  '40afbc65-7abb-403f-a311-75607825b1fb',
  '41c64dc4-6d9b-4390-a20c-815fc56117f6',
  '4f52b01e-cfff-4e92-94df-8143fd2751fb',
  '5c273ad0-4bbf-48f7-a18c-4999a5291f7c',
  '6138d551-0db6-4b8d-ae2c-9cb50af0a71a',
  '697b4d3b-2249-469b-a1a6-5ce6f521ea91',
  '6a97b5f6-176d-41a9-8c00-acfa2fcbb537',
  '709fb45d-76c4-4269-be22-4ae3462ff56d',
  '74c426c3-194b-4b0d-96cb-16fa0c0f87b2',
  '77d3e93e-1dcc-4a97-bb78-e48eaba14cc4',
  '872a6d61-bc64-4c66-ba3d-e2f183f511c5',
  '9538e398-f0de-4c11-8956-18340ea85a6d',
  '99eb24d0-07cf-4749-b3d8-b1ccae57b599',
  '9ef62cb0-0984-439e-8c01-9a5df60334f5',
  '9fbc98aa-fe0b-4c01-8a84-a3c72e9d0047',
  'a1d1c7fc-0eaf-4820-a7be-81c26048c444',
  'a89b961c-a8f4-4c4b-897c-ea3aeed47cfe',
  'a9cbc138-254f-4ccf-8b11-8acddf61c3ef',
  'b500cc1f-baca-4d79-b93c-9e01887bf49f',
  'b6159df1-3e68-4e47-b31c-1aab75c5fa30',
  'b7b6f199-5f78-43d5-9202-3d0d48386f89',
  'bb398050-66b0-4aef-acf7-76f338c57a93',
  'bf537b25-8630-4a2f-a253-3f847140117d',
  'c032a62c-29b6-49eb-ae25-711490b2857a',
  'c97bd5bd-da9a-467a-98ef-087d2856c9bc',
  'cda9b8ab-7b54-4faf-addc-7d344891b6d7',
  'ce0d4201-2031-47c4-88d9-e6aaf9824682',
  'db7b177c-517a-4dc2-a4aa-2a24b1be8a11',
  'dde53258-d609-402e-87e1-12e825670801',
  'dfe6b3d5-98b1-4659-a6e8-55363986519e',
  'e0a23137-74c4-41b7-8438-ebfdc3269fe3',
  'e2f36c3f-d284-489c-bfea-24c2b7814948',
  'e5e1d3a9-f65f-4cb1-86fa-e88ebe7f3c8c',
  'e96a15bb-6c76-4879-a7a3-c4db36ba6f94',
  'eee6d4c9-fbf1-405c-a95b-0774202ad473',
  'f08fb124-9389-4514-b8dd-26e2508ecfaa',
  'f31075ff-778c-48a2-8b77-d88cade167b5',
  'fa4acfb2-5990-498f-8794-f9b71abeace6'
);
-- Control: debe dar 51
-- SELECT count(*) FROM public.exercise_catalog WHERE id IN (...) AND deleted_at IS NOT NULL;
COMMIT;
