# Generador de rutina (Guía §7) y «Solo hoy» en el chat del plan (§16.3/16.5)

Fecha: 2026-12-01

## Generador de rutina

- `src/features/method/lib/routine.ts` (+ `routine.test.ts`):
  - lesiones como código (§7.2): rodilla, hombro y espalda baja, con lo que se evita, lo que se limita y la regla de dolor;
  - `questionnaireDefaults` desde el perfil del método;
  - validador §7.4 `checkRoutine` (RUT-DIAS/FREC/REDUND/DURACION/COBERTURA/FULLBODY);
  - semana de pasos y cardio §7.5 `weeklyPlan` / `weeklyPlanText`.
- Reglas nuevas en `reglas.json`: RUT-*, RUT-LESION-01 (complemento) y RUT-CARDIO-01.
- `generate-actions.ts`:
  - carga el perfil del método y la fase activa;
  - quita del catálogo lo que carga la zona lesionada;
  - añade al brief las adaptaciones por lesión;
  - el validador del método entra al reintento;
  - el plan guarda nota de límite por ejercicio, «Tu semana (Método AMS)» y «Revisión del método»;
  - en déficit agresivo con R1/R2 explica R8.
- Cuestionario (escritorio y teléfono) prellenado: minutos, deporte, rezagado, equipo y molestias.
- Revisión del método visible:
  - escritorio: en «Análisis de la rutina»;
  - teléfono: en el editor de rutina, plegable, con «Tu semana».
  - El aviso viejo «Patrones sin cubrir» (por `movement_pattern`, vacío en muchos ejercicios) se oculta si la revisión AMS ve la cobertura completa.
- §7.3 (cambiar solo hoy con % de similitud): ya existía en `substitute-exercise.tsx` y `swap-sheet.tsx`.

### Bugs encontrados al probar

1. **PostgREST corta en 1000 filas.** El catálogo tiene 1791, así que el generador nunca veía los press, la prensa ni la sentadilla hack: la IA armaba pecho sólo con aperturas.
   - Nuevo `lib/all-rows.ts`.
   - Usado en el generador y en dos consultas de vocabulario de `queries.ts`.
2. **`pickCandidates` llenaba el cupo por músculo en orden alfabético.** Ahora reparte el cupo por turnos entre las funciones AMS de cada músculo.
3. **Duración estimada calibrada:** 30 s por serie + 5 min de aproximación. Antes daba ~73 min para sesiones de ~50.

Resultado medido (demo, rodilla, R2 4 días):
- los 5 puntos del método en verde;
- sin zancadas;
- prensa y extensión con nota de rango sin dolor.

## «Solo hoy» en el chat del plan

- La tarjeta tiene el segmento «Plan base | Solo hoy».
  - Columna `plan_proposals.scope`, que ya existía; no hubo migración.
- La IA devuelve `alcance` («hoy no tengo arroz» → hoy). Agregar siempre es base.
- «Solo hoy» escribe excepciones en `diet_item_day_swaps`, la misma tabla que «Cambiar solo hoy» y «Hoy no me lo comí»:
  - quitar → `omitted`;
  - gramos y reemplazar → sustituto.
  - Sin versión nueva; en «Hoy» la comida sale como «Ajustada hoy».
- Deshacer borra esas filas.
- Limitación: el «antes» de la tarjeta es el plan base; no suma sustituciones previas del mismo día.

## Verificado

- tsc, eslint y vitest: 959 tests pasan.
- `next build` compila.
- Capturas en escritorio y teléfono.
- Datos de prueba del demo limpiados (rutinas IA de prueba con `deleted_at`, mensajes y propuestas del chat).

## Riesgos atendidos (mismo día, después del despliegue)

- **Corte por tiempo**:
  - la página de entrenamiento heredaba `maxDuration = 120` del layout y el generador podía tardar 2 × 90 s;
  - ahora la página tiene `maxDuration = 300`;
  - el generador tiene un presupuesto de 240 s: el segundo intento solo corre si quedan al menos 60 s;
  - si el segundo intento falla, se usa el primero válido (`best`) en vez de devolver error.
- **Cuota de Gemini**: el segundo intento solo se gasta por fallas serias:
  - hallazgos graves;
  - RUT-REDUND-01 o RUT-COBERTURA-01.
  - Frecuencia y duración quedan anotadas en «Revisión del método». Medido: 1 llamada, 5 s.
- **Catálogo**: migración `20261201000400_catalogo_musculo_principal.sql`:
  - se corrigió el músculo principal de 27 ejercicios que contradecía su función AMS (lagartijas como glúteo, press de banca como tríceps, aducción en polea como cuádriceps…);
  - se corrigió la función de 2 ejercicios (inclinación lateral → core; elevación de pierna atrás de pie → glúteo).
