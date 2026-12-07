# Auditoría del paso 1: método, motores y especificación

7 de diciembre de 2026 · rama `paso-1` · base: `main` en `7757b63`

Este informe compara la app actual con `docs/contexto/` (especificación del 6 de diciembre, `reglas.json` versión `2026.12.07`). No cambia código de la app. Es la entrada de los pasos 2 a 9 de `PROMPTS_IMPLEMENTACION.md`.

Estado de partida: las 414 pruebas de `src/features/method`, `src/features/onboarding` y `src/features/training` pasan (36 archivos, vitest 4.1.10).

---

## Tarea 1. Copias del método que usa la app

La app usa copias en `src/features/method/reglas.json` y `src/features/method/knowledge/*.md`. Se convierten a cadenas con `npm run metodo` (`scripts/generar-metodo.mjs`) y una prueba (`knowledge.test.ts`) exige que el generado coincida con los `.md`.

### 1.1 `reglas.json`: de `2026.12.06` (app) a `2026.12.07` (contexto)

**Valores que cambian**

| Clave | App | Contexto | Efecto en el código actual al copiar |
|---|---|---|---|
| `comidas_minimas` | 4 | **3** | `targets.ts:572` usa `max(comidas_minimas, mealsPerDay)`: quien no eligió número pasa de 4 a 3 comidas. `diet.ts:478` exige 3 comidas con proteína en vez de 4. |
| `grasa_rango_pct` | [0,20, 0,30] | **[0,20, 0,35]** | El validador de la dieta (`diet.ts:490-491`) acepta hasta 35 %. El cálculo sigue en 20 % fijo (`targets.ts:524-530`). |
| `factor_actividad.trabajo_fisico` | — | **1,8** | Nuevo. Ningún código lo usa todavía. |
| `comidas_recomendadas` | — | 4 | Nuevo. |
| `dias_pesas_rango` | — | [2, 5] | Nuevo. |
| `dias_5_requiere_meses_experiencia` | — | 6 | Nuevo. |
| `fase_grasa_pct_mujeres` | — | déficit >24, agresivo desde 22, crecimiento bajo 22, ideal 18–20 | Nuevo (adaptación propia, nivel C). |
| `proteina_grasa_alta_pct` | — | hombres 30, mujeres 38 | Nuevo. |
| `proteina_grasa_alta_g_kg_masa_magra` | — | 2,2 | Nuevo. |
| `piso_kcal` | — | hombres 1 500, mujeres 1 200 | Nuevo. |
| `disponibilidad_energetica_alerta_kcal_kg_mlg` | — | 30 | Nuevo. |
| `bia_error_puntos_grasa` | — | [3, 4] | Nuevo. |
| `bia_zona_limite_puntos` | — | 3 | Nuevo. |
| `series_semanales_max_prudente` | — | 20 | Nuevo. |
| `series_por_sesion_max` | — | 8 | Nuevo. |

Los valores nuevos no cambian nada al copiarlos: ningún código los lee todavía. Solo `comidas_minimas` y `grasa_rango_pct` cambian el comportamiento de inmediato.

**Reglas cuyo texto cambia** (el `id` se mantiene)

| Regla | Antes | Ahora |
|---|---|---|
| CALC-BMR-01 | Mifflin-St Jeor | Mifflin; Katch-McArdle solo con masa magra de DEXA, nunca con bioimpedancia |
| CALC-FACTOR-01 | 1,7 atleta híbrido; 1,55 con compromiso de 10 000 pasos y 3+ días; si no, 1,4 | 1,4 sedentario; 1,55 moderado (**7 000–10 000 pasos** y 3–4 entrenos); 1,7 muy activo; **1,8 trabajo físico**; recalibrar a las 2–3 semanas |
| NUT-PROT-01 | 1,6; 2,0 en déficit con ≤12 % de grasa; 2,2 en agresivo | 1,6; **2,0 en todo déficit moderado**; 2,2–2,4 en agresivo o muy delgado; **con mucha grasa (H >30 %, M >38 %): peso meta o 2,2 g/kg de masa magra** |
| NUT-COMIDAS-01 / DIET-COMIDAS-01 | Mínimo 4 comidas con más de 25 g | **Mínimo 3** (4 recomendadas), con **al menos 25 g o 0,25 g/kg**, lo que sea mayor |
| SEG-BMR-01 | Nunca por debajo del basal | Nunca por debajo del basal **ni de 1 500 (H) / 1 200 (M) kcal**, lo que sea mayor |
| DIET-GRASA-01 | 20–30 % | **20–35 %** según preferencia y saciedad; nunca menos de 20 % |
| DIET-ALIM-01 | Solo la tabla del método | **Biblioteca de la app** (USDA, Open Food Facts, verificados), priorizando la tabla del método |
| RUT-DIAS-01 | 3–4 días (2 como semana corta) | **2–5 días**; 5 solo con 6+ meses de experiencia; con sueño <6 h, estrés alto o déficit agresivo se sugieren 4 |

**Reglas nuevas** (todas de tipo `complemento`)

