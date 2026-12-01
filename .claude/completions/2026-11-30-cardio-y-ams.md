# Cardio y renombre DSF → AMS (2026-11-30)

- Cardio: tabla `cardio_sessions` (migración 20261201000000, aplicada sólo en
  local). `src/features/cardio/`: `lib/met.ts` (12 actividades con MET y código
  del Compendium 2011, intensidad por prueba del habla, ranking «¿qué quema
  más?»), `queries.ts` (semana lun–dom, peso más reciente o 70 kg),
  `actions.ts` (log/delete/restore; kcal se calculan en el servidor).
  UI: `CardioCard` en Entrenar › Hoy, meta 2–3 sesiones/semana del método.
- DSF → AMS en todo texto visible, prompts, base.md (regenerado con
  `npm run metodo`) y comentarios. Identificadores internos guardados en DB
  (`method: "dsf"`, `dsf_function`, `metodo-dsf:`) y migraciones aplicadas sin
  tocar. Historial de chats en prod conserva «DSF».

## Documentos del método (misma fecha)
- base.md y plantillas.md reemplazados por los del usuario (autor: Adrian
  Masís Salazar). Nueva `knowledge/personalizacion.md` (guía de la app),
  exportada como GUIA_MD; no va a la IA.
- Lector: `/evidencia/metodo` (índice, búsqueda por servidor `?q=`, sección
  `?doc=&s=`), móvil y escritorio. `lib/markdown.ts` (parser propio, sin
  HTML), `components/method-markdown.tsx`, estilos `.method-doc`/`.method-toc`
  en globals.css. Ruta añadida a MOBILE_READY. Entrada «Documento principal»
  arriba en Evidencia (móvil y escritorio).

## Paso 1 de la guía: motor de fase y calculadora (2026-12-01)
- `src/features/method/reglas.json` (versión 2026.11.30): valores y reglas con
  ID/tipo/fuente/desde. `lib/targets.ts` lee todo de ahí.
- Cambios: factor 1,7 híbrido / 1,55 con 10.000 pasos y 3+ días / 1,4; mantenimiento
  redondeado a 50; crecimiento +150; agresivo solo con macros + sueño ≥7 h +
  estrés no alto; diciembre 18 dic–4 ene y sin empezar déficit si faltan <14
  días; piso = BMR (antes 1,1×BMR). Desviaciones documentadas en el encabezado.
- Salida nueva: bmr, activityFactor, factorReason, stepsAreGoal, steps (tabla),
  stepsComparison, timeline, decisions (con regla), rulesVersion. Se guardan
  en calculation_inputs al crear/aceptar objetivos.
- UI: `components/method-calculation.tsx` («Cómo se calculó») en el onboarding
  y en la propuesta de recálculo (escritorio y Editar perfil en móvil).
- Pruebas: casos de la Guía §13 (Adrian 2500/2000/106/44/294; sin pasos
  2250/1750/244; 30 % agresivo rechazado; línea de tiempo 55,4/63,0/61,6, 8–14 sem).

## Pasos 2–6 de la guía de personalización (2026-12-01)

**Paso 2 — Cuestionario (§2).** `lib/profile.ts` suma fase actual, si cuenta macros, compromiso de pasos, equipo, lesiones (→ `injuryList`), deporte, cocina, comer afuera, presupuesto, tendencia de peso, evento, salud (embarazo, TCA, medicación, condición → SEG-DERIVAR-01: mantenimiento y derivar) y avisos del coach. `lib/questionnaire.ts` es el cuestionario como datos; `/configuracion/metodo` (FormScreen en el teléfono), tarjeta en Configuración, fila «Perfil del método» en el perfil móvil y paso nuevo en el onboarding.

**Paso 3 — Generador de dieta (§5).** Migración `20261201000100`: 41 alimentos del método como alimentos globales verificados (UUIDv5 del slug) y `diet_templates.generation`. `lib/foods.ts`, `lib/diet-templates.ts` (D1–D17 sin D9), `lib/diet.ts` (exclusiones, estructura, porciones, validador DIET-*). `/nutricion/generar`: IA (Gemini «rápido», 3 intentos con los errores del validador) o plantilla; guarda como plan activo con versión.

**Paso 4 — Check-in semanal (§8).** Migración `20261201000200`: `daily_checkins.steps`. `lib/adjust.ts` (motor §8.2–8.3 con reglas AJ-*), `checkin.ts`, `checkin-actions.ts` (aplicar con verificación en servidor, registro diario). Tarjeta arriba de Progreso (escritorio y teléfono).

**Paso 5 — Chat del plan (§16) e importar de un coach (§6).** Migración `20261201000300`: `plan_proposals` (ops, estado, alcance, versión antes/después, `applied`) y `plan_chat_messages`. `lib/plan-edit.ts`: operaciones (gramos/quitar/agregar/reemplazar), diff, lista de control con guardarraíles relativos al plan de antes (§16.4), ajuste mínimo para el plan de un coach (solo porciones; aceite si no trae grasa). `plan-chat-actions.ts`: la IA propone con un esquema plano (Gemini no maneja uniones discriminadas), el servidor valida; Confirmar/Editar/Descartar; «sí» escrito solo vale si la app preguntó «¿Confirmas?» (§16.11); versiones antes/después y Deshacer = restaurar versión. `/nutricion/chat` (+ `?revisar=1` tras guardar el plan del coach). Entradas: menú de Nutrición, cabecera de dieta, botón «Chat» en el plan del teléfono.

**Paso 6 — Chat diario (§14).** `lib/daily-context.ts` arma el [CONTEXTO DEL USUARIO] (fase/semana, lo que queda hoy, promedios, check-in, perfil) para el copiloto; prompt con las reglas del chat diario; botones de acción (`assistant/lib/reply-actions.ts`, la IA elige claves, la app pone destino). Avisos proactivos (`lib/proactive.ts`, máx. 1 al día, «Entendido» / «No mostrar avisos», se reactivan en el perfil del método) en Hoy (teléfono y escritorio). §14.8: con objetivos del método el ajuste por entreno queda apagado por defecto y en déficit no se puede encender.

**Documento base actualizado (dic 2026).** `knowledge/base.md` reemplazado por la versión nueva (0B base científica, 11B videos, 14 directorio); el autor se dejó como AMS. Jerarquía nueva: la 0B es la base; si el coach la contradice, gana la evidencia. `knowledge.ts`: ids `ciencia`, `videos`, `videos-detalle`, `directorio`; la 0B viaja en el núcleo sin enlaces ni columna de fuente (~11 k caracteres); `directorio` y `videos-detalle` no se mandan a la IA. Prompt del copiloto actualizado. Plantillas sin cambios.

**Desvíos a conocer.** Proteína del validador de dieta = animal + whey (§5.3); «llega a tu meta de pasos» antes de sumar +2500; diciembre solo bloquea empezar un déficit; guardarraíl médico del cuestionario; guardarraíles del chat relativos al plan de antes.

**Verificación.** tsc, eslint, 949 tests, `next build`; capturas de chat (propuesta, «aplícalo» → «sí», Confirmar → Deshacer), revisión de coach, avisos, copiloto con botones, lector de Evidencia.
