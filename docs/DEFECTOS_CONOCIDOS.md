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
**Gravedad:** media. **RESUELTO el 2026-12-14 (rama `paso-4`).**

**Solución aplicada:** se retiró el motor de julio (`nutrition-targets.ts`,
con su 1,2). «Sedentaria» salió de Configuración y del perfil del teléfono y
del esquema `goalSettingsSchema`; el valor `sedentario` que ya esté guardado
se lee como «ligero» (`normalizeActivityLevel` en `method/lib/energy.ts`). La
columna y su `check` no se tocaron (no se modifican columnas existentes). El
factor lo decide `activityFactor` en `targets.ts`: el mínimo es 1,4 «ligero».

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
**Gravedad:** media. **RESUELTO el 2026-12-14 (rama `paso-4`).**

**Solución aplicada:** con más de `proteina_grasa_alta_pct` (H 30 %, M 38 %)
la proteína es 2,2 g por kg de masa magra (de su % de grasa registrado); el
peso meta no se pregunta todavía, así que no se usa. Además se aplica el tope
de la §9.1 (3,1 g/kg de masa magra). Pruebas en `targets.test.ts`
(«§4.3 · proteína»).

Desde el paso 2, el déficit moderado usa 2,0 g/kg para todos (NUT-PROT-01,
confirmado por el usuario). La especificación (§4.3) tiene una excepción que
el motor todavía no aplica: con mucha grasa (hombres >30 %, mujeres >38 %;
`proteina_grasa_alta_pct`) la proteína se calcula sobre el peso meta o a
2,2 g/kg de masa magra (`proteina_grasa_alta_g_kg_masa_magra`). Hoy esa persona
recibe 2,0 g/kg de su peso total, que sobreestima. Los valores ya están en
`reglas.json`; falta el código y su prueba.

---

## Defectos encontrados al poner al día el e2e (2026-12-11, rama arreglo-e2e)

**LOS SEIS RESUELTOS el 2026-12-12** (rama `arreglo-defectos`). Cada uno tiene
su prueba en `e2e/defectos-conocidos.spec.ts`, que ya corre sin `test.fail()`
ni `test.fixme()`: primero se vio fallar y después pasar. Los rodeos del
recorrido (`flujo-minimo`, `alternative-explorer`) se quitaron. Abajo, en
cada uno, «Solución aplicada».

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
**Prueba:** `D-E2E-01`.

**Solución aplicada (2026-12-12).** Comprobado contra la API real: el buscador
nuevo (search-a-licious) manda `categories` y `brands` como **listas**, y
`categories` con etiquetas (`en:oat-based-drinks`), mientras `categories_tags`
llega vacío; la API de producto los manda como texto con comas.
`open-food-facts.ts` lee ahora cada campo con `text()`/`tags()`, que aceptan
texto, número o lista; las etiquetas se pasan a palabras para el clasificador
y también deciden si es bebida (100 ml). `normalizeOffProduct` ya no lanza: un
producto raro se descarta, no tumba la lista. Y `searchExternalFoods` trata a
un proveedor que lanza como caído: la búsqueda local nunca depende del formato
de una API ajena. Pruebas unitarias con el formato real.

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

**Prueba:** `D-E2E-02`. El recorrido vuelve a registrar «horarios» y la avena
corregida hoy, y comprueba que no aparece «Slot failed».

**Causa (2026-12-12).** No eran las filas de comidas sino el selector de fecha
(`components/shared/date-selector.tsx`): un componente de servidor que le pasa
un `<Link>` a `Button asChild`, que es de cliente. React Flight puede mandar
ese hijo en un trozo aparte del streaming, y llega como `react.lazy`; según
cómo se parta el payload —por eso dependía de cuánto contenido había— llega
como un lazy que apunta a **otro** lazy. `@radix-ui/react-slot` 1.3.0
desenvuelve un solo nivel, no ve un elemento y lanza. Se comprobó registrando
el hijo en el servidor: en las corridas que fallaban era `lazy → lazy → Link`.

