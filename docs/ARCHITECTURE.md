# Arquitectura tecnica

## Objetivo

Definir una base mantenible para construir Pancis Hub como PWA multiusuario, segura y preparada para evolucionar hacia un producto comercial.

## Principios

- Separar UI, logica de negocio, validaciones y acceso a datos.
- Mantener datos personales bajo control de propietario.
- Preferir calculos puros testeables para nutricion, equivalencias, recetas y progreso.
- Evitar decisiones automaticas irreversibles sobre objetivos del usuario.
- Conservar historicos cuando cambien alimentos, objetivos o planes.
- Implementar primero versiones simples, reales y seguras antes de ampliar automatizacion.

## Stack

- Next.js App Router.
- React con TypeScript estricto.
- Tailwind CSS y componentes shadcn/ui compatibles.
- Supabase Auth, PostgreSQL y Storage privado.
- Server Actions o Route Handlers para operaciones sensibles.
- Zod para validacion compartida.
- React Hook Form para formularios.
- Recharts para visualizaciones.
- Vitest, React Testing Library y Playwright.

## Capas

### Presentacion

Componentes visuales reutilizables en `src/components/`. No deben contener consultas complejas ni reglas de negocio extensas.

### Dominio

Cada modulo vive en `src/features/<dominio>/` con sus componentes, acciones, schemas, tipos y utilidades locales.

Dominios iniciales:

- `auth`
- `onboarding`
- `dashboard`
- `nutrition`
- `foods`
- `recipes`
- `training`
- `progress`
- `checkins`
- `academy`
- `assistant`
- `settings`
- `method`: el Método AMS. `method/lib/targets.ts` es el **único motor de
  nutrición** desde el paso 4 (fase, calorías, macros, comidas, agua y los
  límites de la §9.1); se apoya en `energy.ts` (basal y edad),
  `energy-availability.ts` (SEG-DE-01), `recalibration.ts` (CALC-RECAL-01) y
  `day-adjustments.ts` (§4.6). Lee todos sus números de `reglas.json`.

### Librerias compartidas

`src/lib/` contendra utilidades transversales:

- cliente Supabase de navegador y servidor;
- calculos de macros;
- formula de equivalencias;
- tendencias y promedios moviles;
- sanitizacion y errores;
- helpers de PWA;
- formatos de fecha, unidades e i18n.

### Datos

El acceso a Supabase debe pasar por funciones tipadas. Las mutaciones privadas se ejecutaran en servidor cuando sea necesario para validar propietario y reglas de negocio.

## Autenticacion y autorizacion

- Supabase Auth sera la fuente de identidad.
- Las tablas privadas tendran `user_id` y politicas RLS.
- Las tablas de catalogo podran ser publicas de lectura y restringidas para escritura administrativa.
- La UI nunca debe asumir autorizacion solo por ocultar controles.

## Internacionalizacion

La primera version usara `es-419`. La arquitectura debe dejar textos centralizables, formatos regionales y unidades editables, pero no se implementaran traducciones completas en el MVP.

## PWA y offline

La aplicacion debe ser instalable. El soporte offline sera limitado:

- cache de shell de aplicacion y recursos estaticos;
- lectura de contenido no sensible previamente cacheado;
- estado claro de conexion;
- cola de sincronizacion solo para datos permitidos;
- no almacenar fotografias, mediciones corporales o diarios sensibles en `localStorage`.

## Asistente contextual

El asistente tendra una interfaz y una capa de abstraccion:

- `AssistantProvider` o servicio equivalente;
- proveedor deterministico demo mientras no exista API real;
- prompts o reglas con limites explicitos;
- respuestas con observacion, interpretacion, confianza, accion, alternativa, motivo y reevaluacion;
- ninguna clave expuesta en frontend.

### Copiloto y seguridad (paso 7, especificación §8 y §9)

- **Ilustraciones del equipo** (`features/method/equipment-art/`): un SVG
  por pieza de `equipment_items` en `svg/`, `art.generated.ts` generado con
  `npm run equipo` y `<EquipmentArt id size decorative>`. En tamaño chico el
  trazo engruesa (`.eq-art[data-small]`).
- **Validador único** (`features/method/lib/hard-limits.ts`): calorías
  mínimas, disponibilidad energética, velocidad de pérdida, elegibilidad del
  agresivo, grasa mínima, tope de proteína, días y volumen, y suplementos.
  Lo llaman `calculateMethodTargets`, `proposeChange` (check-in),
  `checkPlan` (chat de la dieta), `applyDayAdjustment`, `checkRoutine`, la
  generación de rutina, el chat de la rutina y el detector de pedidos. Todas
  las cifras salen de `reglas.json`.
