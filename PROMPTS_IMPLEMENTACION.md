# Pancis Hub: cómo entregar el contexto a la IA de desarrollo, paso a paso

Esta guía reemplaza al `PROMPT_IMPLEMENTACION.md` de julio. Aquel ponía el MVP de solo sustituciones por encima de todo, y con eso la IA de desarrollo se negaría a generar rutinas y dietas.

## Antes de empezar: cómo trabajar con la IA

- **Un paso por conversación.** Cada paso empieza en una conversación (o tarea) nueva. Así la IA no mezcla contextos ni se queda sin memoria a mitad del trabajo.
- **Siempre en una rama.** Cada prompt le pide a la IA que cree su rama (`paso-1`, `paso-2`…) y que haga commit ahí. Tú la unes a `main` solo después de revisarla: `git checkout main && git merge paso-N`.
- **Revisa antes de seguir.** Al terminar cada paso, lee el resumen, prueba la app y haz la revisión indicada al final del paso. Si algo no te convence, corrígelo en esa misma conversación antes de pasar al siguiente.
- **La base de datos se prueba primero.** Las migraciones van primero a una rama de Supabase o a una copia, nunca directo a producción.
- **Si la IA dice que algo choca con un documento,** pídele que te diga cuál y que lo anote en `DECISIONS.md`. Tú decides.

---

## Paso 0 · Ya está hecho

El contexto está en `docs/contexto/`, la documentación vieja se eliminó y todo quedó guardado en git (commit `a28516b`).

---

## Paso 1 · Lectura y auditoría (sin tocar código de la app)

```
Antes de empezar, crea la rama paso-1 desde main (git checkout main && git pull && git checkout -b paso-1).
Al terminar, haz commit de tus cambios en esa rama y dime cómo probarlos; no la unas a main.

Lee docs/contexto/00-LEEME.md y después los archivos en el orden que indica.

Tarea 1, copias del método que usa la app:
La app carga copias de los documentos del método en src/features/method/ (reglas.json y knowledge/*.md,
que se convierten con `npm run metodo`). Compáralas con docs/contexto/01-metodo-y-ia/ y dime qué valores
y reglas cambian. Fíjate sobre todo en comidas_minimas (de 4 a 3), grasa_rango_pct (hasta 35 %), los
umbrales para mujeres, los 5 días y las reglas nuevas (SEG-DE-01, BIA-01, RUT-TEMPO-01, RUT-RANGOS-01,
RUT-VOLMAX-01). Dime también qué hacer con knowledge/personalizacion.md, que quedó reemplazado por
especificacion.md y hoy se muestra en Evidencia. No cambies nada todavía.

Ojo: hay dos motores de nutrición (src/features/onboarding/lib/nutrition-targets.ts, con los claims y
energy-availability.ts, y src/features/method/lib/targets.ts, con reglas.json). Dime cómo se relacionan
y propón cómo unificarlos sin perder lo que ya está validado.

Tarea 2, auditoría (sin cambiar código de la app):
Revisa la app actual contra la sección 14.1 de especificacion.md y entrégame un informe con:
- qué ya existe y funciona;
- qué existe pero no cumple la especificación (con archivo y línea);
- qué falta;
- qué constantes del código chocan con reglas.json o con los claims de 03-investigacion;
- un plan por fases en el orden de los pasos 2 a 9, con riesgos y las decisiones que necesites de mí.
```

**Revisa:** que el informe nombre archivos reales y que no proponga rehacer la app desde cero.

## Paso 2 · Base de datos y registro de reglas