**Solución aplicada.** `components/ui/slot-child.ts` (`resolveSlotChild`)
desenvuelve todos los niveles con `use` antes de entregar el hijo al `Slot`;
lo usan `Button` y `Badge`, así que cubre cualquier `asChild` con hijos del
servidor, no solo este. Antes falló en la mayoría de las corridas; después,
6 de 6 verdes.

## D-E2E-03 · «Agregar comida» muestra las kcal del catálogo, no la corrección propia

**Gravedad:** media. La usuaria corrige la avena a 377 kcal; al registrarla se
guardan 377 (correcto), pero la lista de resultados del diálogo sigue diciendo
«Avena en hojuelas 389 kcal/100 g». Muestra un número y registra otro.

De paso: con «avena» los primeros resultados son batidos de marca y la avena
base no sale arriba; con «avena en hojuelas» sí. Es calidad de búsqueda, no un
error, pero se nota.

**Prueba:** `D-E2E-03`.

**Solución aplicada (2026-12-12).** `searchFoods` (`nutrition/actions.ts`)
aplica la corrección de la usuaria con el mismo `applyCorrection` que usa
`insertMealItem` al registrar. Lo usan también el selector de alimentos, la
despensa, los ingredientes de recetas y comparar en el teléfono: todos ven
ahora lo que se registra. El recorrido comprueba «377 kcal» en la lista antes
de registrar.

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

**Prueba:** `D-E2E-04`, ahora determinista: inserta tres mediciones del mismo
día en orden contrario a su hora de registro.

**Solución aplicada (2026-12-12).** La consulta ordena por `measured_at`,
`created_at` e `id` (descendente); `MeasurementView` trae `recordedAt`, y
`buildCompositionReport`, `compositionSeries` y la serie de peso ordenan con
`oldestFirst` (fecha y luego hora de registro). Ojo: el orden estable de
`sort` con la lista descendente hacía que, en empates, el «último peso» fuera
el primero registrado del día; también quedó corregido. La prueba de
composición del recorrido vuelve a usar la usuaria principal, con su peso
suelto y las dos InBody el mismo día. Sin migración: `created_at` ya existía.

## D-E2E-05 · La sustitución «solo hoy» no queda en el historial

**Gravedad:** media. `/historial` dice «Todo cambio queda registrado con lo que
había antes, lo que quedó después y por qué», y DECISIONS (2026-07-21) incluye
la sustitución de alimento. `swapDietItemForDay`
(`src/features/nutrition/day-swap-actions.ts`) no llama a `recordChange`; la
sustitución en una comida registrada (`swap-actions.ts:271`) sí. Hoy la
sustitución que más se usa, la del plan «solo hoy», no deja rastro.

**Prueba:** `D-E2E-05`.

**Solución aplicada (2026-12-12).** `swapDietItemForDay` registra
`alimento_sustituido_por_dia` («Alimento sustituido solo por un día») con lo
que había antes (la sustitución previa de ese día o el alimento del plan), lo
que quedó y el motivo. La columna `action` no tiene restricción en la base:
sin migración. Deshacer y omitir «solo hoy» siguen sin registrarse; no
formaban parte del defecto.

## D-E2E-06 · Escape en «Agregar alimento» a veces cierra también el comparador

**Gravedad:** baja. Nutrición → Intercambiar → «Agregar alimento» → Escape:
debería quedar abierto «Comparar alimentos», y a veces (2 de 4 intentos
al reproducirlo) se cierran los dos y se pierde lo elegido. Con el botón «Cerrar» no pasa.

**Prueba:** `D-E2E-06`: abre y cierra con Escape cuatro veces seguidas.

