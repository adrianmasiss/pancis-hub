# Paso 5 — motor de rutina (2026-12-14)

Rama `paso-5` (sin unir a main). Especificación §5 y §6.

## Qué quedó

- `src/features/method/lib/routine-engine.ts`: split 2–5, volumen, selección
  con semilla, prescripción en rangos, reparto en la semana.
- `src/features/method/lib/routine-actions.ts`: acciones §5.3 y familias.
- `src/features/method/lib/routine.ts`: `checkRoutine` con la lista 5.7
  completa; `weeklyPlan` con días reales, 5 días, deporte y pierna.
- `src/features/method/lib/progression.ts`: §5.6.
- `src/features/training/generate-actions.ts`: `runGeneration` usa el motor;
  la IA solo redacta (`training/lib/routine-writing.ts`), funciona sin clave.
- `src/features/training/catalog-cache.ts`: `loadEngineCatalog` (v2).
- Rangos en pantalla (`training-ui.tsx`: `rirTexto`, `descansoTexto`), en
  versiones y copias; editar a mano borra los rangos de esa fila.
- `reglas.json` 2026.12.14 + migración `20261214000100` (aplicada en local,
  NO en producción).

## Pruebas

- `routine-engine.test.ts` (§13.1, con las 1740 filas del catálogo v2 vía
  `catalog-fixture.test-helper.ts`), `routine-writing.test.ts`,
  `progression.test.ts`.
- Generación real en local con el demo: «Torso Pierna AMS», kb 2026.12.14,
  lista 5.7 sin fallos.

## Pendiente

- Producción: respaldo + migración del registro (esperando el «sí»).
- Lectura del catálogo de producción denegada: en local hay 926 nombres.

## Revisión del dueño

- Dificultad avanzada solo desde 2 años; banco en casa solo si está marcado;
  migración `20261214000200` (14 ejercicios con banco); aviso de volumen con
  opciones. Demo local restaurado (rutina de prueba, trabajo, inventario y
  respuestas de la prueba borrados; `answeredAt` al 2026-12-02).