| Regla | Qué pide | ¿Existe en la app? |
|---|---|---|
| SEG-DE-01 | Disponibilidad energética = (kcal − gasto del ejercicio) / kg de masa libre de grasa. Con menos de ~30, subir calorías o bajar el gasto y **avisar**, nunca corregir en silencio. Es una señal, no un diagnóstico | La fórmula existe en `onboarding/lib/energy-availability.ts` con sus pruebas, pero **ninguna pantalla ni motor la llama** |
| FASE-MUJ-01 | Mujeres: umbrales del coach + 8 puntos | No. `targets.ts:338-350` decide la fase de las mujeres solo por su objetivo |
| BIA-01 | Con bioimpedancia, a menos de 3 puntos de un umbral es zona límite: fase más prudente; lo segmental es masa libre de grasa, no músculo | No |
| RUT-TEMPO-01 | No prescribir tempo por defecto; avisar solo si pasa de ~10 s | No hay tempo en la generación (cumple sin hacer nada). Falta el aviso de >10 s y respetar el tempo de las rutinas importadas |
| RUT-RANGOS-01 | RIR y descanso como rangos; mínimo 2 min en compuestos y 90 s en aislados; fallo solo en máquinas y aislamientos | No: `target_rir` y `rest_seconds` son un solo número (ver la sección 3) |
| RUT-VOLMAX-01 | Máximo prudente de 20 series semanales por músculo y ~8 por sesión | No: el prompt dice «~6–11 series de un músculo en una misma sesión» y nadie cuenta el volumen semanal |

**Incoherencias dentro del `reglas.json` nuevo**, para resolver al cargarlo en el paso 2:

- `proteina_delgado_grasa_pct` (12) sigue en `valores`, pero la regla NUT-PROT-01 ya no lo usa: ahora se aplican 2,0 g/kg en todo déficit moderado. Hay que quitarlo o explicar para qué sirve.
- FASE-AGR-01 pide 7 h de sueño o más y estrés no alto. La tabla 9.1 de la especificación no exige el sueño para el agresivo, pero la sección 5.1 sí lo usa. Propongo conservarlo, porque es más prudente.
- Faltan en `valores` números que la especificación da y el motor va a necesitar: 0,25 g/kg de proteína por comida, 7 000 pasos para el factor moderado, fibra mínima de 25 g/día, agua +500–1 000 ml por hora de entreno, tolerancias de la dieta (proteína ±10 g, grasa ±5 g), tabla de volumen por experiencia (5.2), minutos por serie (3,5 y 2,5), rangos de reps, RIR y descanso (5.5), tope de proteína de 3,1 g/kg de masa magra y 7 700 kcal/kg. Sin ellos, el paso 4 tendría que escribirlos a mano.

### 1.2 Documentos `.md`

| Archivo | Qué cambia | Riesgo al copiar |
|---|---|---|
| `base.md` | Agrega el párrafo de créditos a Daniel Solís Fournier y cambia la frase inicial («método del coach Daniel Solís Fournier, que Pancis Hub aplica con el nombre Método AMS»). Las reglas no cambian | Ninguno. El bloque va antes del primer `##`: `parseSections` lo ignora y `splitDoc` lo muestra en «Presentación» |
| `plantillas.md` | Solo agrega el párrafo de créditos | Ninguno |
| `cientifica.md` | **El contenido es el mismo.** Cambia el formato: créditos, enlaces en todas las referencias de la §12, fecha «Dec 1, 2026 · @Adrian», `~` escapado como `\~` y **los subtítulos `###` convertidos en líneas en negrita** (excepto 11.1–11.3) | **Alto, por el formato.** `scripts/evidencia-ams-parse.mjs` busca los grupos de referencias por `### ` dentro de la §12: con el archivo nuevo no encontraría ninguna. La IA no se afecta, porque `knowledge.ts:169` ya parte la científica solo por `##`. En Evidencia los subtítulos se ven como texto en negrita |

**Recomendación:** corregir `cientifica.md` en `docs/contexto` (devolver los `###` de la §1–§9 y la §12) antes de copiarlo, porque esa carpeta es la fuente de verdad. La otra opción es adaptar el parser a las líneas en negrita. Es una de las decisiones al final del informe.

### 1.3 Qué hacer con `knowledge/personalizacion.md`

Hoy se carga como `GUIA_MD` (`scripts/generar-metodo.mjs:24`) y se muestra en Evidencia como «Guía de personalización» (`documents.ts:94-101`). No va a la IA. La reemplazó `especificacion.md`, que **no es para el usuario final** (especificación §0).

Propuesta para el paso 2:

1. Quitar `personalizacion.md` de `src/features/method/knowledge/`, de `generar-metodo.mjs` (`GUIA_MD`), de `METHOD_DOCS` y del tipo `MethodDocId` (`documents.ts:16`, `documents.ts:94-101`), y de `knowledge.test.ts:31`. Ningún enlace de la app apunta a `/evidencia/metodo/guia`; solo existe la entrada en `documents.ts`.
2. **No** poner `especificacion.md` en su lugar en Evidencia. Evidencia queda con los 3 documentos del método.
3. Hay 46 archivos con comentarios «Guía §N». Propongo cambiarlos a «Especificación §N» cuando se toque cada archivo, no en un solo cambio masivo. El archivo viejo queda en el historial de git.