**Causa (2026-12-12).** `@radix-ui/react-dismissable-layer` 1.1.15 decide al
renderizar qué capa es la más alta y solo entonces engancha o suelta su oyente
de Escape. Recién abierta la tarjeta de arriba hay un instante en que el
oyente activo sigue siendo el del comparador: Escape lo cerraba, y con él la de
arriba, que vive dentro. El `stopPropagation` de `food-form-dialog.tsx` no
servía: los dos oyentes están en `document`. Comprobado: con una espera de
300 ms antes de Escape pasaba incluso sin arreglo.

**Solución aplicada.** En `FocusCardContent`: una tarjeta ignora el Escape que
nace fuera de ella (el foco está atrapado en la de arriba) y atiende el que
nace dentro por `onKeyDown`, que no depende de cuándo Radix engancha sus
oyentes. Se quitó el `stopPropagation`. Los diálogos que no son `FocusCard`
(`components/ui/dialog.tsx`, `sheet.tsx`) siguen con el comportamiento de
Radix; no se vio el problema en ellos, pero en teoría podría darse si se
anidan.

## D-E2E-07 · Tras entrar, la página aparece dos veces por un instante

**Detectado:** 2026-12-12, corriendo el recorrido de la rama `arreglo-defectos`.
**Gravedad:** baja para la persona (dura un instante y no se ve doble), pero
vuelve **intermitente el recorrido e2e**. **RESUELTO el 2026-12-14** (rama
`arreglo-e2e-07`). Ver «Causa y solución» al final.

Justo después de iniciar sesión, al abrir otra página, por un instante el DOM
tiene dos copias del contenido: la del servidor (ids `_R_…`) y la que React
vuelve a renderizar en el cliente (`_r_…`). Una prueba que busca un elemento
en ese momento choca con el modo estricto de Playwright («resolved to 2
elements»). Se vio en `/configuracion` (selector «Objetivo»), en `/progreso`
(«Horas de sueño») y en `/nutricion` («0 de 5 completadas»).

**Es previo a la rama:** midiendo 20 cargas de `/configuracion` con la
secuencia de la prueba (entrar y, al llegar a «/», ir a la página) sobre el
build de producción, salió en 5 de 20 con el código de `main` y en 2 de 20
con la rama. Cargando la página sin el inicio de sesión inmediato no sale
(0 de 10). Además, incluso sin duplicado, `/configuracion` siempre termina
con ids de cliente: React no conserva lo hidratado y vuelve a renderizar esa
parte.

**Por qué no se arregló:** no es ninguno de los D-E2E-01…06 y la causa no
está localizada (no hay error de servidor ni aviso de hidratación en
consola). Pista para quien lo retome: buscar qué fuerza el re-render de la
sección tras hidratar —un proveedor que cambie el árbol al montar, la clase
de dispositivo, o la navegación del inicio de sesión que aún no terminó
cuando llega el `goto`—.

### Causa y solución (2026-12-14)

La copia de más no era una segunda vista montada: era el **fragmento de
streaming del servidor** (`<div hidden id="S:0">`, en `body`) que todavía no
se había integrado, mientras el cliente ya había pintado la página por su
cuenta dentro de `.app-content`. Se ve vigilando el DOM con un
`MutationObserver` desde antes del primer byte: los `select` pasan de 3 a 6, y
la mitad cuelga de `div#S:0`.

El cliente la pintaba por su cuenta porque **la sección de la página perdía la
hidratación**. `ThemeProvider` arrancaba `systemTheme` con el modo de la
cookie («oscuro») y, al montar, lo corregía con `matchMedia`. Con el sistema
en modo claro (el de Playwright y el de muchos teléfonos de día), ese cambio
alteraba el valor del contexto aunque la preferencia fuera «oscuro» y nada
visible cambiara. Un cambio de contexto que pasa por encima de una sección
`Suspense` que aún viene en streaming hace que React la dé por actualizada:
abandona su hidratación y la renderiza en el cliente (ids `_r_…`). Si el
fragmento del servidor llegaba después, convivían las dos. Por eso salía más
tras iniciar sesión: el servidor tarda más en esa primera página y la
sección sigue pendiente cuando monta el proveedor.

