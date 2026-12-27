# Base de datos

## Objetivo

Migraciones reproducibles de Supabase/PostgreSQL con Row Level Security,
control por propietario y datos historicos seguros.

## Migraciones (supabase/migrations/)

1. `20260719120001_extensions_and_helpers.sql` — pgcrypto, `set_updated_at()`, `is_admin()`.
2. `20260719120002_profiles_identity.sql` — `profiles`, `dietary_preferences`, `nutrition_targets`, trigger `handle_new_user`.
3. `20260719120003_catalogs.sql` — `foods`, `food_portions`, `exercise_catalog`, `articles`, `article_references`.
4. `20260719120004_nutrition_domain.sql` — `meals`, `meal_items`, `recipes`, `recipe_ingredients`, `favorites`.
5. `20260719120005_training_domain.sql` — `workout_plans`, `workout_plan_days`, `workout_plan_exercises`, `workout_sessions`, `workout_sets`.
6. `20260719120006_progress_and_journal.sql` — `body_measurements`, `progress_photos`, `daily_checkins`, `recommendations`, `audit_logs`.
7. `20260719120007_storage_buckets.sql` — buckets privados y politicas de storage.
8. `20260719120008_grants.sql` — privilegios de tabla para `authenticated` y `service_role`.

Las migraciones posteriores están en la carpeta, en orden. La del paso 3,
`20261207000400_medida_cuello.sql`, agrega `body_measurements.neck_cm`
(20–70 cm, pregunta 19 de la especificación); la tabla conserva su RLS.
Los cuestionarios del paso 3 no cambian el esquema de `profiles`:
`method_profile` (jsonb) pasa al formato 2 al leerse (`upgradeMethodProfile`),
el inventario vive en `user_equipment_inventories` y cada confirmación deja
una versión en `questionnaire_responses`.

La del paso 4, `20261214000000_ajustes_del_dia.sql`, crea
`daily_target_adjustments`: lo que la persona marcó en «Hoy» para un día
(«Hice deporte extra»: `extra_met` + `extra_minutes` o `extra_watch_kcal`;
«Tomé alcohol»: `alcohol_g`). Una fila por usuario y fecha, RLS por dueño.
No toca `nutrition_targets`: las metas del día se calculan al leer
(`adjustedTargetsFor`). Si la tabla falta, las metas salen sin ajuste.

`20261216000200_chat_de_la_rutina.sql` (paso 7, especificación §8): el chat
de la rutina, con el mismo patrón que el de la dieta. `routine_proposals`
(operaciones de `lib/routine-edit.ts` en `ops`, estado abierta / confirmada /
descartada, `version_before` y `version_after` de `workout_plan_versions`
para deshacer, `applied` con el antes y el después, `origin` chat / copiloto /
recalculo) y `routine_chat_messages`. RLS por dueño en las dos. Solo tablas
nuevas. `20261216000100_registro_reglas_2026_12_16.sql` siembra las reglas
SEG-* nuevas y `ritmo_max_semanas_iniciales` en el registro.

`20261217000100_base_de_conocimiento.sql` (paso 8, especificación §2): la
base de conocimiento del método. `knowledge_versions` (una fila por huella de
los documentos, con su `kb_version`) y `knowledge_chunks` (fragmentos con
tema, tipo, crítica y una columna `search` tsvector generada en español sobre
`kb_plano()`, sin tildes, con índice GIN). Lectura para `authenticated`, sin
escritura directa: `kb_cargar(hash, version, chunks)` es `security definer`
y solo la ejecuta `service_role`; `kb_buscar(query, hash, topics, limit)`
devuelve claves y puntaje (`ts_rank_cd`, términos en OR, sin críticas). No
guarda datos de usuarios. Solo tablas y funciones nuevas.

`20261217000200_sodio_alimentos_metodo.sql` (paso 8): solo datos. Llena
`foods.sodium_mg` de los 40 alimentos del método con dato en USDA FoodData
Central (generada por `scripts/sodio-alimentos-metodo.mjs`, que también
escribe `src/features/method/sodio-alimentos.json`).

`20261217000300_poblacion_limitaciones.sql` (paso 8): solo datos. Llena
`research_sources.population` y `limitations` donde estaban vacías, con lo
que dice el resumen del artículo (generada por
`scripts/poblacion-limitaciones-migracion.mjs` desde
`scripts/datos/poblacion-limitaciones.json`). Nunca pisa un valor existente.