### 1.4 Los dos motores de nutrición

**Cómo se relacionan hoy**

```
onboarding/lib/nutrition-targets.ts  (motor de julio, basado en los claims)
 ├─ calculateBmr, calculateAge, tipos ──────────► USADOS por method/lib/targets.ts
 ├─ calculateInitialTargets, calculateTdee ─────► solo en pruebas (código muerto)
 └─ DEFAULT_FORMULAS ───────────────────────────► solo en pruebas y en formula-queries.ts
onboarding/formula-queries.ts → getNutritionFormulas() ► nadie la llama
onboarding/lib/energy-availability.ts (NUT-008) ► solo en pruebas
onboarding/lib/target-drift.ts ─────────────────► settings/target-recalculation.ts

method/lib/targets.ts  (motor vivo, lee reglas.json)
 └─ calculateMethodTargets ◄── onboarding/actions.ts:43, confirm-step.tsx:53 (vista previa),
                               settings/target-recalculation.ts:165

Supabase formula_versions + research_sources ► Evidencia (evidence/queries.ts:176-194)
                                              ► copiloto (server/tools/evidence.ts, assistant/lib/rules.ts)
```

En resumen: el motor que calcula es `targets.ts` con `reglas.json`. El de julio solo aporta la fórmula del basal y los tipos. Lo que sí sigue vivo del trabajo de julio es `formula_versions`, que alimenta Evidencia y las explicaciones del copiloto. **Ese es el riesgo real:** la versión 1 de esas filas tiene otros números (factores 1,2/1,4/1,6/1,75, multiplicadores por objetivo, grasa 0,8 g/kg, fibra 14, piso del basal × 1,1). Así, Evidencia y el copiloto pueden explicar valores que el cálculo ya no usa. Solo `protein_ranges` pasó a la versión 2 (migración `20261206000100`), y su texto ya está desactualizado: dice «2,0 en déficit con ≤12 %».

**Lo que está validado en el motor de julio y hay que conservar**

- Mifflin-St Jeor y el cálculo de edad (NUT-001), con sus pruebas.
- El ritmo semanal como ancla del déficit y su banda (NUT-004). `targets.ts` ya lo copia (`weeklyRatePercent`, `rateOutsideRecommendedBand`).
- `safetyFloorApplied` visible, nunca en silencio (NUT-008).
- La disponibilidad energética: fórmula, clasificación y su regla de **no inventar la masa libre de grasa a partir del peso** (`energy-availability.ts:64-68`), con 153 líneas de pruebas.
- La advertencia de proteína inflada con IMC ≥30 cuando no hay % de grasa (NUT-003).
- Rangos en vez de cifras únicas (`proteinRangeG`) y la etiqueta de «parámetro de producto» del agua (NUT-007).

**Propuesta de unificación** (pasos 2 y 4, sin rehacer nada)

1. **Un solo motor: `method/lib/targets.ts`.** `calculateBmr`, `calculateAge` y los tipos pasan a un módulo del método (por ejemplo `method/lib/energy.ts`). `nutrition-targets.ts` los reexporta mientras quede código que los importe desde allí.
2. **Integrar `energy-availability.ts` como la regla SEG-DE-01.** El umbral de 30 sale de `reglas.json`; el de 45 («óptimo») solo se queda si entra al registro con su fuente (Sims 2023). Se conservan sus pruebas. La masa libre de grasa sale de un % de grasa registrado y se marca como aproximada si viene de bioimpedancia. Sin ese dato, no se calcula y la app lo dice. Esto último necesita tu decisión.
3. **Llevar al motor lo que falta de la especificación:** umbrales para mujeres, zona límite de la bioimpedancia, piso de 1 500/1 200, proteína por fase y con mucha grasa (reemplaza el aviso por IMC cuando hay % de grasa), grasa con rango, 3 comidas con 0,25 g/kg y el factor 1,8.
4. **Retirar el código muerto** cuando sus pruebas útiles estén trasladadas: `calculateInitialTargets`, `calculateTdee`, `DEFAULT_FORMULAS` y `getNutritionFormulas`.
5. **Un solo origen para `formula_versions`.** Un script genera las filas desde `reglas.json` (con `kb_version`, fuente y grado). Las versiones viejas se desactivan, no se borran, por trazabilidad. Una prueba comprueba que lo sembrado coincide con `reglas.json`. Así el motor (que lee el JSON de forma síncrona y sigue funcionando en el cliente para la vista previa) y Evidencia o el copiloto (que leen la base) muestran siempre el mismo número.

---

## Tarea 2. Auditoría contra la especificación, §14.1

Leyenda: ✅ existe y cumple · 🟡 existe, pero no cumple del todo · ❌ falta

