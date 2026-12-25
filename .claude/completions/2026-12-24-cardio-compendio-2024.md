# 2026-12-24 · Registro de cardio con el Compendio 2024

Rama `cardio-compendio-2024` (sin unir a main).

- `valores.cardio_registro` en `docs/contexto/01-metodo-y-ia/reglas.json`
  (versión 2026.12.24.1), copiado con `npm run metodo`. Cada nivel: código,
  MET, descripción en inglés tal cual, detalle en español y fecha de
  verificación. Fuente: Herrmann 2024 (PMID 38242596).
- `src/features/cardio/lib/met.ts` lee de reglas.json; solo guarda nombres y
  orden. Los ids no cambian («caminadora_inclinada» se llama ahora «Caminata
  en subida»).
- La tarjeta cita «Compendio de Actividades Físicas 2024, código …».
- El historial no se recalcula: `cardio_sessions` guarda met, weight_kg y
  kcal, y la vista lee kcal. Lo cubre `e2e/cardio-compendio-2024.spec.ts`.
- Migración `20261224183540_registro_reglas_2026_12_24_1.sql`: solo el
  registro de reglas. Probada en local; en producción espera el «sí», con
  respaldo primero.

## Ronda 2 (mismo día)

- Migración del registro en producción: respaldo
  `respaldos/prod-antes-cardio-20261224-191335.dump`, transacción con
  `ON_ERROR_STOP`, fila en `schema_migrations`; 143 reglas activas
  2026.12.24.1; cardio de producción sin cambios.
- `latestWeightKg` desempata las mediciones del mismo día por `created_at` e
  `id`. El e2e cubre: sin peso → 70 kg con aviso; con peso → el más reciente.
- `META_SEMANAL` → D-CARDIO-01 en `docs/DEFECTOS_CONOCIDOS.md`.
