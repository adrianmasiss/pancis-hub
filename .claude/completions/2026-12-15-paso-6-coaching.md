# Paso 6 · Coaching continuo (especificación §7)

Rama `paso-6` (desde main `f7dfc91`). Sin unir a main.

## Qué cambió

- `method/lib/progression.ts`: `exerciseGoal` (meta por serie §7.1), `returnLoad`,
  `RIR_TAPS`, `suggestRaise`, `sessionSummaryNotes`; `nextTarget` usa el piso del RIR.
- `training/lib/session-goals.ts`: puente plan ↔ progresión (escritorio y teléfono).
- `training/queries.ts`: `overview.progression` (sesiones pasadas por ejercicio con RIR).
- Sesión: `live-session.tsx`, `training-today.tsx` (meta, RIR, resumen),
  `mobile/.../active-workout.tsx` y `summary.tsx`; `session-notes.tsx`.
- Inicio: `method/lib/home-cards.ts`, `coach-cards.ts`, `coach-cards-actions.ts`,
  `components/coach-cards.tsx`; en `app/(app)/page.tsx` y `home-view.tsx`.
- Check-in y ajustes: `adjust.ts` (reglas nuevas + `proposeChange`), `checkin.ts`,
  `checkin-actions.ts`, `weekly-checkin-card.tsx`.
- `reglas.json` 2026.12.15 (docs/contexto y copia) y migración del registro
  `20261215000100_registro_reglas_2026_12_15.sql` (aplicada solo en local).
- Decisiones en `docs/DECISIONS.md` (2026-12-15).

## Pruebas

- Unitarias nuevas: `progression.test.ts`, `adjust.test.ts` (paso 6),
  `home-cards.test.ts`. E2E nuevo: `e2e/coaching-sesion.spec.ts`.

## Pendiente

- Producción: la migración del registro espera el «sí» del dueño (con respaldo).