| # | Punto de la §14.1 | Estado |
|---|---|---|
| 1 | Los 3 archivos cargados, indexados y versionados; sin números a mano | 🟡 |
| 2 | Registro de reglas y los motores leen de ahí | 🟡 |
| 3 | Registro con datos personales y seguridad; cuestionarios precargados | 🟡 |
| 4 | Opción de 5 días | ❌ |
| 5 | Calorías, macros, volumen y progresión en código con pruebas (13.1) | 🟡 |
| 6 | Migraciones de la biblioteca (v2 y los 51 descartados) y columnas de la §5.4 | ❌ |
| 7 | Selección con semilla y validación de la lista 5.7 | ❌ / 🟡 |
| 8 | Metas por serie (7.1) y tarjetas del inicio (7.2) | 🟡 |
| 9 | Revisión semanal y ajustes con confirmación (7.3 y 7.4) | 🟡 |
| 10 | Copiloto con herramientas y flujo de confirmación (§8) | 🟡 |
| 11 | Validador de límites duros después de cada generación (§9) | 🟡 |
| 12 | Evidencia conectada al catálogo de fuentes (§10) | 🟡 |
| 13 | Cada plan guarda `kb_version` y avisa cuando la base cambia | 🟡 |

### 2.1 Qué ya existe y funciona

- **Motor de fase, calorías y macros determinista** (`method/lib/targets.ts`). Lee `reglas.json`, guarda en cada decisión el id de la regla que la tomó y su razón (`decisions`), y muestra la tabla de cálculo paso a paso. Tiene pruebas (`targets.test.ts`, 323 líneas). Ya cubre diciembre (FASE-DIC-01), reverse diet, el agresivo con condiciones, la derivación por salud (SEG-DERIVAR-01) y el factor por pasos.
- **Dieta generada por IA y validada por código** (`method/lib/diet.ts`, `diet-actions.ts`). La IA elige alimentos y gramos, el código suma y valida calorías ±5 %, proteína, grasa, fibra y comidas (`diet.ts:478-530`), y guarda `rulesVersion`.
- **Check-in semanal y motor de ajustes** (`method/checkin.ts`, `method/lib/adjust.ts`) con las reglas AJ-* de `reglas.json` y pruebas (`adjust.test.ts`).
- **Mensajes proactivos**, como máximo uno al día (`method/lib/proactive.ts`).
- **Generación de rutina en segundo plano** (`training/generate-actions.ts`). Elige la plantilla R1–R17 (`routine-generation.ts`, `pickMethodTemplate`), filtra el catálogo por equipo y lesiones (`method/lib/routine.ts:25-65`), limita los números de la IA (`validateGenerated`), corre `checkRoutine` y reintenta una vez con lo que falló.
- **Sustituciones «solo por hoy»** de comida y de ejercicio (`plan-chat-actions.ts:561` `applyToday`, `training/session-swap-actions.ts`, `dashboard/components/diet-item-swap-sheet.tsx`).
- **Chat del plan de dieta con propuestas, confirmación y versiones** (`plan-chat-actions.ts`: `awaiting_confirmation`, `confirmProposal` en la línea 665; `plan-edit.ts`; `training/lib/plan-versions.ts`).
- **Copiloto con herramientas** (`server/tools/toolset.ts`: `search_foods`, `propose_day_adjustment`, `propose_set_rep_change`, `find_exercise_substitutes`, `compare_foods`…) y detector de banderas rojas (dolor en el pecho, mareo, desmayo) en `assistant/lib/rules.ts:25`.
- **Evidencia** leída de `research_sources` y `formula_versions` (`evidence/queries.ts`), más el lector de los documentos del método (`/evidencia/metodo`).
- **Sesión:** temporizador (`live-session.tsx`), «la última vez» y diferencia con la anterior (`training-today.tsx:676-738`), y mejor marca (`exercise-detail-sheet.tsx:225`).
- **Recálculo de objetivos con aviso, nunca solo** (`onboarding/lib/target-drift.ts`, `settings/target-recalculation.ts`), importación de rutinas (`training/import-actions.ts`) y PDF del plan.
- **Seguridad de edad:** el registro exige 18 años o más (`onboarding/schemas.ts:35`).

### 2.2 Qué existe, pero no cumple la especificación

**Nutrición (§4 y §9.1)**

| Archivo:línea | Qué hace | Qué pide la especificación |
|---|---|---|
| `method/lib/targets.ts:338-350` | Para mujeres, la fase sale solo del objetivo | Umbrales +8 puntos (§4.1, FASE-MUJ-01) |
| `method/lib/targets.ts:352-436` | Decide la fase con el % de grasa tal cual | Con bioimpedancia o estimación, a menos de 3 puntos de un umbral: fase más prudente (§4.1, BIA-01) |
| `method/lib/targets.ts:556-559` | Piso = basal | Basal **y** 1 500/1 200 kcal, lo que sea mayor, más el chequeo de disponibilidad energética con aviso (§9.1) |
| `method/lib/targets.ts:487-511` | 2,0 g/kg solo en déficit con ≤12 % de grasa | 2,0 en todo déficit moderado; con mucha grasa, peso meta o 2,2 g/kg de masa magra (§4.3) |
| `method/lib/targets.ts:441-477` | 1,55 solo con 10 000 pasos; 1,7 solo con deporte | Moderado con 7 000–10 000 pasos; muy activo también por pasos o 4–5 entrenos; 1,8 con trabajo físico (§4.2) |
| `method/lib/targets.ts:524-530, 565` | Grasa fija al 20 % | Por defecto 20 %, con rango 20–35 % según preferencia (§4.3) |
| `method/lib/targets.ts:663` | «más de 25 g de proteína» por comida | Al menos 25 g o 0,25 g/kg, lo que sea mayor (§4.4) |
| `method/lib/targets.ts:729` | Agua = 35 ml/kg | Más 500–1 000 ml por hora de entreno (§4.3) |
| — | No hay recalibración del mantenimiento con datos reales | §4.2, punto 4 (y la prueba de recalibración de la §13.1) |
| `method/lib/diet.ts:497, 507` | Calorías ±5 % y proteína por g/kg con margen fijo | Además, proteína ±10 g y grasa ±5 g (§4.5) |
| `method/lib/plan-edit.ts:245`, `plan-chat-actions.ts:131` | Mínimo de 1 200 kcal sin dato del basal | Piso por sexo (`piso_kcal`) |