Comprobación: con el sistema en modo oscuro, 8 de 8 cargas hidratadas y
ninguna duplicada; en claro, la mitad re-renderizada y duplicados en 2–3 de 8.

**Arreglo** (`src/components/theme-provider.tsx`): `systemTheme` sale del
valor del contexto —nadie lo leía—; el contexto solo cambia con el tema, el
modo resuelto o la paleta, que son lo que se ve. Queda un caso legítimo: con
la preferencia en «sistema» y el sistema operativo cambiado desde la última
visita, el modo resuelto sí cambia al montar y la sección se vuelve a pintar;
eso es un cambio visible y se acepta.

**Prueba:** «D-E2E-07 · tras entrar, la página se hidrata una sola vez» en
`e2e/defectos-conocidos.spec.ts`. Entra y abre `/configuracion` 20 veces, cada
una con sesión nueva, y afirma que nunca hubo más de un campo «Objetivo» y que
el campo que pintó el servidor es el que queda. Antes del arreglo falló 4 de
4 corridas (ya en la primera entrada); después pasó 60 de 60 entradas.

**Efecto en otras pruebas:** con la hidratación ya correcta, al resolverse un
`goto` la sección puede seguir 200–330 ms en el fragmento oculto hasta que
React la revela (React agrupa las revelaciones de `Suspense` en ventanas de
hasta 300 ms). Antes lo tapaba la copia del cliente. Dos pruebas decidían con
`isVisible()`, que no espera: `action-families` («familias… (ratón)») tomaba
el camino del teléfono y fallaba siempre, y `registro-plan-nutricion` podía
saltarse el clic que despliega la comida. Ahora esperan a que la lista o la
comida estén a la vista antes de decidir; no hay esperas fijas.

**Otro defecto que salió al correr el recorrido tres veces** (no es parte de
07): en «Editar — alimento» (`plan-food-edit-dialog.tsx`), el campo de gramos
copiaba la cantidad del plan al abrir. El diálogo se cierra cuando responde
la acción, pero el plan refrescado por `revalidatePath` puede llegar un
instante después; si se reabría en ese instante, el campo quedaba fijo en la
cifra vieja (guardar 90 g y ver 80) y guardar desde ahí la volvía a escribir.
Falló 1 de 2 corridas de `action-families`. Ahora, mientras la persona no
toque el campo, este sigue la cantidad tal como llega; pasó 5 de 5 aislada y
en las tres corridas completas.

El mismo patrón (copiar la cantidad a `useState` al montar) estaba en
`meal-item-row.tsx`, `ingredient-list.tsx` y la fila de ingrediente del
teléfono (`recipe-detail.tsx`). Ahí, si la cantidad cambiaba por otro camino
—un intercambio que reescribe la misma fila, el refresco tras guardar, otra
pestaña—, el campo seguía con la cifra vieja, aparecía «Guardar» y guardar la
reescribía. Los cuatro usan ahora `useDraft` (`src/hooks/use-draft.ts`): lo
escrito vale mientras el dato del que partió no cambie; si cambia, gana el
dato. Cada uno tiene su prueba unitaria; las de «cambia por otro camino»
fallan con la copia al montar.

### Lo que se descartó

- **Transiciones de vista** (`experimental.viewTransition`): el navegador
  anima capturas, no copias del DOM; y el `goto` es una carga de documento.
- **Layouts de móvil y escritorio:** `isPhone()` se resuelve en el servidor;
  hay un solo `<main>` en todas las cargas.
- **`loading.tsx`:** es la frontera `Suspense` afectada, pero no la causa;
  sin el cambio de contexto se hidrata bien.
- **La redirección del inicio de sesión:** la navegación a «/» termina antes
  del `goto`; el inicio de sesión solo hace más lenta la primera página.
- **El service worker** (que en `localhost` se desregistra y recarga): no
  hay segunda carga de documento en las mediciones.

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

## D-E2E-08 · Tras una acción en «Hoy», la pantalla se queda congelada

