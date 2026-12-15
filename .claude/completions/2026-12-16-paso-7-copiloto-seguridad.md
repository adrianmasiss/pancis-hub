# Paso 7 — Copiloto y seguridad (especificación §8 y §9)

Rama `paso-7`, sin unir a main. El arreglo del paso 6 («Cómo vas» reparte la
meta según los días planeados) es el commit d85b563.

## Qué se hizo

- **Validador único** `src/features/method/lib/hard-limits.ts` (§9.1):
  calorías mínimas, disponibilidad energética, ritmo de pérdida, elegibilidad
  del agresivo, grasa mínima, tope de proteína, días y volumen, suplementos
  (creatina, cafeína, vitamina D, magnesio; hormonas y fármacos siempre no).
  Lo usan targets, check-in (`proposeChange`), chat de la dieta
  (`checkPlan`), ajustes del día, `checkRoutine`, la generación de rutina,
  el chat de la rutina y el detector de pedidos.
- **Flujos 9.2**: S6 → modo sin números (layout `data-sin-numeros` + CSS;
  Hoy, Nutrición y Progreso) y sin déficit; S4/S5 → sin rutina hasta la
  aprobación médica, dieta prudente; S1/S2 → plan prudente con casillas de
  casos especiales (diabetes con hipoglucemiantes, hipertensión, riñón);
  menores sin déficit.
- **Pedidos peligrosos** `assistant/lib/dangerous.ts`, antes de la IA, en el
  copiloto y en los dos chats.
- **Citas** `assistant/lib/citations.ts`: solo del catálogo; las reglas del
  coach se atribuyen a Daniel Solís.
- **Herramientas**: `propose_routine_change`, `recalculate_plan`, `log_food`,
  `log_workout` (`server/tools/plan-tools.ts`), y el botón «Registrar».
- **Chat de la rutina** `/entrenamiento/chat`, migración
  `20261216000200_chat_de_la_rutina.sql` (más
  `20261216000100_registro_reglas_2026_12_16.sql`). Aplicadas solo en local.

## Pruebas

- Unitarias 1525/1525, tsc y eslint de `src` limpios.
- E2E completo: 43 pasaron, 1 saltada (Dietly, como antes).
- Nuevas: hard-limits (23), dangerous (10), citations (6), routine-edit (6),
  flujos-9-2 (8).

## Pendiente

- Producción: respaldo y las 2 migraciones, con el «sí» del dueño.
- El chat de la rutina no marca más de 3 series por ejercicio (regla de la
  lista, no límite duro) y la IA a veces nombra IDs de regla que no existen.