**Entrenamiento (§5)**

| Archivo:línea | Qué hace | Qué pide la especificación |
|---|---|---|
| `training/lib/routine-generation.ts:68` | `daysPerWeek` de 2 a 4 | 2 a 5 (§5.1) |
| `method/lib/routine.ts:254-261` | RUT-DIAS-01 aprueba solo 3–4 días | 2–5 (RUT-DIAS-01 nueva) |
| `method/lib/routine.ts:325-329` | Reparto de la semana solo para 2, 3 y 4 días | También 5 |
| `training/lib/routine-generation.ts:111-170` | Plantilla fija por días, nivel y énfasis; la IA adapta la plantilla | Split por perfil; volumen, huecos y prescripción en código; la IA elige entre candidatos válidos (§5, pasos 1–6) |
| `training/generate-actions.ts:83-100` | El prompt lleva las reglas con números escritos a mano | Números del registro de reglas (§2) |
| `training/generate-actions.ts:87` | «Máximo 4 en un ejercicio y ~6–11 series de un músculo en una misma sesión» | 2–3 series por ejercicio (§5.5) y ~8 por sesión (RUT-VOLMAX-01) |
| `training/lib/routine-generation.ts:175-182` | `METHOD_LIMITS`: series 1–4, reps 5–12/15, RIR 0–2, descanso 90–300 s para todo | Series 2–3, reps 5–30 (con poco equipo), RIR hasta 3 (principiantes) o 4 (fuerza), descanso mínimo 120 s en compuestos y 90 s en aislados (§5.5) |
| `training/lib/prescription.ts:28-37`, `training/schemas.ts:30,76`, columna `target_rir` (`20260719120005_training_domain.sql:103`) | RIR y descanso como un solo número | Rangos (RUT-RANGOS-01). Necesita columnas nuevas, nunca cambiar las existentes |
| `method/lib/routine.ts:183-189` | Minutos = series × (descanso + 30 s) + 5 | ~3,5 min por serie de compuesto y ~2,5 de aislado (§5.2) |
| `method/lib/routine.ts:207-304` | `checkRoutine` revisa días, frecuencia, redundancia, duración y cobertura | Faltan volumen por músculo, equipo, lesiones, mismo músculo con alta carga dos días seguidos, el «por qué» de cada ejercicio y la separación del cardio (§5.7) |
| `method/lib/routine.ts:294-302` | RUT-FULLBODY-01 siempre devuelve `ok: true` | Validarlo de verdad |
| `method/lib/questionnaire.ts:172-183` | Equipo con 4 opciones gruesas | Inventario por lugar con los ids del catálogo (§3.4) |
| `training/catalog-cache.ts:31`, `generate-actions.ts:160` | Lee `dsf_function`, `dsf_profile`, `equipment` | Columnas `_v2`, `equipment_required`, `ai_role`, `joint_load_v2` (§5.4) |

**Perfil y seguridad (§3 y §9)**

| Archivo:línea | Qué hace | Qué pide la especificación |
|---|---|---|
| `method/lib/questionnaire.ts:80-94` | 4 casillas: embarazo, TCA, medicación, condición | S1–S6: faltan S4 (dolor en el pecho, mareo o desmayo al entrenar) y S5 (el médico limitó la actividad). S6 debe preguntarse con cuidado («relación difícil con la comida»), no como diagnóstico |
| `method/lib/targets.ts:288-296` | Cualquier marca → mantenimiento y derivar | §9.2 distingue: S6 → «modo sin números»; S4/S5 → no generar rutina sin aprobación médica; S1/S2 → plan prudente con casos especiales |
| `method/lib/questionnaire.ts` | Un solo «grupo rezagado» (`lagging`) | Hasta 2 prioridades (pregunta 14), qué días (10), horario de despertar, entreno y sueño (18) |

**Transparencia y versiones**

