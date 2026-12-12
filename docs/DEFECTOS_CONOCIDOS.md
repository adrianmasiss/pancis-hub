# Defectos conocidos

Defectos detectados y todavía no corregidos. Cada uno indica cómo se
reproduce y por qué no se arregló en el momento, para que la decisión de
posponerlo sea explícita y no un olvido.

---

## D-001 · La biomecánica del catálogo se pierde en cada `supabase db reset`

**Detectado:** 2026-07-28, escribiendo el e2e de la Fase 1.
**Gravedad:** alta. Degradaba en silencio, que es lo peor que puede hacer.
**RESUELTO el 2026-07-30.** Ver "Solución aplicada" al final.

### Qué pasa

`supabase/migrations/20260723000002_exercise_biomechanics.sql` puebla las
columnas biomecánicas (`joints`, `resistance_profile`, `stability`,
`range_of_motion`, `technical_demand`, `systemic_fatigue`, `common_errors`,
`technique_cues`, ...) con sentencias `update ... where id = '...'`.

Pero las filas de `exercise_catalog` las crea `supabase/seed.sql`, y el seed
corre **después** de todas las migraciones. En una base recién reseteada la
migración actualiza cero filas, y después el seed inserta los ejercicios sin
ningún dato biomecánico.

Solo funcionó en la base original, donde las filas ya existían de un seed
anterior.

### Cómo reproducirlo

```
supabase db reset
docker exec supabase_db_pancis-hub psql -U postgres -d postgres \
  -Atc "select count(*) filter (where array_length(joints,1)>0), count(*) from public.exercise_catalog;"
```

Devuelve `0|15`. Debería devolver `15|15`.

### Por qué importa más de lo que parece

`rateExercise()` usa `DEFAULT_SCORE = 5` cuando el catálogo no trae el dato.
Así que el motor **no falla ni avisa**: sigue devolviendo valoraciones, todas
mediocres y todas iguales, con sus razones redactadas como si tuviera datos.
Es exactamente la falsa precisión que el producto se compromete a no tener.

También afecta a `07_TRAINING_BIOMECHANICS_ENGINE.md` y bloquea de hecho la
comparación de ejercicios, que es una de las cuatro funciones del MVP.

### Situación en producción

**Sin verificar.** `supabase db push` no ejecuta `seed.sql`, así que en
producción el catálogo pudo poblarse por otra vía y estar bien, o no existir.
Hay que comprobarlo antes de dar por bueno el motor biomecánico desplegado.

### Arreglo propuesto

Mover los datos biomecánicos a `seed.sql`, dentro del mismo `insert` que crea
los ejercicios, y dejar la migración solo con el `alter table`. Los datos de
catálogo semilla pertenecen al seed; la migración solo debería definir la
forma.

No se arregló en la Fase 1 por disciplina de alcance: esa fase era la
excepción diaria de entrenamiento y las alergias duras. Entra como primera
tarea de la fase que toque el catálogo de ejercicios (Fase 6, regiones
musculares), o antes si se confirma que producción también está afectada.

### Solución aplicada (2026-07-30)

Las sentencias `update` se replicaron en `supabase/seed.sql`, justo después
del `insert` que crea los ejercicios. Así el seed deja la base correcta por sí
mismo.

**La migración se conserva intacta**, porque es la que arregló las bases que
ya existían, incluida producción. A partir de ahora `seed.sql` es el sitio
donde se editan estos valores.

**Verificado con un `supabase db reset` real:**

```
antes:   0 de 15 ejercicios con biomecánica
después: 15 de 15
```

Y la suite completa de 18 pruebas e2e pasa sobre una base reseteada desde
cero, cosa que antes era imposible.

**Nota relacionada:** las imágenes de ejercicios también desaparecen en un
reset, pero eso no es un defecto: es un paso de puesta a punto documentado
(`npm run import:exercise-images`), que descarga de una fuente externa y no
puede vivir en el seed.

**Lo que este arreglo NO resuelve:** los valores siguen sin procedencia. Ver
`docs/contexto/03-investigacion/claims/BIO-002-valores-del-catalogo.md`. Ahora son
reproducibles, que no es lo mismo que ser correctos.

---

## D-002 · `nutrition-targets.ts` fija constantes sin fuente

**Detectado:** 2026-07-27, en la auditoría.
**Gravedad:** alta, pero ya planificada.
**RESUELTO el 2026-08-10**, en dos tiempos. Ver "Solución aplicada" al final.

