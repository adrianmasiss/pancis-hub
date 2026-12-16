# Paso 7 — Copiloto y seguridad (especificación §8 y §9)

Rama `paso-7`, unida a main (0db2ccc) el 2026-12-15, push y Vercel success.
El arreglo del paso 6 («Cómo vas» reparte la meta según los días planeados)
es el commit d85b563.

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
  `20261216000100_registro_reglas_2026_12_16.sql`). Aplicadas en producción
  con psql (transacción, ON_ERROR_STOP, fila en schema_migrations): 118
  reglas 2026.12.16 activas y las dos tablas con RLS. Respaldo previo:
  `respaldos/prod-antes-paso-7-20261215-180826.dump`.

## Segunda ronda (respuestas del dueño)

- Hipertensión: sodio con tope (`sodio_max_mg_dia_hipertension`, OMS 2012),
  aviso en Nutrición → Hoy; sin estimulantes; rutina permitida.
- Riñón: sin déficit, proteína de su médico (`renalProteinGKg`) o como mucho
  0,8 g/kg (KDOQI 2020); sin proteína en polvo ni creatina.
- Modo sin números: interruptor con confirmación suave en «Tu perfil del
  método»; medidas caseras de `food_portions` en vez de gramos.
- «Recalcular» la rutina: propuesta nueva del motor en el chat de la rutina.
- Aviso de más de 3 series por ejercicio; filtro de IDs de regla.
- Migración del registro regenerada (mismo archivo, aún no estaba en prod).

## Pruebas

- Unitarias 1533/1533 (ronda 2), tsc y eslint de `src` limpios.
- E2E completo: 43 pasaron, 1 saltada (Dietly, como antes).
- Nuevas: hard-limits (23), dangerous (10), citations (6), routine-edit (6),
  flujos-9-2 (8).

## Pendiente

- El generador de dieta no suma sodio (el catálogo del método no lo trae).
- Equivalencias de mano (palma, puño) con fuente, si el dueño las quiere en
  pantalla.
