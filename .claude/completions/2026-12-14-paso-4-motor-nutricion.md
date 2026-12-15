# Paso 4 · Motor de nutrición (rama `paso-4`)

Especificación §4 y guarda de calorías de la §9.1 en código determinista.
Detalle de las decisiones en `docs/DECISIONS.md` (2026-12-14).

## Archivos

- Nuevos en `src/features/method/lib/`: `energy.ts` (basal, edad, tipos,
  `normalizeActivityLevel`), `energy-availability.ts` (SEG-DE-01, MET),
  `recalibration.ts` (CALC-RECAL-01), `day-adjustments.ts` (§4.6), con sus
  pruebas.
- `targets.ts` extendido: umbrales de mujeres, BIA-01 para todos, factor
  1,4/1,55/1,7/1,8, tope de déficit (25 % y 1 %/semana), piso por sexo,
  disponibilidad energética con subida visible, proteína por masa magra con
  mucha grasa y topes, grasa 20–35 %, fibra mínima, 0,25 g/kg por comida,
  agua con entreno, recalibración, `warnings` y `safety`.
- `diet.ts`: tolerancias §4.5 y recorte tras redondear porciones.
- `plan-edit.ts`, `plan-chat-actions.ts`, `checkin-actions.ts`: piso por sexo.
- UI: `method-warnings.tsx` en el generador de dieta y en la propuesta de
  recálculo; «Sedentaria» fuera de Configuración y del perfil del teléfono;
  pregunta opcional de grasa en el cuestionario de dieta.
- Retirados: `onboarding/lib/nutrition-targets.ts`,
  `onboarding/formula-queries.ts`, `onboarding/lib/energy-availability.ts`
  (y sus pruebas, trasladadas).

## Ronda 2 (respuestas del dueño)

- Tarjeta «Ajustes de hoy» (`method/components/day-adjustment-card.tsx`) en
  Hoy de computadora y teléfono; acciones en `method/day-adjustment-actions.ts`;
  lectura en `method/day-adjustment.ts`, aplicada en `getDayPlan` y
  `getDashboardData`.
- Preguntas opcionales: peso meta, duración del deporte, gasto del reloj.
- Proteína con mucha grasa: el mayor entre peso meta y masa magra.
- Aviso de disponibilidad energética: «medida de prudencia», «mujeres
  deportistas».
- e2e nuevo: `e2e/ajustes-del-dia.spec.ts`.

## Migración

`20261214000000_ajustes_del_dia.sql` (tabla `daily_target_adjustments`, RLS
por dueño). Aplicada en local; **producción espera el «sí» del dueño** y un
respaldo. `reglas.json` no cambió.