- **Pedidos peligrosos** (`features/assistant/lib/dangerous.ts`): antes del
  modelo, en el copiloto y en los dos chats de plan. Traduce el pedido a
  cifras, lo valida y responde con la negativa, el porqué y la alternativa;
  ante dolor en el pecho, mareo o desmayo: parar y buscar atención médica.
- **Citas** (`features/assistant/lib/citations.ts`): las fuentes mostradas
  son solo las que dio el servidor, y del texto se quita toda cita (autor y
  año, PMID, DOI) que no esté en `research_sources`.
- **Herramientas de plan** (`server/tools/plan-tools.ts`):
  `propose_routine_change`, `recalculate_plan`, `log_food` y `log_workout`.
  Proponen; la persona confirma.
- **Chat de la rutina** (`/entrenamiento/chat`): `training/routine-chat.ts`
  (núcleo compartido con la herramienta) y `routine-chat-actions.ts`; las
  fotos de la rutina y su escritura viven en `training/plan-snapshot.ts`.
- **Guía de la rutina** (entreno-mejoras): `method/lib/routine-guide.ts`
  (puro: series por músculo contra la meta de la §5.2, sin cubrir, minutos,
  énfasis, lista 5.7 y `compareGuides` para el antes y el después),
  `training/routine-guide.ts` (contexto de la persona y borrador → foto) y
  `training/routine-guide-actions.ts` (`guideDraft`, `previewSessionSwap`,
  `exercisesForGroup` con solo lo posible con su equipo, `methodPrescriptions`
  y `createManualRoutine`). En el teléfono: `guide-ui.tsx` (panel, barras,
  tabla antes/después, miniatura), `muscle-picker.tsx`, `manual-builder.tsx`
  (`?vista=rutinas&paso=manual`) y `ask.ts` («Preguntar» →
  `/entrenamiento/chat?plan=&ejercicio=&volver=`).
- **Sesión en el teléfono**: se puede volver y saltar entre ejercicios (anillo
  → lista), corregir una serie hecha (`updateSet`, solo con la sesión
  abierta) y, al terminar con pendientes, se avisa antes del resumen.
- **Modo sin números** (S6): el layout pone `data-sin-numeros`; el CSS oculta
  lo marcado con `data-numeros` y muestra `data-solo-sin-numeros`.

### Base de conocimiento y evidencia (paso 8, especificación §2 y §10)

- **Fragmentos** (`features/method/lib/knowledge-chunks.ts`, puro): parte los
  tres documentos, marca las secciones críticas, busca en memoria
  (`searchChunksLocal`) y resuelve citas contra el catálogo
  (`citedInCatalog`).
- **Servicio** (`features/method/knowledge-store.ts`, servidor): indexa la
  huella `KB_DOCS_HASH` en PostgreSQL al primer uso y busca con `kb_buscar`;
  si falla, en memoria. `retrieveKnowledge` arma el contexto del copiloto
  (método + evidencia del mismo tema, con sus fuentes del catálogo). El
  copiloto lo usa en cada pregunta y tiene la herramienta `search_knowledge`.
- **Versión** (`knowledge/version.generated.ts`, de `npm run metodo`):
  `KB_VERSION`, `KB_DOCS_HASH`, `KB_UPDATED`. Separada de los documentos para
  que la lean componentes de cliente.
- **Aviso de actualización** (`method/lib/method-update.ts` puro,
  `method-update-query.ts` lee el registro por `kb_version`): en Nutrición →
  Plan y en Entrenar, escritorio y teléfono.
- **Evidencia**: `/evidencia/ciencia` (`evidence/science-library.ts` +
  `lib/science-topics.ts`), nombres de reglas en `lib/evidence/rule-labels.ts`,
  créditos en `method/credits.ts` y `method/components/method-credits.tsx`.
- **Respaldo muscular** (`training/lib/muscle-backing.ts`): `muscles_v2` +
  `tag_confidence` + `tag_sources` con las citas de
  `training/exercise-tag-references.json` (generado por `npm run metodo`).

## Observabilidad y auditoria

El MVP debe registrar eventos administrativos y cambios relevantes cuando corresponda en `audit_logs`. Los errores del usuario deben mostrarse sin filtrar detalles internos ni secretos.

## Fases

1. Documentacion y arquitectura.
2. Fundamentos de aplicacion.
3. Supabase, RLS, auth, perfil y onboarding.
4. Modulos MVP.
5. Calidad, PWA, accesibilidad, rendimiento y despliegue.