**Detectado:** 2026-12-15, la prueba `ajustes-del-dia` fallaba a ratos.
**Gravedad:** media para la persona: al tocar «Quitar alcohol» o «Quitar
deporte extra», los botones quedan deshabilitados y la tarjeta no cambia
hasta que navega a otra página, aunque el cambio sí se guardó.
**RESUELTO el 2026-12-16** (rama `paso-8`).

**Es previo a la rama:** en `main` falló 2 de 6 corridas; con la Mac cargada
(Spotlight tras el build) llegó a fallar 10 de 15. Siempre en el mismo punto:
el clic sí llega, la acción responde 200 con los datos correctos y aun así
la pantalla no cambia, ni esperando 60 s.

### Causa

Un defecto de React en la copia que trae Next 16.2.10 (`react-dom`,
`pingSuspendedRoot`). Cuando una transición queda «suspendida con retraso» y
la promesa que esperaba se resuelve **mientras el render está en curso**,
React descarta el aviso: no reinicia el render ni anota el carril avisado.
El carril queda marcado como suspendido y nadie lo vuelve a despertar. Es
react/react#35821, corregido upstream en react/react#36134 (marzo de 2026);
la línea 16.2 de Next todavía trae una versión anterior.

Cómo se llegó, descartando con mediciones (sin esperas fijas):

- Servidor: la respuesta de la acción trae el estado nuevo (`record: null`).
- Router de Next: la cola de acciones termina sin descartar nada; la
  navegación sembrada no deja promesas ni peticiones pendientes.
- No son las transiciones de vista (sin llamadas a `startViewTransition`),
  ni `slot-child.ts`, ni el prefetch o el `useOptimistic` de `<Link>`, ni la
  transición propia de la tarjeta (sin `useTransition` también fallaba), ni
  hojas de estilo o imágenes pendientes.
- En el atasco, la raíz de React tiene un carril de transición en
  `pendingLanes` y `suspendedLanes`, `pingedLanes = 0`, sin commit en espera
  y sin ninguna promesa en su `pingCache`: el aviso llegó y se perdió.
- Aplicar el arreglo de #36134 a esa copia: 40 de 40 corridas seguidas sin
  fallo, con la máquina cargada.

### Solución

`patches/next+16.2.10.patch` (lo aplica `patch-package` en `postinstall`,
también en Vercel) agrega en `pingSuspendedRoot` de
`next/dist/compiled/react-dom/cjs/react-dom-client.{production,development}.js`
la rama que faltaba: con el render en curso, el aviso queda anotado en
`workInProgressRootPingedLanes` y el carril se reintenta.

**Prueba:** `src/lib/framework/react-ping-patch.test.ts` falla si el parche ya
no está en el bundle. Al subir Next, si `patch-package` no aplica el parche,
comprobar si la versión nueva trae un React con #36134 (Next 16.3 en
adelante, según reportes) y entonces borrar parche y prueba.

---

## Defectos del paso 9 (verificación final, 2026-12-17, rama `paso-9`)

Salieron al revisar los usuarios de ejemplo de la §13.2 y al medir la lista
5.7 sobre 4032 rutinas (4 equipos × 2–5 días × 3 niveles × 7 juegos de
prioridades × 3 lesiones × 45/60 min × 2 semillas). Antes del paso, 1424
rutinas tenían algún fallo de la lista; después, 732.

## D-P9-01 · La lista 5.7 marcaba como fallo la frecuencia de las prioridades

**RESUELTO el 2026-12-17.** Con 4 días y prioridad de brazos (Plantillas R3:
bíceps y tríceps 4 veces) o de hombro y espalda (R4: 3–4), `RUT-FREC-01`
avisaba «más de 3 veces» aunque es justo lo que pide la plantilla. El aviso
iba a las notas de la rutina («Revisión del método: …»).
**Arreglo:** `checkRoutine` recibe las prioridades y no cuenta esos grupos en
el tope de frecuencia (`routine.ts`); `generate-actions.ts` se las pasa.
**Prueba:** `routine-engine.test.ts`, «4 días con prioridad … no marca su
frecuencia».

