# 2026-11-25 · Método DSF como base de la IA y de los cálculos

Decisión del usuario: el Método DSF es la base de todas las recomendaciones
de la app. La biblioteca de evidencia queda para explicar el porqué.

## Qué se hizo

- `src/features/method/knowledge/*.md`: los dos documentos, tal cual. Se
  editan ahí y se corre `npm run metodo` (genera `content.generated.ts`; una
  prueba falla si no coinciden).
- `method/lib/knowledge.ts`: parte los documentos por sección (núcleo §0–§1
  siempre en el prompt; temas por disparadores; R1–R17 y D1–D17 por id).
- Copiloto (`assistant/actions.ts`): la regla SOLO EVIDENCIA pasó a MÉTODO
  DSF; `metodoRelevante` en el payload; herramienta `consultar_metodo`; las
  secciones salen como fuentes «Método DSF — …». Las cifras que manda el
  método se explican con `method/lib/assistant.ts`, no con `formula_versions`.
- `method/lib/targets.ts`: fase por % de grasa (sección 3) y objetivos de la
  sección 4. La usan el onboarding, su vista previa y el recálculo de
  Configuración. El perfil guarda el objetivo que la persona quiere; la fase
  va en `nutrition_targets.calculation_inputs.phase`.
- Rutinas: el cuestionario (escritorio y móvil) pregunta días (2–4), minutos,
  deporte y grupo rezagado; `pickMethodTemplate` elige R1–R17;
  `exercise-hints.ts` traduce los ejercicios de la plantilla al catálogo.
- Prescripción y analizador con las reglas del método (2 × 6–10, 0–2 RIR,
  descansos de 2–5 min; «volumen bajo» desde 4 series).
- Migración `20261125000000_metodo_dsf_perfil.sql`: `profiles.method_profile`.

## Verificado

- 808 pruebas, tipos y lint en verde.
- En local: el copiloto corrige 2,2 g/kg y el carb cycling con el método;
  Configuración propone los objetivos nuevos con su fase; una R1 generada
  sale con los ejercicios del coach y 2 × 6–10.

## Pendiente

- Aplicar la migración en producción ANTES de desplegar (el onboarding
  escribe `method_profile`).
- Planes de comida desde las plantillas D1–D17 (hoy solo el copiloto las lee).
- Los umbrales de % de grasa del método son de hombres; en mujeres la fase
  sale del objetivo.

## Segunda parte · Notas para la IA y criterio

- Paso final «Notas para la IA» en el cuestionario de rutina (escritorio y
  móvil), en el onboarding y como tarjeta en Configuración. Viven en
  `profiles.method_profile.notes` (sin migración nueva).
- `method/notes-analysis.ts`: la IA lee las notas una vez (cuando cambian)
  contra todo el método salvo las R, y devuelve ítems con encaje
  (encaja / con ajuste / choca / no lo trata) y las secciones que lo
  respaldan. `notes-method.ts` descarta secciones inventadas; sin sección
  válida, el ítem queda como «no lo trata». `notes.ts` es liviano (cliente).
- El copiloto recibe `personalNotes` y un bloque CRITERIO; el generador de
  rutinas recibe las notas de entrenamiento/hábitos/salud.
- Onboarding: el análisis corre con `after()` para no demorar la entrada.
- Verificado en local: avena → 40–60 g post-entreno (D1); «6 días» → choca,
  la rutina mantuvo R2 de 4 días y lo explicó; el copiloto armó el desayuno
  con avena por las notas. Datos del demo restaurados.
- El documento base se actualizó (Desktop/DSF Coaching, 25 nov 23:26: 4 bases
  de nutrición, 5 pilares de hipertrofia, testosterona, glosario 101).
  La fuente vigente de los documentos es esa carpeta, no Descargas.