| Archivo:línea | Qué hace | Qué pide la especificación |
|---|---|---|
| Toda la interfaz | El crédito a Daniel Solís Fournier solo está dentro de los `.md` | Crédito visible en Evidencia y en «Acerca de» (§10) |
| `training/components/generate-routine-dialog.tsx:85` | Las rutinas se agrupan en «Creadas por IA» | Etiqueta «Creada por IA con el Método AMS» y aviso permanente de que no reemplaza a un profesional (§1, §9.3) |
| `onboarding/actions.ts:184`, `diet-actions.ts:444`, `checkin-actions.ts:131` | `rulesVersion` se guarda en `nutrition_targets.calculation_inputs` | Además en las rutinas, y aviso «Hay una actualización del método» con opción de recalcular (§2, §11.10) |
| `method/lib/knowledge.ts:160-170` | Documentos partidos por título y elegidos por id | RAG con fragmentos etiquetados, búsqueda híbrida (pgvector + texto completo) y secciones críticas siempre incluidas (§2) |
| `supabase/migrations/20261206000100_formulas_base_cientifica.sql` | El texto de `protein_ranges` v2 dice «2,0 en déficit con ≤12 %» | NUT-PROT-01 nueva |

### 2.3 Qué falta

1. **Semilla por usuario** y variación controlada (§6.2). No hay nada en el código.
2. **Motor de rutina determinista:** split por perfil con 5 días, volumen por experiencia y prioridad, plan de huecos, puntuación de candidatos y prescripción por rangos (§5.1–5.5).
3. **Migraciones de la biblioteca v2:** están en `docs/contexto/02-biblioteca-ejercicios/` y no en `supabase/migrations/`.
4. **Metas por serie con doble progresión** (§7.1): «hoy sube a 92,5 kg». Hoy solo se muestra la última vez. Falta pedir el RIR con un toque, detectar el regreso tras 2+ semanas y el resumen al terminar.
5. **Tarjetas del inicio por reglas** (§7.2): rendimiento con 1RM estimado, músculo descuidado (<70 % de las series), constancia, peso frente a meta. Hay tarjetas en el inicio, pero no encontré estas reglas.
6. **Check-in con hambre y estrés** (§7.3): `checkin.ts:84` solo lee sueño, energía, adherencia y pasos. Faltan las reglas de la §7.4 de crecimiento por nivel y de hambre alta.
7. **Recalibración del mantenimiento** con 2–3 semanas de datos (§4.2).
8. **Validador único de límites duros** (§9.1): calorías mínimas, disponibilidad energética, velocidad de pérdida, elegibilidad del agresivo, grasa mínima, tope de proteína (2,4 g/kg o 3,1 g/kg de masa magra), creatina, cafeína, vitamina D, magnesio, hormonas, volumen y días. Hoy los chequeos están repartidos y no están todos.
9. **Herramientas del copiloto que faltan** (§8.3): `propose_routine_change` sobre la rutina completa, `recalculate_plan`, `log_food` y `log_workout` desde el chat, y un chat por cada rutina (hoy solo encontré el de la dieta).
10. **«Modo sin números»** para S6 (§9.2).
11. **Ajustes por día** (§4.6): calorías extra en días de deporte (50–75 % del gasto), alcohol a 7 kcal/g.
12. **Pruebas de aceptación de la §13.1** que no existen: entradas extremas (45 y 150 kg, 15 y 70 años, 5 y 45 % de grasa), personalización (≥25 % de ejercicios distintos), reproducibilidad, sensibilidad, progresión 90×6 → 92,5×6, recalibración (~2 750 kcal), chat con un pedido peligroso y citas solo del catálogo.
13. **Créditos visibles** y la sección «Acerca de».

### 2.4 Constantes del código que chocan con `reglas.json` o con los claims

**Contra `reglas.json` o la especificación**

| Archivo:línea | Valor en el código | Debería ser |
|---|---|---|
| `onboarding/lib/nutrition-targets.ts:110-155` (y `formula_versions` v1) | Factores 1,2/1,4/1,6/1,75; ×0,85/0,95/1,1 por objetivo; proteína 1,8–2,4 (punto medio); grasa 0,8 g/kg; fibra 14 g/1000; piso basal × 1,1 | 1,4/1,55/1,7/1,8; −500 / +150; 1,6 o 2,0 g/kg; grasa 20 %; fibra 15–20; piso basal o 1 500/1 200. *No calcula nada (código muerto), pero sus filas en la base las ven Evidencia y el copiloto* |
| `onboarding/lib/nutrition-targets.ts:158`, `targets.ts:737` | IMC ≥30 para avisar que la proteína puede estar inflada | Con % de grasa: H >30 %, M >38 % (`proteina_grasa_alta_pct`). El IMC se queda solo cuando no hay % de grasa, y necesita entrar al registro |
| `onboarding/lib/energy-availability.ts:26-31` | 30 y 45 escritos a mano | 30 de `reglas.json`; 45 al registro con su fuente o fuera |
| `targets.ts:579`, `nutrition-targets.ts:154` | 7 700 kcal/kg a mano | Al registro (la especificación §4.2 lo usa) |
| `targets.ts:734-736` | 0,5 %/semana como borde inferior, a mano | Al registro |
| `targets.ts:285` | Respaldo `?? 12` | Leer del registro, sin respaldo inventado |
| `diet.ts:491` | Respaldo `?? 0.3` para el tope de grasa | 0,35, o mejor sin respaldo |
| `diet.ts:497, 507` | ±5 % y margen ×0,95, a mano | Al registro (tolerancias de la §4.5) |
| `plan-edit.ts:245`, `plan-chat-actions.ts:131` | 1 200 kcal | `piso_kcal` por sexo |
| `routine-generation.ts:175-182` | Series 1–4, reps hasta 12/15, RIR 0–2, descanso desde 90 s | Ver la sección 2.2 de este informe |
| `generate-actions.ts:83-100` | Todo el bloque de reglas del prompt | Leído del registro |
| `method/lib/routine.ts:185` | 180 / 120 s y +30 s por serie | 3,5 / 2,5 min por serie (§5.2) |
| `method/lib/routine.ts:245-246` | 60 min por defecto, +10 min de margen | ±10 % del tiempo elegido (§5.7) |
| `method/lib/routine.ts:254` | 3–4 días | `dias_pesas_rango` [2, 5] |