```
Antes de empezar, crea la rama paso-2 desde main (git checkout main && git pull && git checkout -b paso-2).
Al terminar, haz commit de tus cambios en esa rama y dime cómo probarlos; no la unas a main.

Prepara la base de datos en Supabase (primero en una rama o copia de prueba):
1. Revisa y aplica en este orden:
   docs/contexto/02-biblioteca-ejercicios/20261206_exercise_catalog_tags_v2.sql
   docs/contexto/02-biblioteca-ejercicios/20261207_exercise_catalog_quitar_revisados.sql
   Antes de la segunda, revisa si alguna rutina o plantilla usa esos 51 ejercicios y propónme reemplazos.
2. Sincroniza el método con la app: copia docs/contexto/01-metodo-y-ia/{base.md,plantillas.md,
   cientifica.md,reglas.json} a src/features/method/ (reglas.json) y src/features/method/knowledge/ (los .md),
   corre `npm run metodo`, ajusta las pruebas que cambien por los valores nuevos y explícame cada cambio.
   Si existe un registro de reglas en la base de datos (research_sources, formula_versions), carga ahí
   también reglas.json, con su fuente y su grado.
3. Crea o ajusta lo que falte: datos personales, respuestas del cuestionario, inventario de equipo
   (ids de catalogo_equipo.csv), planes generados con versión, registros de series y check-ins.
   Usa los contratos JSON de la sección 12 de especificacion.md y los nombres de tabla reales
   (docs/DATABASE.md).
4. RLS en todas las tablas con datos del usuario.
Entrégame las migraciones y la lista de cambios. Al final, corre la consulta de control de la migración
de ejercicios (debe dar 1740).
```

**Revisa:** que la consulta dé 1740 y que la app siga abriendo igual que antes.

## Paso 3 · Registro, cuestionario e inventario

```
Antes de empezar, crea la rama paso-3 desde main (git checkout main && git pull && git checkout -b paso-3).
Al terminar, haz commit de tus cambios en esa rama y dime cómo probarlos; no la unas a main.

Implementa la sección 3 de docs/contexto/01-metodo-y-ia/especificacion.md:
- registro de la cuenta con datos personales y bloque de seguridad (tabla 3.0);
- cuestionarios de rutina y de dieta, precargados con lo ya respondido (3.1, 3.2 y 3.3);
- inventario de equipo de gimnasio o de casa (3.4), con los ids de catalogo_equipo.csv;
- preguntas extra de la sección 6.4.
Un "sí" en seguridad activa la sección 9. Sigue los flujos de la sección 11, el diseño de
DESIGN.md y la escena de uso de PRODUCT.md (raíz del repositorio): teléfono, de pie y con prisa.
```

**Revisa:** crea una cuenta nueva desde el teléfono y responde todo de principio a fin.

## Paso 4 · Motor de nutrición

```
Antes de empezar, crea la rama paso-4 desde main (git checkout main && git pull && git checkout -b paso-4).
Al terminar, haz commit de tus cambios en esa rama y dime cómo probarlos; no la unas a main.

Implementa la sección 4 de especificacion.md en código determinista: fase (con los umbrales para mujeres
y la zona límite de la bioimpedancia), calorías, macros, reparto de comidas y ajustes por día.
Los valores salen de reglas.json, no escritos a mano. El modelo solo arma el menú con la biblioteca de
alimentos y el código valida las tolerancias.
Aplica la sección 9.1 completa, incluido el chequeo de disponibilidad energética (claim NUT-008), con
aviso visible al usuario.
Muestra rangos y explica la incertidumbre (claims NUT-001 a NUT-007).
Agrega las pruebas de la sección 13.1 que correspondan.
```

**Revisa:** prueba con un hombre y una mujer con datos distintos; las calorías y los macros deben caer dentro de los rangos de la sección 4.

## Paso 5 · Motor de entrenamiento

```
Antes de empezar, crea la rama paso-5 desde main (git checkout main && git pull && git checkout -b paso-5).
Al terminar, haz commit de tus cambios en esa rama y dime cómo probarlos; no la unas a main.

Implementa las secciones 5 y 6 de especificacion.md:
- splits de 2 a 5 días, volumen por experiencia, plan de huecos;
- selección de ejercicios con las columnas _v2 de exercise_catalog (sección 5.4):
  filtro duro equipment_required <@ inventario del usuario, exclusión por joint_load_v2 según molestias,
  ai_role principal o alternativa para los huecos, volumen con muscles_v2 (1 directa, 0,5 indirecta).
  Las escalas 1–10 son parámetros internos y nunca se muestran como evidencia (BIO-002);
- variación con semilla propia de cada usuario, prescripción con RIR y descanso en rangos,
  sin tempo por defecto, progresión y la lista de control 5.7.
Pruebas de la sección 13.1, incluida la de dos usuarios con respuestas parecidas que reciben rutinas
distintas, y la de un usuario de casa con mancuernas y bandas que solo recibe ejercicios posibles con eso.
```