`PROTEIN_G_PER_KG = 1.8`, `MIN_FAT_G_PER_KG = 0.8`,
`FIBER_G_PER_1000_KCAL = 14`, `WATER_ML_PER_KG = 35` y los factores de
actividad viven como constantes en el código, sin `research_sources` detrás.
Contradice el principio "ningún número mágico sin fuente".

Además, `calculateInitialTargets` solo se invoca en el onboarding: los
objetivos no se recalculan al cambiar peso u objetivo.

**Arreglo:** Fases 2 y 3 del plan (auditoría de julio, R2.3, en el historial de git; hoy lo cubren los pasos de `PROMPTS_IMPLEMENTACION.md`).

### Solución aplicada

**Primera mitad, fase 3 (2026-08-04).** Las constantes salen de
`formula_versions`, con su `research_sources` detrás, y se INYECTAN en
`calculateInitialTargets` en vez de leerse dentro (la función corre también
en el cliente, para la vista previa del onboarding). `DEFAULT_FORMULAS`
queda como respaldo si la base no responde, que es RF-015.

**Segunda mitad, 2026-08-10.** El recálculo. La fase 3 la dio por hecha y no
lo estaba: `calculateInitialTargets` seguía invocándose solo en el
onboarding.

- `src/features/onboarding/lib/target-drift.ts` compara el objetivo activo
  con el que saldría hoy y decide si la diferencia supera el ruido del
  método (3 % de las calorías con piso de 60 kcal, o 5 g de proteína).
- `src/features/settings/target-recalculation.ts` arma la propuesta en el
  servidor; `target-actions.ts` la aplica **solo tras confirmación**,
  archivando la versión anterior y registrando en `audit_logs`.
- El aviso aparece en Configuración y, en una línea, junto a la cifra del
  dashboard.
- Objetivo y actividad ya se pueden cambiar después del onboarding
  (`GoalSettingsForm`). Antes quedaban fijos para siempre.
- Migración `20260805000000_target_calculation_inputs.sql`: se guarda con
  qué datos se calculó cada objetivo, para poder explicar el aviso.

**Efecto colateral del que conviene acordarse:** probándolo en la app a las
23:00 hora de Costa Rica, `effective_from` quedó fechado el día siguiente.
`toISOString().slice(0, 10)` otra vez. `todayInTimezone` vive ahora en
`src/lib/dates.ts` y la usan el recálculo, el onboarding, el dashboard y el
asistente.

---

## D-003 · El escáner de código de barras no funciona en Safari ni iPhone

**Detectado:** antes de esta auditoría.
**Gravedad:** media.
**RESUELTO el 2026-07-31.**

### Qué pasaba

El escáner usaba `BarcodeDetector`, la API nativa del navegador. Safari e iOS
no la implementan, así que el botón abría la cámara y no leía nunca nada.

### Solución aplicada

Se añadió `barcode-detector@3.2.1` (MIT), que **no es una librería paralela
sino un polyfill de la misma API** sobre ZXing compilado a WebAssembly. Por eso
el resto del componente no cambió: sea nativo o polyfill, se usa igual.

Decisiones de implementación:

- **Carga bajo demanda.** El `import()` dinámico ocurre al abrir el escáner, no
  al montar el componente. En Chrome y Android, que traen la API nativa, no se
  descarga nada. Verificado en el build: el polyfill queda en chunks de 24 a
  44 KB separados del bundle principal.
- **La entrada manual del código no se tocó.** No es redundante: si el polyfill
  no carga por falta de red o WebAssembly bloqueado, es lo único que queda.
- **`supportsCamera` pasó a `useSyncExternalStore`** para que el servidor
  devuelva `false` sin provocar desajuste de hidratación.

### Pendiente

**Verificación en un iPhone real.** Ni las pruebas unitarias ni Playwright con
Chromium pueden comprobar esto: hace falta abrir el escáner en Safari con un
producto delante.

---

## D-004 · La Academia tiene contenido de demostración

**Detectado:** antes de esta auditoría.
**Gravedad:** media, y se convierte en alta si se presenta como evidencia.

`articles` trae un solo bloque de siembra y `article_references` tiene columna
`doi` pero no hay biblioteca científica detrás. No debe presentarse como
respaldo de nada hasta la Fase 8.

### Decisión (2026-07-31)

**Se pospone a propósito hasta que las fuentes estén listas y confirmadas.**
Decisión del usuario, y es la correcta: llenar la Academia antes de tener el
modelo de datos de evidencia detrás produciría exactamente el problema que la
Fase 2 acaba de desmontar, contenido que parece respaldado y no lo está.