**Contra los claims de `03-investigacion`**

Casi todos los claims dicen **«Pendiente de aprobación humana»**. Por la jerarquía de `00-LEEME.md`, la especificación (puesto 2) manda sobre ellos (puesto 4), salvo en seguridad. Estos son los choques que hay que decidir:

| Tema | Especificación / `reglas.json` | Claim | Más prudente |
|---|---|---|---|
| Grasa: tope | 20–35 % | NUT-005: banda 20–30 % (Helms 15–30 %) | El piso es igual (20 %). El tope de grasa no es un tema de seguridad: propongo 35 % |
| Factor sedentario | 1,4 | NUT-002: 1,2 | 1,2 da menos calorías. La especificación lo compensa con la recalibración a las 2–3 semanas. Propongo 1,4 más la recalibración, que es justo la corrección que pide el propio NUT-002 |
| Descanso | Mínimo 120 s en compuestos y 90 s en aislados | BIO-007: suelo de 60 s | La especificación es más conservadora: se usa la especificación |
| Fibra | 15–20 g/1000 kcal (mínimo 25 g/día) | NUT-006: 14 g/1000 | Compatibles: 15–20 lo cumple |
| Agua | 35 ml/kg (AGUA-01, «complemento») | NUT-007: parámetro de producto, grado D | Mismo valor; mostrarlo como parámetro de producto, no como evidencia |
| Disponibilidad energética | Alerta con menos de 30, para todos | NUT-008: los umbrales están descritos en mujeres; trasladarlos a hombres no está demostrado | Aplicar a todos y decir esa limitación en el aviso |
| Proteína | 1,6 por defecto, 2,0 en déficit | NUT-003: «sostenida con matiz» (punto de quiebre 1,62) | Compatibles |
| Proteína por comida | 25 g o 0,25 g/kg | GEN-001: 0,25 g/kg, «Incorporar» | Iguales |

---

## Plan por fases (pasos 2 a 9 de `PROMPTS_IMPLEMENTACION.md`)

Nada de esto rehace la app: cada paso extiende módulos que ya existen (`targets.ts`, `diet.ts`, `adjust.ts`, `routine.ts`, `generate-actions.ts`, `plan-chat-actions.ts`, `toolset.ts`, Evidencia).

### Paso 2 · Base de datos y registro de reglas

- Aplicar en una rama de Supabase las dos migraciones de la biblioteca. Antes de la segunda, buscar en `workout_plan_exercises` (y en las plantillas) los 51 ejercicios y proponer reemplazos. Copiarlas a `supabase/migrations/` con fecha nueva.
- Corregir el formato de `cientifica.md` (según tu decisión), copiar los 3 `.md` y `reglas.json`, correr `npm run metodo` y quitar `personalizacion.md` (sección 1.3).
- Completar `reglas.json` con los números que faltan (sección 1.1) y darle el formato de la §12 (valor por defecto, rango, unidad, nivel, fuentes). Propongo un campo nuevo por regla, sin romper los `id`.
- Un script siembra `formula_versions` desde `reglas.json` con `kb_version`; las filas v1 se desactivan.
- Tablas nuevas (con RLS): inventario de equipo, respuestas del cuestionario versionadas, `kb_version` y `seed` en el perfil y en los planes, columnas de rango de RIR y descanso (nuevas, sin tocar `target_rir`), y check-in con hambre y estrés.
- **Pruebas que van a cambiar:** `targets.test.ts:279-283` («nunca menos de 4 comidas»: con 3 pedidas, hoy da 4) y `knowledge.test.ts:31` (sin `GUIA_MD`).
- **Riesgos:** el archivo de etiquetas pesa 760 KB y actualiza por id, así que los ids de producción deben coincidir (consulta de control: 1 740). El borrado lógico de los 51 puede dejar huecos en rutinas activas. El Supabase gratis se pausa.

### Paso 3 · Registro, cuestionario e inventario

- Registro con la tabla 3.0, seguridad S1–S6 (agregar S4 y S5 y reescribir S6) e inventario por lugar con preajustes.
- Cuestionarios de rutina y de dieta precargados, «¿algo cambió?», resumen «Esto entendí de ti» y preguntas de la §6.4 (opcionales, con barra de «perfil completo»).
- Mantener las dos interfaces (`src/mobile` y escritorio).
- **Riesgo:** los usuarios actuales tienen `method_profile` con el formato viejo. Hay que migrar las respuestas, no pedirlas de nuevo.