## D-P9-02 · Glúteo medio y aductores nunca entraban con prioridad de pierna

**RESUELTO el 2026-12-17.** La §5.3 pide «Aductores y glúteo medio, si son
prioridad», pero el motor no colocaba las acciones de cobertura
`prioridad_pierna`: `RUT-COBERTURA-01` fallaba en el 100 % de las rutinas con
prioridad de pierna o glúteo.
**Arreglo** (`routine-engine.ts`): se insertan en el día más corto que las
admite sin pasar los topes por músculo y por sesión; el recorte respeta la
frecuencia mínima; `raise()` mira el tope de sesión de cada grupo directo del
ejercicio; el conteo por día usa también el grupo principal del ejercicio
(igual que `RUT-REDUND-01`); y una pasada final completa la frecuencia mínima.
**Prueba:** «glúteo medio y aductores en la semana» (6 casos × 3 semillas).

## D-P9-03 · «Restricción religiosa» sacaba la res de la dieta

**RESUELTO el 2026-12-17.** `excludedFoods` comparaba pedazos de texto:
«resTRICCIÓN» contiene «res». También «Sin cerdo» habría pegado con cualquier
alimento que contuviera esas letras.
**Arreglo** (`diet.ts`): compara palabras enteras (con plural simple) y
frases seguidas. **Prueba:** `diet.test.ts`, «compara palabras, no pedazos».

## D-P9-04 · Fuentes de Evidencia sin enlace

**RESUELTO el 2026-12-17.** La §10 pide «siempre enlazar a la fuente
original». En `/evidencia` el DOI o PMID salía como texto, y en las fichas
de tema las 3 fuentes sin DOI ni PMID (guías de EE. UU., ficha de magnesio,
registro del ensayo) quedaban sin enlace aunque la base guarda su dirección.
**Arreglo:** `evidence/lib/source-link.ts` (DOI → PubMed → dirección `https`
guardada), usado en las dos pantallas. **Pruebas:** `source-link.test.ts` y
`e2e/paso-9.spec.ts` (83 de 83 estudios con enlace).

## D-P9-05 · 5 días con énfasis de pierna: carga alta seguida del mismo músculo

**RESUELTO (2026-12-17, rama `cierre`).** La regla de la §5.7 manda sobre el
orden de la plantilla. `schedule()` prueba todos los órdenes de días y, si la
persona no eligió días, también todas las combinaciones de días de la semana;
se queda con la que no repite carga alta. El día de énfasis solo lleva
compuestos de los grupos prioritarios; si aun así queda un conflicto, se
rearma con el énfasis solo de aislados. **Prueba:** `routine-engine.test.ts`,
cada prioridad sola y cada par, en gimnasio y en casa, con días por defecto
y lun–vie, 3 semillas: ningún fallo `RUT-CARGA`.

## D-P9-06 · El deporte no cambia la rutina ni las calorías de esos días

**RESUELTO (2026-12-17, rama `cierre`).** Pregunta nueva «¿Qué días lo
haces?» (opcional). Con días fijos: en esos días se aplica solo el «deporte
extra» que ya existía (50–75 % del gasto, §4.6), el factor de actividad deja
de contar el deporte, y el motor de rutina no pone pierna con carga alta el
día anterior (`RUT-DEPORTE-01`). El volumen de pierna no baja (no hay cifra
con fuente). Sin días, todo sigue con el factor híbrido. Ver DECISIONS.md.
**Pruebas:** `sport-days.test.ts`, `routine-engine.test.ts` («días de
deporte») y el usuario 5 de `usuarios-ejemplo.test.ts`.

## D-P9-07 · La tarjeta de sueño no sale de lo que se contestó en el cuestionario