`20261218000100_rutina_manual.sql` — amplía la restricción
`workout_plans_origin_check` para aceptar `origin = 'manual'` (rutina armada
por la persona con la guía del método; queda bajo su responsabilidad). No
cambia la columna ni los datos; las filas existentes siguen siendo `coach` o
`ia`. La política RLS de `workout_plans` no cambia.

`20261227000100_travel_modes.sql` (Método AMS 2026.12.27, VIAJE-01) — tabla
nueva `travel_modes`: un viaje por fila con `starts_on`, `ends_on`
(`ends_on >= starts_on`; el tope de semanas lo valida el código con
`reglas.valores.viaje.semanas_max`), `equipment_preset`, `inventory`,
`travel_plan_id` (la rutina de viaje) y `previous_plan_id` (la que vuelve al
terminar; ambas `on delete set null`), `status` `activo`/`terminado`,
`ended_at` y `kb_version`. Índice único parcial: un solo viaje activo por
persona. RLS: cada quien ve, crea, cambia y borra solo lo suyo; al crear o
cambiar, las dos rutinas referidas tienen que ser suyas. La rutina de viaje
se guarda en `workout_plans` con `origin = 'ia'` y
`ai_inputs.engine.travel = true` (no toca `workout_plans_origin_check`).

Aplicar todo desde cero:

```bash
supabase db reset
```

Regenerar tipos TypeScript tras cambiar el esquema:

```bash
supabase gen types typescript --local > src/types/database.ts
```

## Convenciones

- UUID (`gen_random_uuid()`) como clave primaria; `profiles.id` es el id de `auth.users`.
- `created_at` y `updated_at` con trigger `set_updated_at` en todas las tablas mutables.
- Claves foraneas con comportamiento explicito: `cascade` en hijos puros,
  `restrict` desde registros historicos hacia catalogos, `set null` en referencias blandas.
- Enums como `text` + `CHECK`, espejados por enums Zod en `src/features/*/schemas.ts`.
- Indices en `user_id`, fechas, slugs y relaciones frecuentes.
- Soft delete (`deleted_at`) en `foods`, `recipes`, `workout_plans`, `articles`, `meals`.
- `nutrition_targets` nunca se borra: el activo anterior pasa a `superseded`
  (indice unico parcial garantiza un solo `active` por usuario).
- Snapshots de macros en `meal_items`: un cambio en el catalogo no altera comidas pasadas.

## Seguridad en dos capas

1. **GRANT**: `authenticated` tiene `select/insert/update/delete` sobre `public`;
   `anon` no tiene privilegios sobre datos.
2. **RLS habilitado en las 23 tablas**, con este patron:

| Tipo                                                       | Politica                                                                                                                       |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Personales (`profiles`, `meals`, `body_measurements`, ...) | `user_id = auth.uid()` en las 4 operaciones (en `profiles`, `id = auth.uid()`; sin DELETE en `profiles` y `nutrition_targets`) |
| Hijas sin `user_id` (`meal_items`, `workout_sets`, ...)    | `EXISTS` contra la tabla padre del propietario                                                                                 |
| `recipes`                                                  | propietario, o `visibility = 'public'` no borrada para lectura                                                                 |
| Catalogos (`foods`, `exercise_catalog`, `articles`, ...)   | solo SELECT para `authenticated`; escritura unicamente con service role                                                        |
| `recommendations`                                          | lectura/actualizacion del propietario; las inserta el sistema                                                                  |
| `audit_logs`                                               | sin politicas de usuario (solo service role)                                                                                   |

Ninguna politica consulta `profiles` (evita recursion); el rol admin futuro
se resuelve con `is_admin()` leyendo `app_metadata.role` del JWT.

## Storage

Buckets privados con limite de tamano y MIME:

- `progress-photos` (10 MB; jpeg, png, webp, heic)
- `inbody-files` (20 MB; pdf, jpeg, png, webp)

Convencion de ruta `user_id/archivo`: las politicas de `storage.objects`
comparan el primer segmento con `auth.uid()`. La lectura en la app usa URLs
firmadas de corta duracion.

## Seed (supabase/seed.sql)

Datos ficticios de desarrollo: usuario demo `demo@pancis.local` /
`demo12345` (solo stack local), 22 alimentos con porciones, 15 ejercicios,
2 articulos demostrativos con `Referencia pendiente de verificacion.`,
objetivos, mediciones, diario, rutina, sesion y comidas con snapshots.

Los valores nutricionales del seed son aproximados y estan marcados como
demostrativos (`source = 'Datos demostrativos'`, `verified = false`).