**Exposición actual: baja.** La Academia está suspendida de la navegación
desde el repliegue a cuatro pantallas, así que hoy no la ve nadie salvo quien
escriba la URL a mano.

Se retoma en la Fase 8, junto con `evidence_documents` y `evidence_claims`.

---

## D-005 · El registro antiguo dice «Sedentaria» y usa 1,2

**Detectado:** 2026-12-07, en el paso 2.
**Gravedad:** media. **Se resuelve en el paso 4** (unificar los motores de nutrición).

El onboarding y los ajustes de julio todavía ofrecen el nivel `sedentario`
(etiqueta «Sedentaria», `src/i18n/es-419.ts:275`) y lo convierten en un factor
de 1,2 (`src/features/onboarding/lib/nutrition-targets.ts:114`). La decisión 4
del 2026-12-07 dice que el factor mínimo es 1,4, llamado «ligero», con
recalibración a las 2–3 semanas (CALC-FACTOR-01, `reglas.json`). El motor del
método (`src/features/method/lib/targets.ts`) ya lo cumple; el antiguo no.

También aparece en `src/features/onboarding/components/steps/activity-step.tsx:73`,
`src/features/settings/components/goal-settings-form.tsx:71`,
`src/mobile/screens/profile/edit-profile.tsx:69` y los esquemas de
`onboarding` y `settings`.

**Por qué no se arregló en el paso 2:** cambiarlo aquí solo movería el número
en un motor que el paso 4 reemplaza; hacerlo dos veces arriesga cambiar
objetivos de usuarios sin el antes y después que exige AGENTS.md.

## D-006 · Excepción de proteína con mucha grasa, pendiente del paso 4

**Detectado:** 2026-12-07, en el paso 2.
**Gravedad:** media. **Se resuelve en el paso 4.**

Desde el paso 2, el déficit moderado usa 2,0 g/kg para todos (NUT-PROT-01,
confirmado por el usuario). La especificación (§4.3) tiene una excepción que
el motor todavía no aplica: con mucha grasa (hombres >30 %, mujeres >38 %;
`proteina_grasa_alta_pct`) la proteína se calcula sobre el peso meta o a
2,2 g/kg de masa magra (`proteina_grasa_alta_g_kg_masa_magra`). Hoy esa persona
recibe 2,0 g/kg de su peso total, que sobreestima. Los valores ya están en
`reglas.json`; falta el código y su prueba.

---

## Defectos encontrados al poner al día el e2e (2026-12-11, rama arreglo-e2e)

Ninguno se arregló: la tarea era actualizar las pruebas sin tocar la app. Cada
uno tiene su prueba en `e2e/defectos-conocidos.spec.ts`, que afirma el
comportamiento correcto. Los deterministas (01, 03, 05) van con `test.fail()`: hoy fallan
«como se espera», y cuando se arreglen Playwright avisará «pasó
inesperadamente» (ahí se quita el `test.fail()`). Los intermitentes (02, 04, 06) van con
`test.fixme()`, que no corre y deja los pasos escritos.

## D-E2E-01 · Buscar texto en la biblioteca rompe la sección

**Gravedad:** alta. Toda búsqueda con texto en `/nutricion/alimentos` muestra
«Algo salió mal».

`normalizeOffProduct` (`src/lib/food-providers/open-food-facts.ts:175`) hace
`product.categories?.trim()`, pero Open Food Facts devuelve a veces
`categories` como algo que no es texto. El `TypeError` sube por
`searchFoods` → `external-queries.ts:121` y tumba la página entera, no solo
los resultados de OFF. Lo mismo ya se resolvió para `brands`, que sí revisa
`Array.isArray`.

**Reproducir:** `/nutricion/alimentos?q=avena&vista=todos`.
**Prueba:** `D-E2E-01` (`test.fail`). El recorrido llega a la avena por su
grupo (`?grupo=carbohidrato&vista=todos`) para no depender de la búsqueda.

## D-E2E-02 · «Slot failed» al renderizar /nutricion

**Gravedad:** media-alta. En el servidor falla con «Slot failed to slot onto
its children. Expected a single React element child or `Slottable`.» Casi
siempre React se recupera renderizando en el cliente; una vez en el recorrido
quedó la pantalla «Algo salió mal».