**RESUELTO (2026-12-17, rama `cierre`).** La tarjeta sigue usando los días
registrados (`ajustes.sueno_alarma_h`, 3 de los últimos 4). Si no hay ningún
día con sueño registrado y la respuesta del cuestionario está por debajo,
sale «Dijiste que duermes unas X h» con el enlace para anotar el sueño.
**Prueba:** `proactive.test.ts` («tarjeta de sueño sin registros»).

## D-P9-08 · Cifras de regla escritas en el código

**RESUELTO (2026-12-17, rama `cierre`).** reglas.json 2026.12.17: 24 claves
nuevas (142 en total), cada una con su registro. Las que no tienen fuente
científica van con `tipo: "producto"` y nivel D. Los textos que repiten una
regla se arman con el valor de reglas.json. Los umbrales de las escalas 1–10
de las fichas de ejercicio quedan en `valoracion_ejercicio`, oculta en
Evidencia. Migración `20261217121341_registro_reglas_2026_12_17.sql`.
**Quedan a mano a propósito:** constantes físicas (Atwater 4/4/9, etanol
0,789 g/ml, días por semana), las cifras de los estudios citados (Morton
2018, Helms 2014…), las tablas de alimentos y las plantillas D1–D17 (datos de
Plantillas, no reglas) y la lógica de lectura de rutinas importadas.

## D-P9-09 · Frecuencia de abdomen en rutinas de 3 días

**PENDIENTE (menor).** En parte de las rutinas de 3 días el abdomen sale 1
vez (`RUT-FREC-01`), y con 3 días de 45 min a veces falta la cobertura de
deltoide medio o extensión de rodilla. Son la mayoría de las 732 rutinas con
avisos de la medición. No bloquean: van a las notas.

## D-CARDIO-01 · La meta semanal de cardio está escrita en el código

**PENDIENTE (menor).** Detectado el 2026-12-24 en la rama
`cardio-compendio-2024`. `META_SEMANAL = { min: 2, max: 3 }` (sesiones de
cardio o deporte por semana) sigue en `src/features/cardio/lib/met.ts`, y no
en `reglas.json`. Sale de Base («se pueden sumar 2–3 días de deporte o
cardio a la semana», `base.md` línea 677), pero no tiene clave ni registro,
así que no aparece en Evidencia y no tiene versión. Los MET del registro de cardio ya están en
`valores.cardio_registro`.
**Por qué no se movió:** el dueño decidió dejarlo para la próxima vez que se
toque el método, para no abrir otra versión de reglas.json solo por esto.
**Qué hacer:** pasarlo a reglas.json (con registro, fuente Base y su tipo),
leerlo desde `met.ts` y generar la migración del registro con
`npm run metodo`.

**RESUELTO el 2026-12-27** en la rama `metodo-2026-12-27`:
`valores.cardio_meta_semanal` en reglas.json, leído por `met.ts`.

## D-PROT-01 · Salto de proteína en el límite de «mucha grasa»

**PENDIENTE — el dueño eligió la opción A (2026-12-27); se implementa en la
próxima ronda del método, todavía no.** Detectado el 2026-12-27
en la rama `metodo-2026-12-27`, al revisar con el dueño el ejemplo «mujer de
90 kg con 38 % de grasa». Ya existía antes de 2026.12.27; con la proteína en
déficit a 1,8 g/kg el salto es algo menor, pero sigue ahí.

**Qué pasa:** en déficit, hasta el umbral de «mucha grasa» (mujeres 38 %,
hombres 30 %, `proteina_grasa_alta_pct` en reglas.json) la proteína es
1,8 g por kg de peso; una décima por encima pasa a 2,2 g por kg de masa
magra (o el peso meta). Con el mismo cuerpo, la cifra cae de golpe:

| Persona | Grasa | Hoy | Cálculo |
| --- | --- | --- | --- |
| Mujer, 90 kg | 38 % | 162 g | 1,8 × 90 kg |
| Mujer, 90 kg | 38,1 % | **123 g** (−39 g) | 2,2 × 55,7 kg de masa magra |
| Hombre, 100 kg | 30 % | 180 g | 1,8 × 100 kg |
| Hombre, 100 kg | 30,1 % | **154 g** (−26 g) | 2,2 × 69,9 kg de masa magra |