### Paso 4 · Motor de nutrición

- Unificar los motores (sección 1.4). Agregar umbrales para mujeres, BIA-01, el piso de 1 500/1 200, SEG-DE-01 con aviso, proteína por fase y con mucha grasa, grasa con rango, 3 comidas con 0,25 g/kg, el factor 1,8, agua con entreno, ajustes por día y recalibración.
- Tolerancias de la §4.5 en el validador de la dieta. Pruebas de la §13.1 (cálculo, macros ±1 %, extremos y recalibración).
- **Riesgo:** a los usuarios actuales en déficit la proteína les sube de 1,6 a 2,0 g/kg, y a las mujeres puede cambiarles la fase. Se ofrece recalcular con el antes y el después; nunca cambia solo.

### Paso 5 · Motor de entrenamiento

- Pasar a código el split (2–5 días), el volumen por experiencia y prioridad, los huecos y la puntuación de candidatos con las columnas `_v2` y la semilla. La IA solo elige entre candidatos válidos y redacta el «por qué».
- Prescripción por rangos, sin tempo, y `checkRoutine` ampliado a toda la lista 5.7.
- Conservar las plantillas R1–R17 como referencia de estilo, no como molde.
- **Riesgos:** la cuota de Gemini (20 por día en 2.5-flash). Con huecos y candidatos en código, la IA hace menos trabajo y falla menos. Para 5 días no hay plantilla en `plantillas.md`: se arma desde los huecos.

### Paso 6 · Coaching

- Metas por serie con doble progresión, RIR con un toque, regreso tras una pausa y resumen de la sesión.
- Tarjetas del inicio por reglas (máximo 3) y check-in con hambre y estrés.
- Reglas de la §7.4 que faltan (crecimiento por nivel, hambre alta) y transiciones de fase. El modelo rápido solo redacta.

### Paso 7 · Copiloto y seguridad

- Validador único de la §9.1 en `method/lib/` que corre después de cada generación, cada propuesta y cada ajuste.
- Flujos de la §9.2 (modo sin números, S4/S5 sin rutina, casos especiales de S1/S2).
- Herramientas `propose_routine_change`, `recalculate_plan`, `log_food` y `log_workout`, y chat por rutina con el mismo flujo de confirmación de la dieta.
- Atribuir al método de Daniel Solís las reglas del coach.

### Paso 8 · Evidencia, créditos y base de conocimiento

- Créditos en Evidencia y en «Acerca de», fichas por tema y «Método vs ciencia» con filtros.
- Fragmentos etiquetados con búsqueda híbrida (según tu decisión sobre los embeddings), `kb_version` visible y aviso «Hay una actualización del método» en los planes.
- Etiquetas de ejercicios con `exercise_tag_references.csv`; las escalas 1–10 nunca se muestran como evidencia.

### Paso 9 · Pruebas finales

- Las pruebas de la §13, los 6 usuarios de ejemplo de la §13.2, la lista de la §14.1, y actualizar `DEFECTOS_CONOCIDOS.md` y `DECISIONS.md`.

---

## Decisiones que necesito de ti

1. **`cientifica.md`:** ¿corrijo el formato en `docs/contexto` (devolver los `###`), o adapto el parser de referencias a las negritas? Recomiendo corregir la fuente.
2. **`personalizacion.md`:** ¿la quito de la app y de Evidencia, sin poner la especificación en su lugar? Recomiendo que sí.
3. **Tope de grasa:** ¿35 % (especificación) o 30 % (NUT-005, pendiente de aprobación)? Recomiendo 35 %.
4. **Factor sedentario:** ¿1,4 (especificación) o 1,2 (NUT-002, pendiente)? Recomiendo 1,4 con recalibración a las 2–3 semanas.
5. **Masa libre de grasa para la disponibilidad energética:** ¿se calcula desde cualquier % de grasa registrado (InBody, usuario o estimado), marcándolo como aproximado, o solo desde una medición? Sin ese dato no se calcula.
6. **Gasto del ejercicio para ese chequeo:** ¿lo estimamos desde la rutina y el cardio registrados (necesita un valor con fuente en el registro), o lo pide el usuario?
7. **Menores de 18:** hoy el registro los bloquea. ¿Lo mantenemos (más prudente) o implementamos el modo para menores de la §9.2? Recomiendo mantener el bloqueo.
8. **Búsqueda semántica (RAG):** los embeddings tienen costo o cuota. ¿Empezamos con búsqueda de texto completo de PostgreSQL y dejamos los embeddings para después? Recomiendo empezar así.
9. **Valores sobrantes y faltantes de `reglas.json`:** ¿quito `proteina_delgado_grasa_pct` y agrego los números que faltan (sección 1.1) con la especificación como fuente?
10. **Sueño de 7 h para el déficit agresivo:** ¿lo conservamos aunque la tabla 9.1 no lo exija? Recomiendo conservarlo.
11. **Usuarios actuales:** cuando cambien los cálculos, ¿solo ofrecemos recalcular (aviso en Configuración y en el plan), o también mandamos un aviso push?