**Receta mínima encontrada** (usuaria limpia con meta y la dieta de prueba):
una sustitución «solo hoy» del alimento del plan **y** tres comidas sueltas el
mismo día (almuerzo sin nombre ni hora, «Cena tardía» 20:30 y «Desayuno
temprano» 07:15). Sin la sustitución no falla; con la sustitución y dos de esas
comidas tampoco. No es solo cuestión de cuántas filas hay: la cuenta explora,
con un plan de varias comidas, una sustitución y cuatro comidas sueltas, no
falla. La causa está en algún `asChild` de las filas de comidas (candidatos:
`meal-card.tsx`, `meal-compare-sheet.tsx`, `recipe-swap-sheet.tsx`,
`nutrition-actions-menu.tsx`); queda para quien lo arregle.

Es intermitente: con esa receta falló en tres corridas sueltas seguidas y
pasó dentro del recorrido completo.

**Prueba:** `D-E2E-02` (`test.fixme`, con la receta completa: cambiar a
`test` para probarla). En el recorrido, «horarios» registra en
el día anterior y la avena corregida hace dos días, para no juntar esa
combinación.

## D-E2E-03 · «Agregar comida» muestra las kcal del catálogo, no la corrección propia

**Gravedad:** media. La usuaria corrige la avena a 377 kcal; al registrarla se
guardan 377 (correcto), pero la lista de resultados del diálogo sigue diciendo
«Avena en hojuelas 389 kcal/100 g». Muestra un número y registra otro.

De paso: con «avena» los primeros resultados son batidos de marca y la avena
base no sale arriba; con «avena en hojuelas» sí. Es calidad de búsqueda, no un
error, pero se nota.

**Prueba:** `D-E2E-03` (`test.fail`).

## D-E2E-04 · Mediciones del mismo día sin orden estable

**Gravedad:** media. `getProgressData` (`src/features/progress/queries.ts:178`)
ordena por `measured_at`, que es una fecha sin hora, sin desempate; y
`buildCompositionReport` (`lib/composition.ts:193`) reordena por fecha. Con
varias mediciones el mismo día, cuál es la «actual» y cuál la «anterior»
depende de cómo devuelva Postgres los empates.

Visto en el recorrido: un peso suelto de 67.8 kg y dos InBody (24 % y 20 %) el
mismo día; «Cambio desde tu medición anterior» mostró «Peso 67.8 kg → 80 kg»
en vez de la grasa 24 % → 20 %. Sembrando las mismas filas en una usuaria
limpia sale bien, así que no es determinista. El arreglo obvio es desempatar por
`created_at`.

**Prueba:** `D-E2E-04` (`test.fixme`, descrita). La prueba de composición del
recorrido usa una usuaria propia y fechas distintas.

## D-E2E-05 · La sustitución «solo hoy» no queda en el historial

**Gravedad:** media. `/historial` dice «Todo cambio queda registrado con lo que
había antes, lo que quedó después y por qué», y DECISIONS (2026-07-21) incluye
la sustitución de alimento. `swapDietItemForDay`
(`src/features/nutrition/day-swap-actions.ts`) no llama a `recordChange`; la
sustitución en una comida registrada (`swap-actions.ts:271`) sí. Hoy la
sustitución que más se usa, la del plan «solo hoy», no deja rastro.

**Prueba:** `D-E2E-05` (`test.fail`). El recorrido comprueba el historial con
la corrección del alimento.

## D-E2E-06 · Escape en «Agregar alimento» a veces cierra también el comparador

**Gravedad:** baja. Nutrición → Intercambiar → «Agregar alimento» → Escape:
debería quedar abierto «Comparar alimentos», y a veces (2 de 4 intentos
al reproducirlo) se cierran los dos y se pierde lo elegido. Con el botón «Cerrar» no pasa.

**Prueba:** `D-E2E-06` (`test.fixme`, descrita). `alternative-explorer` cierra
con el botón.

### Lo que no es defecto de la app

- **Dietly caído.** `api.getdietly.com` responde 525 (error de certificado de
  su lado). La app lo maneja bien: no muestra fichas de Dietly. La prueba
  «Dietly importa…» de `food-library` se salta con el motivo mientras no
  responda. Cuando vuelva, revisar que la ficha «Papaya» de Dietly no se
  funda con la «Papaya» de la tabla base del método.
- **La tarjeta de comparar se desplaza por dentro.** Desde octubre
  `.focus-card-scroll` tiene `overflow-y: auto` en todos los anchos; la prueba
  «cards compactas sin scroll» suponía lo contrario. Si se quiere volver a una
  tarjeta que quepa sin desplazarse, es una decisión de diseño.