Una décima de grasa está dentro del error de cualquier báscula de
bioimpedancia, así que dos mediciones casi iguales pueden dar planes muy
distintos, y el check-in puede proponer un cambio grande sin que el cuerpo
haya cambiado.

**Propuesta: transición suave entre rangos.** Dos opciones; las cifras son
de `calculateMethodTargets` (las de hoy) y del cálculo propuesto, sin peso
meta.

*Opción A: mezcla en una franja del ancho del error de la báscula
(recomendada).* Entre el umbral y el umbral + 4 puntos se mezclan las dos
fórmulas en proporción a lo que se avanzó en la franja:
`(1 − f) × 1,8 × peso + f × 2,2 × masa magra`, con
`f = (grasa − umbral) / 4`. El ancho sale de un valor que ya está en
reglas.json: `bia_error_puntos_grasa` = [3, 4] (se usa el 4), así que no
hace falta un número nuevo. Fuera de la franja todo queda igual que hoy, así
que la regla de «mucha grasa» que aprobó el dueño no cambia.

| Grasa | Mujer 90 kg: hoy → A | Grasa | Hombre 100 kg: hoy → A |
| --- | --- | --- | --- |
| 38 % | 162 → 162 | 30 % | 180 → 180 |
| 38,1 % | 123 → 161 | 30,1 % | 154 → 179 |
| 39 % | 121 → 152 | 31 % | 152 → 173 |
| 40 % | 119 → 140 | 32 % | 150 → 165 |
| 42 % | 115 → 115 | 34 % | 145 → 145 |

*Opción B: peso ajustado al umbral, sin números nuevos.* Con mucha grasa,
1,8 g/kg sobre el peso que tendría la persona con su masa magra y el
umbral de grasa: `1,8 × masa magra / (1 − umbral)`. Es continua por
construcción, pero da bastante más proteína que la regla aprobada con mucha
grasa (mujer de 90 kg con 50 %: 131 g frente a 99 g hoy; hombre de 100 kg
con 40 %: 154 g frente a 132 g), así que cambia la regla de «mucha grasa»,
no solo el borde.

**Decisión del dueño (2026-12-27): opción A.** La B queda descartada. No se
implementa en la ronda 2026.12.27; va en la próxima.

**Qué hacer (próxima ronda):** leer el ancho
de `bia_error_puntos_grasa` (o, si el dueño prefiere separarlos, una clave
propia con su registro), aplicarlo en `proteinPerKg`/`calculateMethodTargets` (también con peso meta: la
mezcla se hace con el mayor entre peso meta × 1,8 y 2,2 × masa magra),
pruebas de antes y después en el borde y en la franja, y `npm run metodo`.
Respetar los topes de 2,4 g/kg y 3,1 g/kg de masa magra.

## Pruebas inestables (e2e)

### `flujo-minimo` › «corregir un alimento del catálogo»

**INESTABLE (2026-12-17, rama `entreno-mejoras`).** Una vez en dos corridas
completas, la lista «Resultados» de «Agregar comida» no mostró «Avena en
hojuelas» en los 5 s de espera de `toContainText`, con la Mac a carga ~14.
Como `flujo-minimo` es serie, las 13 pruebas siguientes no corrieron. Al
repetir el archivo pasó 17/17, y en la otra corrida completa también pasó. No
toca nada de entrenamiento. Si vuelve a pasar con la máquina tranquila,
alargar la espera de esa búsqueda.

### `flujo-minimo` › «tema, cierre de sesión y persistencia» (reingreso)

**VIGILAR.** Falló una vez el 2026-12-17 con la máquina saturada (el
reingreso se quedó en /login). En las dos corridas completas siguientes pasó.
Se anota aquí si vuelve a fallar.