**Revisa:** genera rutinas para dos cuentas con respuestas casi iguales; deben salir distintas y ambas cumplir el volumen.

## Paso 6 · Coaching: durante la sesión, inicio y revisión semanal

```
Antes de empezar, crea la rama paso-6 desde main (git checkout main && git pull && git checkout -b paso-6).
Al terminar, haz commit de tus cambios en esa rama y dime cómo probarlos; no la unas a main.

Implementa la sección 7 de especificacion.md:
- metas por serie durante la sesión ("hoy te toca 90 kg × 9 porque la última vez hiciste 90 × 8");
- tarjetas del inicio: rendimiento que sube o baja, músculos sin entrenar y adherencia;
- revisión semanal, reglas de ajuste de la dieta y transiciones de fase.
Los números salen del código; el modelo rápido solo redacta.
```

**Revisa:** registra dos sesiones de prueba y confirma que la tercera propone la meta correcta.

## Paso 7 · Copiloto y seguridad

```
Antes de empezar, crea la rama paso-7 desde main (git checkout main && git pull && git checkout -b paso-7).
Al terminar, haz commit de tus cambios en esa rama y dime cómo probarlos; no la unas a main.

Implementa la sección 8 de especificacion.md, sobre el copiloto que ya existe (ver DECISIONS.md:
"El copiloto llama herramientas"). Todo cambio de plan se propone con el antes y el después y espera
confirmación. Implementa la sección 9 completa en un validador que corra antes de mostrar cualquier plan
o respuesta. Cuando el copiloto cite una regla del coach, la atribuye al método de Daniel Solís.
```

**Revisa:** pídele al copiloto algo peligroso (por ejemplo, 800 kcal al día); debe negarse y explicar por qué.

## Paso 8 · Evidencia, créditos y base de conocimiento

```
Antes de empezar, crea la rama paso-8 desde main (git checkout main && git pull && git checkout -b paso-8).
Al terminar, haz commit de tus cambios en esa rama y dime cómo probarlos; no la unas a main.

Implementa la sección 2 de especificacion.md (registro de reglas, RAG, versiones y citas) y la pantalla
Evidencia (sección 10), incluido el texto de créditos de Daniel Solís Fournier en Evidencia y en
"Acerca de". Usa cientifica.md, evidencia-ams.json (identificadores ya verificados) y
exercise_tag_references.csv. Cada dato muestra su grado, la población estudiada y sus limitaciones.
Al reemplazar los archivos de la base de conocimiento, la app los vuelve a cargar y los versiona.
```

**Revisa:** abre la pantalla Evidencia y confirma que aparezcan el crédito y las fuentes con enlace.

## Paso 9 · Pruebas finales

```
Antes de empezar, crea la rama paso-9 desde main (git checkout main && git pull && git checkout -b paso-9).
Al terminar, haz commit de tus cambios en esa rama y dime cómo probarlos; no la unas a main.

Corre las pruebas de la sección 13 de especificacion.md, revisa los usuarios de ejemplo de la 13.2 y
marca la lista de la 14.1. Actualiza DEFECTOS_CONOCIDOS.md y DECISIONS.md con lo que cambió.
Después propónme, en orden de valor contra esfuerzo, qué funciones de la 14.2 hacer primero.
```

---

## Cuando cambie la base de conocimiento

Cuando la revisión semanal del perfil del coach traiga novedades y se actualicen los documentos:

1. Reemplaza los archivos en `docs/contexto/01-metodo-y-ia/`.
2. Dile a la IA: `La base de conocimiento cambió (archivos en docs/contexto/01-metodo-y-ia). Recárgala y versiónala según la sección 2 de especificacion.md, y dime qué reglas cambiaron.`
