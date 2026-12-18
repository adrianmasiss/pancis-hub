# 2026-12-17 — Mejoras del entrenamiento (rama `entreno-mejoras`)

Sin unir a main (lo decide el usuario). Migración aplicada en local y, el mismo día, en producción (ver ronda 2).

## Qué se hizo

1. **Navegación libre en la sesión** (`active-workout.tsx`): botón «Volver a…»,
   el anillo abre «Ejercicios de hoy» (imagen, estado y series hechas) para
   saltar a cualquiera; tocar un valor de una serie hecha la corrige
   (`updateSet`, solo con la sesión abierta, optimista); al terminar con
   pendientes, hoja «Te quedan ejercicios sin terminar» con «Ir» o
   «Terminar igual».
2. **Cambiar por otro músculo**: pestaña «Otro músculo» en «Cambiar solo hoy»
   y en la pantalla de reemplazo del editor. Grupos arriba (los bajos o sin
   cubrir con borde ámbar), solo ejercicios posibles con su equipo, y antes
   de confirmar la tabla de series por músculo antes/después con su meta y
   los avisos (queda bajo, tope prudente, sobre el rango, frecuencia).
3. **Preguntar**: en la sesión, en cada ejercicio de las listas de días, en
   la cabecera de la rutina activa y en cada rutina de «Rutinas». Abre el
   chat de esa rutina con el ejercicio como contexto y cuatro preguntas
   sugeridas; los cambios siguen el flujo de confirmación.
4. **Rutina armada a mano** (`?vista=rutinas&paso=manual`, entrada en el «+»
   de Rutinas y en el vacío de Hoy): nombre, días (2–5), ejercicios por día
   con imagen y prescripción del método, reordenar y quitar; guía en vivo
   (series por músculo contra la meta con su franja, énfasis, sin cubrir,
   minutos por día, lista 5.7, consejos RUT-*), y hoja final con la nota de
   responsabilidad. Origen `manual` («Creadas por ti»). La misma guía está
   en el editor completo de rutina.
5. **Imágenes y toques**: miniatura (`ExerciseThumb`) en sugerencias,
   alternativas, búsqueda, «Otro músculo», agregar ejercicio, lista de la
   sesión y filas del editor; opciones de 76 px de alto y botones chicos con
   toque de 44 px. La sesión abierta desde `/entrenamiento/sesion/[id]` en
   el teléfono ya recibe las imágenes (antes iba vacía).
6. **Imágenes de máquinas**: solo propuesta (abajo). Nada agregado.

## Migración

`supabase/migrations/20261218000100_rutina_manual.sql` — amplía la
restricción `workout_plans_origin_check` a `('coach','ia','manual')`. Local:
aplicada. Producción: **pendiente del «sí» del usuario**, con respaldo previo
(`respaldos/prod-antes-entreno-mejoras`).

## Defectos encontrados al probar (corregidos)

- `.m-delta` ya existía (pastilla de 30 px): la tabla se encimaba → `.m-vdelta`.
- El borrador numeraba días/posiciones desde 0; la base exige ≥ 1 → no
  guardaba («No se pudo guardar la rutina»).
- Con un día vacío se guardaba 1 día y el límite duro lo rechazaba → el
  botón pide «Agrega ejercicios en al menos 2 días».
- «Queda bajo» salía al agregar series a un músculo bajo → solo si baja.
- ✓ con «Falta…» con 2 días → la guía dice que con 2 días no se exige.
- Decimales con punto → coma (`es-CR`, como el resto).

## Verificación

- Unitarias 1683/1683 (12 de `routine-guide.test.ts`), tipos, lint de `src`
  y `e2e` limpio (los errores de `desing-reference/` y `output/` son de
  carpetas ignoradas).
- e2e nuevo `e2e/entreno-mejoras.spec.ts` (2 pruebas) y recorrido completo.

## Propuesta: imágenes de las 73 piezas de equipo (`catalogo_equipo.csv`)

- **A (recomendada): ilustraciones propias en SVG**, de línea, en el estilo
  de la app (una tinta, acento naranja). Sin licencia que cuidar ni marcas.
  Primero 6 de muestra para aprobar el estilo; luego el resto por familias
  (barras y discos, bancos, poleas, máquinas de torso, de pierna, cardio).
- **B: fotos con licencia libre** de Wikimedia Commons / Openverse, solo CC0
  o CC BY (CC BY-SA obliga a compartir igual), con autor, licencia y enlace
  guardados por imagen y una página de créditos. Estilos y fondos dispares,
  huecos (máquinas específicas) y riesgo de logos visibles: habría que
  revisar una por una.
- **No**: imágenes de marcas (Technogym, Life Fitness, etc.) ni de tiendas o
  sitios sin permiso.
