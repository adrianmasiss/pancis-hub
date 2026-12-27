# Pancis Hub — Especificación del motor de IA (Método AMS)

Dec 6, 2026 · @Adrian

## 0. Para quién es este documento y cómo usarlo

Este documento es para la IA que desarrolla Pancis Hub. Explica cómo deben funcionar los motores de IA de la app (nutrición, entrenamiento, copilot y ajustes) usando el Método AMS como base. Crédito: el Método AMS es la forma en que Pancis Hub aplica el método del coach Daniel Solís Fournier (DSF Coaching, @dansolfou), tomado de su material público, completado con evidencia científica y adaptado por Adrian Masís Salazar. Pancis Hub no está afiliado a DSF Coaching ni cuenta con su aval. No es contenido para el usuario final: es la especificación de producto y lógica que hay que implementar, revisar y perfeccionar en el código.

**Objetivo del producto:** que cada usuario reciba un plan de nutrición y entrenamiento hecho a su medida, basado en el Método AMS y respaldado por evidencia científica. Dos personas con respuestas parecidas no deben recibir planes copiados; cada plan debe poder explicarse y citarse.

**Los 3 archivos de contexto (la base de conocimiento)**

| Archivo | Qué es | Rol en la app |
| --- | --- | --- |
| `1_Metodo_AMS_Base_de_conocimiento_IA.md` | El método del coach: reglas, fases, cálculos, entrenamiento, recuperación, glosario y Q&A | **Documento principal.** Define las reglas por defecto, el estilo y la voz del coach |
| `2_Metodo_AMS_Plantillas_rutinas_y_comidas.md` | 17 rutinas (R1–R17), 17 planes de comida (D1–D17), tabla de alimentos y guía para crear nuevos | Ejemplos de referencia y piezas para armar planes; no se copian tal cual |
| `3_Metodo_AMS_Base_cientifica.md` | Evidencia verificada por tema, con niveles A/B/C/X, límites de seguridad, contraste con el método (sección 11) y referencias | Define los **rangos permitidos** y los **límites duros**, y es la fuente de la pantalla Evidencia |

**Jerarquía para resolver conflictos (implementarla tal cual)**

1. **Seguridad primero.** Los límites duros de la sección 9 de este documento y las correcciones de seguridad de la base científica siempre ganan. Por ejemplo: vitamina D, magnesio, hormonas, calorías mínimas y velocidad máxima de pérdida.
2. **El método define el valor por defecto.** Si la regla del coach cae dentro del rango que respalda la evidencia, se usa la regla del coach. Ejemplos: proteína de 1,6 g/kg, grasas al 20 %, descansos de 3 min.
3. **La evidencia define los bordes.** Si la regla del coach se sale del rango respaldado, se ajusta al valor válido más cercano y se mantiene el estilo del coach. Ejemplo: el tope de 10 series por semana se toma como punto de partida, no como máximo.
4. **La personalización se mueve dentro del rango.** El motor parte del valor por defecto del coach y lo ajusta según el perfil de la persona, sin salirse del rango de la evidencia.
5. **Opiniones sin evidencia** (columna "Sin evidencia" de la sección 11 de la base científica): se pueden usar como preferencia de estilo, pero nunca como regla obligatoria ni como argumento de salud.

**Otros documentos del repositorio (revisión del 7 de diciembre de 2026).** Si el proyecto tiene documentación anterior (`spec/` y `docs/` de julio, `docs/investigacion/` con los claims NUT, BIO, GEN, EQ y BIA), manda esta especificación en el alcance y la lógica de los motores. Esa documentación anterior definía un MVP de solo sustituciones, sin generación de planes; ese límite queda superado. Lo que sigue vigente de ella: el motor de sustituciones "solo por hoy", la plataforma de datos de alimentos, el registro de cambios, la biometría y su política de incertidumbre, el gobierno científico (claims con grado, población y limitaciones) y las decisiones técnicas ya tomadas en el código. Los claims de investigación siguen siendo la auditoría de cada constante: si un valor de esta especificación choca con un claim ya aprobado, gana el más prudente y se anota la decisión.

**Cómo debe usar este documento la IA desarrolladora**

- Leer primero las secciones 0–2 de este documento, después los 3 archivos de contexto completos.
- Revisar el código actual contra cada sección (la sección 14 tiene la lista de control).
- Implementar los cálculos de forma determinista, en código y no dentro del prompt. El modelo de lenguaje decide y explica; las fórmulas no las inventa.
- Si algo de este documento choca con lo que ya existe en la app, conservar lo que funcione bien y anotar la decisión.
- La base de conocimiento va a crecer cada semana. Nada de lo que dicen los archivos debe quedar escrito a mano dentro del código (ver la sección 2).

## 1. Principios del motor

El motor debe cumplir 8 principios. Si una función de la app no cumple alguno, hay que corregirla.

1. **Personalizado, no copiado.** El plan sale del perfil completo de la persona (sección 3), no solo de "objetivo + días". Dos usuarios pueden coincidir en el resultado si sus perfiles de verdad son iguales, pero no por usar plantillas fijas.
2. **Rangos, no números únicos.** Cada variable tiene un valor por defecto del coach y un rango válido de la evidencia. El motor elige dentro del rango y guarda por qué eligió ese valor.
3. **Cálculo en código, criterio en el modelo.** Calorías, macros, volumen y progresiones se calculan con funciones deterministas y probadas. El modelo de lenguaje elige entre opciones válidas, adapta y explica, pero nunca inventa un número fuera de las reglas.
4. **Explicable y citado.** Cada decisión importante tiene un "por qué" corto en lenguaje simple y un enlace a la regla del método y a la evidencia que la respalda.
5. **Seguro por diseño.** Los límites duros (sección 9) se validan en código después de que el modelo genera algo. Si el resultado los viola, se corrige o se rechaza antes de mostrarlo.
6. **Adaptativo.** El plan no es fijo. Se ajusta con datos reales: tendencia de peso, cargas, adherencia, sueño y cómo se siente la persona (sección 7).
7. **El usuario manda, con confirmación.** El usuario puede cambiar cualquier cosa desde el chat o a mano. La IA propone el cambio, muestra el antes y el después y espera confirmación antes de aplicarlo.
8. **Actualizable.** Cuando la base de conocimiento cambia, los motores usan la versión nueva sin reescribir código. Los planes existentes muestran un aviso si una regla que usaban cambió.

**Transparencia obligatoria:** toda rutina o dieta creada por la IA se marca como "Creada por IA con el Método AMS". Siempre se aclara que no reemplaza a un profesional de salud. Las rutinas y planes importados del coach o del nutricionista se marcan aparte y la IA no los modifica sin permiso.

## 2. Arquitectura de conocimiento

La base de conocimiento tiene dos capas. La primera es un **registro de reglas estructuradas** que usa el código. La segunda son los **documentos completos**, que usa el modelo de lenguaje para explicar y responder. Las dos salen de los mismos 3 archivos y llevan el mismo número de versión.

**Capa 1: registro de reglas (para el código)**

- Extraer de los 3 archivos cada regla con números a un archivo de configuración versionado, por ejemplo `rules/ams_rules.v1.json`. El formato está en la sección 12.
- Cada regla tiene: id, tema, valor por defecto del coach, rango válido (mínimo y máximo), unidad, condiciones de uso, nivel de evidencia y referencias.
- Ejemplos de reglas: `protein_g_per_kg` (defecto 1,6; rango 1,6–2,2; en déficit 1,9–2,4), `fat_pct_kcal` (defecto 20; rango 20–35), `weekly_hard_sets_per_muscle` (defecto 10; rango 8–20), `rest_compound_sec` (defecto 180; rango 120–300), `vitamin_d_iu_max` (600 sin indicación médica).
- Los motores leen los valores del registro, nunca de constantes escritas en el código. Al actualizar la base, se actualiza el registro y sube la versión.

**Capa 2: documentos para el modelo (RAG)**

- Dividir los 3 archivos en fragmentos por sección y subsección (300–800 palabras), sin cortar tablas.
- Etiquetar cada fragmento con: archivo, sección, tema (nutrición, entrenamiento, sueño, suplementos, fases, alimentos), tipo (regla del coach, evidencia, plantilla, Q&A, glosario) y versión.
- Guardar embeddings y usar búsqueda híbrida: semántica más palabras clave. Muchos términos son específicos, como "RIR", "doble progresión" o "gallo pinto".
- En cada respuesta o generación, recuperar los fragmentos del método **y** los de evidencia del mismo tema. El prompt siempre lleva los dos.
- Las secciones cortas y críticas se incluyen siempre, sin pasar por la búsqueda. Son: jerarquía de conflictos, límites de seguridad, la tabla resumen de la base científica (sección 10) y la tabla de contraste (sección 11).

**Versiones y actualizaciones semanales**

- Cada vez que se actualizan los archivos, el proceso es:
  1. Volver a indexar los documentos.
  2. Regenerar el registro de reglas.
  3. Correr las pruebas de la sección 13.
  4. Publicar la versión nueva.
- Cada plan guarda la versión de la base con la que se creó. Si una regla que el plan usa cambió, el plan muestra "Hay una actualización del método" y ofrece recalcular. Nunca se cambia el plan sin avisar.
- Mostrar en la app la fecha de la última actualización de la base.

**Citas**

- Cada referencia de la sección 12 de la base científica se carga como un objeto `source`: id, autores, año, título, revista, enlace, nivel y temas. Las reglas apuntan a esos ids.
- El modelo solo puede citar fuentes que existan en el catálogo. Si no encuentra respaldo, dice que no hay evidencia en la base y no inventa estudios.

## 3. Cuestionario inicial (perfil del usuario)

Las preguntas se reparten en tres momentos para no cansar a la persona y no repetir nada. Primero, el **registro de la cuenta** pide los datos personales una sola vez. Después, el **cuestionario de rutina** y el **cuestionario de dieta** piden solo lo que cada plan necesita y vienen precargados con lo que ya se sabe. Las preguntas están numeradas abajo (obligatorias 1–18, opcionales 19–28 y seguridad S1–S6); la tabla 3.0 dice dónde va cada una.

### 3.0 Dónde se pregunta cada cosa

| Momento | Preguntas | Notas |
| --- | --- | --- |
| Registro de la cuenta (una vez) | 1 Sexo, 2 Edad (fecha de nacimiento), 3 Estatura, 4 Peso, 5 % de grasa (opcional), 16 Actividad diaria, 17 Restricciones de comida, seguridad S1–S6 | Se guardan en el perfil y se precargan en todo. La edad se calcula sola desde la fecha de nacimiento. El peso se actualiza con cada registro en Progreso |
| Cuestionario de rutina (al crear cada rutina) | 6 Objetivo, 7 Ritmo, 8 Experiencia, 9 Días, 10 Qué días, 11 Minutos, 12 Equipo, 13 Lesiones, 14 Prioridades, 15 Cardio o deporte; opcionales 20, 21, 22, 23 | Si ya hay una rutina, precargar las respuestas anteriores y preguntar solo "¿algo cambió?" |
| Cuestionario de dieta (al crear cada dieta) | 6 Objetivo y 7 Ritmo (precargados si ya se respondieron), 18 Comidas y horario; opcionales 19, 24–28 | El objetivo es compartido: si cambia en un plan, preguntar si aplicarlo al otro |
| Se aprende con el uso (no se pregunta) | Cargas reales, adherencia, tendencia del peso, alimentos favoritos, horarios reales de entreno | Ver sección 7 |

**Reglas del cuestionario**

- Preguntas adaptativas: si una respuesta hace irrelevante otra, se salta. Por ejemplo, sin deporte no se pregunta el tipo de deporte.
- Cada respuesta se guarda en el perfil (sección 12) y se puede editar después desde Ajustes. Editar el perfil ofrece recalcular los planes.
- Al final se muestra un resumen: "Esto es lo que entendí de ti". El usuario lo confirma antes de generar los planes.

### 3.1 Obligatorias

| # | Pregunta | Opciones | Qué decide en el motor |
| --- | --- | --- | --- |
| 1 | Sexo biológico | Hombre / Mujer | Fórmula de gasto, umbrales de % de grasa de cada fase |
| 2 | Edad | Número | Fórmula de gasto; menores de 18 no reciben déficit (sección 9); mayores de 60 ajustan la meta de pasos |
| 3 | Estatura | cm | Fórmula de gasto |
| 4 | Peso actual | kg | Calorías, proteína, metas de cambio |
| 5 | % de grasa | Número, InBody adjunto, estimación con fotos de referencia o "No sé" | Fase (sección 4.1). Con "No sé", estimar con medidas (pregunta 19) o con la guía visual, y marcar la estimación como aproximada |
| 6 | Objetivo principal | Perder grasa · Recomposición · Ganar músculo · Ganar fuerza · Rendimiento en un deporte · Salud general | Fase propuesta, que se cruza con el % de grasa |
| 7 | Prioridad de ritmo | Sostenible · Lo más rápido posible y seguro | Habilita el déficit agresivo solo si la persona es elegible (sección 4.1) |
| 8 | Experiencia entrenando | Nunca o menos de 6 meses · 6–24 meses constante · 2–5 años · Más de 5 años | Volumen inicial, rango de reps, complejidad de los ejercicios |
| 9 | Días por semana para pesas | 2 · 3 · 4 · 5 | Split (sección 5.1) |
| 10 | Qué días puede entrenar | Lunes a domingo, varios | Orden de las sesiones y días de descanso entre sesiones exigentes |
| 11 | Minutos por sesión | 30–45 · 45–60 · 60–75 · 75–90 | Número de ejercicios y series por sesión |
| 12 | Dónde entrena y con qué | Lugar (gimnasio, casa, ambos) + inventario de equipo detallado (ver 3.4) | Solo se usan ejercicios cuyo equipo esté en el inventario de esa ubicación |
| 13 | Lesiones o dolores | Zonas (hombro, codo, muñeca, espalda baja, rodilla, cadera, otra) + movimientos que molestan, o "Ninguna" | Excluye o sustituye ejercicios; alerta si hay dolor agudo (sección 9) |
| 14 | Grupos que quiere priorizar | Hasta 2: pecho, espalda, hombros, brazos, glúteo, pierna, abdomen, o "Equilibrado" | Reparto del volumen y la frecuencia de énfasis |
| 15 | Cardio o deporte | No · Sí: tipo, días por semana e intensidad | Gasto diario, ubicación de las sesiones, volumen de pierna |
| 16 | Actividad diaria | Pasos aproximados o tipo de trabajo (sentado, de pie, físico) | Factor de actividad y meta de pasos |
| 17 | Restricciones de comida | Alergias, intolerancias, vegetariano o vegano, no cerdo, no mariscos, religiosas, otras | Excluye alimentos en todos los planes y sustituciones |
| 18 | Comidas al día y horario | 3 · 4 · 5 · 6, y hora de despertar, entrenar y dormir | Reparto de calorías y proteína; comida antes y después de entrenar |

### 3.4 Inventario de equipo (gimnasio y casa)

El usuario marca con qué equipo cuenta en cada lugar donde entrena. El motor solo elige ejercicios cuyo equipo esté completo en ese inventario. Así, dos personas con el mismo objetivo pero gimnasios distintos reciben rutinas distintas y realistas.

**Cómo se pregunta**

1. ¿Dónde entrenas? Gimnasio · Casa · Ambos (por ejemplo, gimnasio entre semana y casa los fines de semana). Si son ambos, se arma un inventario por lugar y cada sesión se asigna a uno.
2. Partir de un preajuste: "Gimnasio completo", "Gimnasio básico", "Casa con mancuernas" o "Solo peso corporal y bandas". Después, marcar o desmarcar cada ítem con fotos o íconos.
3. Detalles que cambian el plan: peso máximo de mancuernas o kettlebells en casa, y si las mancuernas son fijas o ajustables.
4. El inventario se edita cuando sea (por ejemplo, al cambiar de gimnasio) y la app ofrece recalcular la rutina. También se puede marcar un aparato como "no disponible hoy" para el cambio de ese día.

**Catálogo de equipo (ids para la base de datos)**

| Grupo | Ítems |
| --- | --- |
| Peso libre | `barra_olimpica`, `discos`, `barra_z`, `trap_bar`, `mancuernas`, `kettlebell`, `landmine` |
| Bancos y estaciones | `banco_plano`, `banco_ajustable`, `banco_predicador`, `rack_sentadilla`, `smith`, `barra_dominadas`, `paralelas_fondos`, `banco_romano_45`, `ghd`, `cajon_step` |
| Poleas | `polea_alta`, `polea_baja`, `polea_doble_crossover`, `remo_sentado_polea` |
| Máquinas de torso | `press_pecho_maquina`, `pec_deck`, `press_hombro_maquina`, `elevacion_lateral_maquina`, `remo_maquina`, `remo_barra_t`, `pullover_maquina`, `dominadas_asistidas_maquina`, `curl_biceps_maquina`, `triceps_maquina`, `abdominal_maquina` |
| Máquinas de pierna | `prensa_piernas`, `hack_squat`, `sentadilla_pendulo_o_cinturon`, `extension_cuadriceps`, `curl_femoral_sentado`, `curl_femoral_acostado`, `hip_thrust_maquina`, `abductores_maquina`, `aductores_maquina`, `gluteo_patada_maquina`, `gemelo_pie_maquina`, `gemelo_sentado_maquina` |
| Accesorios | `bandas_elasticas`, `minibandas`, `trx_suspension`, `balon_medicinal`, `fitball`, `rueda_abdominal`, `cuerda_saltar`, `chaleco_lastre` |
| Cardio | `caminadora`, `bicicleta_estatica`, `eliptica`, `remo_ergometro`, `escaladora` |

**Reglas del motor**

- Cada ejercicio de la biblioteca guarda `equipment_required`: la lista de ítems que necesita todos juntos. Por ejemplo, press inclinado con mancuernas = `mancuernas` + `banco_ajustable`.
- Si falta un aparato clave para un músculo (por ejemplo, no hay `curl_femoral_*` para los isquios), el motor busca la mejor alternativa del mismo patrón con lo que hay (peso muerto rumano, curl nórdico, curl con fitball o TRX) y lo explica.
- Con poco equipo, sube el rango de reps (hasta 30) para llegar cerca del fallo con cargas bajas. Es válido según la evidencia (base científica, sección 4).
- Si las mancuernas de casa no alcanzan para progresar (el usuario ya hace 30 reps), proponer variantes más difíciles: unilateral, pausas, tempo lento o más rango de movimiento.

### 3.2 Opcionales (mejoran la precisión)

| # | Pregunta | Qué decide |
| --- | --- | --- |
| 19 | Cintura y cuello (cm) | Estimar el % de grasa si no lo sabe; seguir el progreso |
| 20 | Marcas actuales (peso y reps en 2–3 ejercicios) | Cargas iniciales y nivel real |
| 21 | Ejercicios que le gustan y que no | Preferencias en la selección de ejercicios |
| 22 | Sueño: horas y calidad | Alertas de recuperación; volumen inicial más bajo si duerme menos de 6 h |
| 23 | Nivel de estrés | Volumen y ritmo de progresión más conservadores si es alto |
| 24 | Experiencia contando macros | Requisito del déficit agresivo; nivel de detalle del plan (gramos o porciones) |
| 25 | Cocina y tiempo | Cocina diario · Meal prep · No cocina; elige el estilo de plan (D4, D16…) |
| 26 | Presupuesto de comida | Bajo, medio o alto; elige los alimentos |
| 27 | Comidas fuera por semana | Espacio para Comer fuera y comidas libres |
| 28 | Alcohol por semana | Ajuste de calorías y recomendaciones |

### 3.3 Seguridad (sí o no; cualquier "sí" activa la sección 9)

1. ¿Tienes alguna condición médica diagnosticada? (Por ejemplo: corazón, presión, diabetes, riñón o tiroides.)
2. ¿Tomas medicamentos con receta?
3. ¿Estás embarazada o en lactancia? (Solo se pregunta a mujeres.)
4. ¿Has sentido dolor en el pecho, mareos o desmayos al hacer ejercicio?
5. ¿Tu médico te ha dicho que limites la actividad física?
6. ¿Has tenido una relación difícil con la comida o el peso que te preocupe? (Redactarlo con cuidado. Nunca preguntar por detalles.)

## 4. Motor de nutrición

El motor sigue 5 pasos y siempre en el mismo orden. Los pasos 1 a 4 son código determinista; el paso 5 lo hace el modelo usando la biblioteca de alimentos. El resultado se valida contra la sección 9 antes de mostrarse.

### 4.1 Paso 1: elegir la fase

La fase se decide con el % de grasa, el objetivo y el historial reciente, siguiendo el árbol del coach (base de conocimiento, sección 3). El coach da los umbrales para hombres. Para mujeres se usan umbrales unos 8 puntos más altos. Esa adaptación es nuestra, no del coach (nivel C), y se puede ajustar.

| Situación | Hombres | Mujeres (adaptación) | Fase |
| --- | --- | --- | --- |
| Diciembre (últimas 2 semanas) | — | — | Mantenimiento (pausa de dieta) y retomar en enero, si el usuario lo acepta |
| Acaba de terminar un déficit | — | — | Salida del déficit: subir hasta el nuevo mantenimiento |
| Grasa alta | Más de 16 % | Más de 24 % | Déficit moderado (nunca superávit) |
| Zona intermedia, con experiencia contando macros y ritmo "rápido" | 14–16 % | 22–24 % | Ofrecer: déficit moderado o déficit agresivo de 8 semanas |
| Arriba del umbral y quiere músculo | Más de 14 % | Más de 22 % | Recomposición: mantenimiento con el peso bajando muy lento |
| Ya definido | 10–14 % | 18–22 % | Mantenimiento o crecimiento limpio, según el objetivo |
| Muy definido | Menos de 10 % | Menos de 18 % | Mantenimiento o crecimiento; no ofrecer déficit sin motivo |

- Si el objetivo choca con la fase (por ejemplo, "ganar músculo" con 25 % de grasa), la IA explica con el razonamiento del coach por qué empieza con déficit o recomposición, y deja que el usuario decida.
- Principiantes con mucha grasa: déficit moderado con entrenamiento de fuerza (recomposición natural).
- Si el % de grasa es una estimación, se toma la fase más prudente y se revisa en el primer check-in. Esto incluye el InBody: con un error individual de 3–4 puntos, un valor a menos de 3 puntos de un umbral se trata como zona límite. En el progreso se comparan tendencias de mediciones hechas en condiciones parecidas, no valores sueltos, y lo segmental se etiqueta como masa libre de grasa, nunca como "músculo".

### 4.2 Paso 2: calorías

1. **Metabolismo basal.** Usar Mifflin-St Jeor por defecto. Si la masa magra viene de un DEXA, usar Katch-McArdle: 370 + 21,6 × masa magra en kg. Con InBody u otra bioimpedancia, quedarse con Mifflin-St Jeor: en una persona la bioimpedancia puede errar 3–4 puntos de grasa y unos 3 kg de masa magra, así que Katch-McArdle no resulta claramente mejor. En los dos casos, a las 2–3 semanas manda la recalibración con datos reales (punto 4).
2. **Mantenimiento estimado** = basal × factor de actividad:

| Actividad diaria | Factor |
| --- | --- |
| Sedentario: menos de 5 000 pasos y 2–3 entrenos | 1,4 |
| Moderado: 7 000–10 000 pasos y 3–4 entrenos | 1,55 |
| Muy activo: más de 10 000 pasos, 4–5 entrenos o deporte | 1,7 |
| Trabajo físico más entrenos | 1,8 |

3. **Calorías por fase:**

| Fase | Regla del coach (defecto) | Rango permitido |
| --- | --- | --- |
| Déficit moderado | Mantenimiento − 500 kcal | Pérdida de 0,5–1 % del peso por semana; no más de −25 % del mantenimiento |
| Déficit agresivo (8 semanas) | Déficit mayor, 8 semanas fijas | Hasta \~1 % del peso por semana; solo con elegibilidad; proteína alta obligatoria |
| Recomposición | Mantenimiento | Mantenimiento a −10 % |
| Mantenimiento | Mantenimiento | ±5 % |
| Crecimiento limpio | Superávit máximo \~200 kcal | +5–10 % del mantenimiento; subir 0,25–0,5 % del peso por semana en principiantes y menos en avanzados (ver 7.4) |
| Salida del déficit | +100–200 kcal cada 1–2 semanas | Hasta llegar al nuevo mantenimiento |

4. **Recalibrar con datos reales.** Después de 2–3 semanas de registros, estimar el mantenimiento real: calorías promedio registradas − (cambio de peso en kg × 7 700 / días). Usar la tendencia del peso (promedio móvil de 7 días), no pesos sueltos. A partir de ahí, ese valor reemplaza a la fórmula.

### 4.3 Paso 3: macros

| Macro | Defecto del coach | Cómo personaliza el motor |
| --- | --- | --- |
| Proteína | 1,6 g/kg de peso | Déficit moderado (hombres >16 %, mujeres >24 % de grasa): 1,8 g/kg. Déficit agresivo o delgado (≤16 % / ≤24 %): 2,2 g/kg. Tope de seguridad: 2,4 g/kg (o 3,1 de masa magra). Regla del método dentro del rango de la evidencia (Morton 2018, Helms 2014, Refalo 2025; desde 2026.12.27; antes 2,0). Con mucha grasa (hombres >30 %, mujeres >38 %): calcular con el peso meta o 2,2 g por kg de masa magra, para no inflar la cifra. Vegetarianos: igual total, más variedad de fuentes |
| Grasa | 20 % de las calorías | Rango 20–35 % según preferencia y saciedad; nunca menos de 20 % |
| Carbohidratos | El resto | Más en días y comidas cerca del entreno. Si el resto queda en menos de 2 g/kg con alto volumen de entrenamiento, avisar y proponer subir calorías o bajar grasa al mínimo |
| Fibra | 15–20 g por cada 1 000 kcal | Mínimo 25 g/día; subir de a poco si la persona come poca |
| Agua | — | \~35 ml/kg/día + 500–1 000 ml por hora de entrenamiento; más con calor |

### 4.4 Paso 4: comidas y reparto

- Número de comidas según la pregunta 18 (mínimo 3; el coach recomienda 4 o más).
- Proteína por comida: al menos 25 g o 0,25 g/kg, lo que sea mayor. Repartir de forma pareja.
- Una comida con proteína y carbohidratos 1–3 h antes de entrenar y otra en las 2 h siguientes (no es obligatorio, pero ayuda al rendimiento).
- Ubicar las comidas según los horarios de despertar, entrenar y dormir.

### 4.5 Paso 5: armar el menú (modelo + biblioteca)

- El modelo arma las comidas con alimentos de la biblioteca filtrados por: restricciones (pregunta 17), presupuesto, si cocina o no, gustos y lo que se consigue en Costa Rica.
- Usa los planes D1–D17 como patrones de estilo (oficina, tico, meal prep, sin cocinar…), no como menús fijos.
- Fórmula de cada comida, del coach: proteína magra + carbohidrato saciante + vegetales + poca grasa añadida.
- El código suma los macros con la biblioteca y valida las tolerancias: calorías ±5 %, proteína ±10 g, grasa ±5 g, fibra dentro del rango. Si no cumple, el modelo ajusta las porciones y se vuelve a validar.
- Variedad: no repetir la misma comida principal más de 3 veces por semana, salvo que el usuario quiera meal prep repetido.

* **Alérgenos:** el filtro de restricciones cubre como mínimo los grupos que ya maneja la app, incluido el sésamo.
* **Sodio:** si se muestra, es un límite superior y no una meta: menos de 2 000 mg al día en adultos (OMS 2012). Decir cuando el total es parcial porque faltan datos de algunos alimentos, y que no incluye la sal añadida al cocinar.
* **Azúcar:** no mostrar límite diario. La OMS limita los azúcares libres (menos de 10 % de las calorías), pero las bases de alimentos traen azúcares totales, que incluyen los de la fruta y la leche; comparar uno con otro sería falsa precisión.

### 4.6 Ajustes por día

- **Día con cardio o deporte extra:** sumar calorías, casi todas de carbohidratos. Usar el 50–75 % del gasto estimado, porque los wearables suelen sobreestimar. Ofrecer un snack extra en vez de agrandar todas las comidas.
- **Día de descanso:** mismas calorías por defecto (más simple de seguir). Opcionalmente, mover algo de carbohidratos a los días de entreno, manteniendo el promedio semanal.
- **Comida libre o salida:** en déficits largos se permite una por semana (regla del coach). El motor ofrece "guardar" calorías de otros días sin bajar la proteína. No se permite en el déficit agresivo.
- **Alcohol:** se cuenta a 7 kcal/g, se descuenta de carbohidratos y grasa (no de proteína), y se recomienda evitarlo en las horas después de entrenar.

## 5. Motor de entrenamiento

El motor arma la rutina en 6 pasos: split, volumen, plan de huecos por sesión, selección de ejercicios, prescripción (reps, RIR y descanso) y progresión. Los pasos 1, 2 y 6 son código. En los pasos 3–5, el modelo elige entre candidatos válidos que entrega el código. Al final, el código valida la lista de control de la sección 5.7.

### 5.1 Paso 1: elegir el split (2 a 5 días)

Se agrega la opción de 5 días. 6 días no se ofrece por ahora: el coach no lo recomienda y el beneficio extra es poco para la mayoría. Cada opción tiene varios splits válidos, y el motor elige según el perfil.

| Días | Splits válidos (referencia en plantillas) | Cómo elige el motor |
| --- | --- | --- |
| 2 | Full body A/B (R16) | Única opción; más series por sesión si hay tiempo |
| 3 | Full body A/B/C (R1, R9) · Full body día por medio (R14) · Upper / Lower / Full body | Principiante → R9. Poco tiempo → R7. Intermedio con prioridad de torso → Upper/Lower/Full. Horario irregular → R14. Sin máquinas → R15 |
| 4 | Upper/Lower A/B (R2) · Torso/Extremidades (R12) · Anterior/Posterior (R13) · Push/Pull/Upper/Lower (R10) · Pecho-espalda/Brazos-hombros/Upper/Lower (R11) · Énfasis R3–R5 | Por defecto R2. Prioridad brazos → R3 o R11. Torso en V → R4. Pierna y glúteo → R5. Preferencia o variedad → R12 o R13 |
| 5 | Upper/Lower + Push/Pull/Legs · Upper/Lower/Upper/Lower + día de énfasis · Full body × 5 con sesiones cortas | Solo con 6+ meses de experiencia constante. Con sesiones de 30–45 min → Full body × 5. Con un grupo rezagado → UL/UL + énfasis. Por defecto → UL + PPL |

Reglas de 5 días:

- El volumen semanal es el mismo que con 4 días, repartido en más sesiones más cortas. No se suman series por tener un día más, salvo en el grupo prioritario.
- Si duerme menos de 6 h, tiene estrés alto o está en déficit agresivo, el motor sugiere bajar a 4 días. Si el usuario insiste, se respeta con volumen conservador.
- Principiantes que eligen 5 días: se les recomienda 3–4. Si insisten, se arma Full body × 5 con poco volumen por sesión.
- Ubicar los días para no entrenar el mismo músculo con alta carga dos días seguidos.

### 5.2 Paso 2: volumen semanal por músculo

Se cuentan series duras (a 0–3 RIR). Los ejercicios compuestos cuentan como fracción para los músculos secundarios: por ejemplo, un press de banca cuenta 1 para pecho y 0,5 para tríceps y deltoide anterior.

| Experiencia | Series semanales por músculo | Músculos prioritarios (máx. 2) |
| --- | --- | --- |
| Menos de 6 meses | 8–10 | +2 |
| 6–24 meses | 10–14 | +2 a +4 |
| 2–5 años | 12–16 | +4, hasta 20 |
| Más de 5 años | 12–18 | +4, hasta 20 |

Ajustes:

- **Valor inicial:** la parte baja del rango (la ACSM 2026 usa \~10 como punto de partida). Subir 1–2 series por músculo cada 3–4 semanas si progresa y se recupera bien.
- **Sueño de menos de 6 h o estrés alto:** −20 %.
- **En déficit:** mantener al menos 10 series en los grupos grandes para conservar músculo; no bajar el peso que se levanta.
- **Músculos no prioritarios** cuando hay énfasis: no bajar de 6 series semanales.
- **Por sesión:** máximo \~6–8 series directas por músculo. Si hacen falta más, subir la frecuencia, no las series del día.
- **Tiempo disponible:** estimar \~3,5 min por serie de compuesto y \~2,5 min por serie de aislamiento (contando el descanso). Si el volumen no cabe en las sesiones, se baja al mínimo del rango y se avisa. Una sesión de 60 min da para \~16–18 series.

### 5.3 Paso 3: plan de huecos por sesión

Antes de elegir ejercicios, el código define los "huecos" de cada sesión (patrón de movimiento + músculo + series). En la semana deben quedar cubiertas todas las acciones que pide el coach:

- Empuje horizontal e inclinado, empuje vertical, jalón vertical y remo.
- Deltoide medio y posterior.
- Flexión de codo (curl y martillo) y extensión de codo.
- Extensión de rodilla, flexión de rodilla, bisagra de cadera y patrón de sentadilla o prensa.
- Pantorrilla y abdomen.
- Aductores y glúteo medio, si son prioridad.

Orden dentro de la sesión: primero los compuestos y el músculo prioritario, después los aislamientos.

### 5.4 Paso 4: seleccionar ejercicios

La biblioteca de ejercicios ya tiene estas etiquetas por ejercicio (investigadas y revisadas en diciembre de 2026; las columnas reales están en la tabla de abajo):

- Patrón de movimiento.
- Músculos principales y secundarios, con fracción.
- Perfil de resistencia: dónde es más difícil (estirado, medio o acortado).
- Equipo necesario.
- Estabilidad: máquina, cable o peso libre.
- Dificultad técnica.
- Estrés por articulación: hombro, codo, muñeca, espalda baja, rodilla y cadera.
- Alternativas equivalentes.

**Columnas reales en `exercise_catalog`** (migración `20261206_exercise_catalog_tags_v2.sql`; detalle en `LEEME_metodologia_etiquetas_v2.md`). Las columnas antiguas siguen ahí, pero el motor debe leer estas:

| Etiqueta | Columna | Cómo se usa |
| --- | --- | --- |
| Familia y patrón | `family_v2`, `movement_pattern_v2`, `kind_v2` | Evitar dos ejercicios de la misma familia el mismo día; `kind_v2` = compuesto o aislado. |
| Músculos con fracción | `muscles_v2` (jsonb, 31 músculos), `muscle_groups_v2` (jsonb por grupo de volumen), `primary_muscle_v2`, `primary_group_v2` | Sumar volumen semanal con 1 = directa y 0.5 = indirecta; ignorar 0.25. |
| Perfil de resistencia | `resistance_profile_v2` (estirado, medio, acortado, isometrico, n/a) | Priorizar `estirado` al puntuar. |
| Equipo necesario | `equipment_required` (jsonb, ids de la sección 3.4) | Filtro duro: `equipment_required <@ inventario_del_usuario`. Array vacío = peso corporal. |
| Estabilidad, técnica, fatiga | `stability_v2`, `technical_demand_v2`, `systemic_fatigue_v2` (1–10), `difficulty_v2` | Principiantes: estabilidad alta y técnica baja. La fatiga cuenta para el tope de la sesión. Estas tres escalas son parámetros del producto, no evidencia: ninguna fuente científica usa una escala de 1 a 10. Sirven solo para ordenar candidatos dentro del código y nunca se muestran al usuario como dato científico. |
| Estrés articular | `joint_load_v2` (jsonb, 0–3 por articulación) | Con molestia o lesión en una zona, excluir valor 3 y penalizar 2. |
| Rol para la IA | `ai_role` | Huecos de volumen: solo `principal` y `alternativa`. `complementario` para core y manguito; `movilidad` para calentamiento; `potencia_habilidad` nunca por defecto. |
| Unilateral y avisos | `is_unilateral_v2`, `flags_v2` | Ej.: `superficie_inestable`, `tras_nuca`, `resistencia_variable`. |
| Respaldo | `tag_confidence` (A, B, C), `tag_sources`, `tag_notes` | Desempatar a favor de A y B; mostrar las fuentes en la pantalla Evidencia. |

Las **alternativas equivalentes** no son una columna: se calculan como ejercicios de la misma `family_v2` (o mismo `primary_muscle_v2` y perfil) que el usuario pueda hacer con su equipo.

Algoritmo:

1. **Filtrar** por equipo disponible, lesiones (excluir los que cargan la zona lesionada o el movimiento que duele) y experiencia (principiantes: más máquinas y cables).
2. **Puntuar** a cada candidato:
   - Cubre el hueco.
   - Carga al músculo estirado.
   - Es estable, lo cual ayuda a progresar.
   - Gusta al usuario (pregunta 21).
   - No es redundante con otro ejercicio de la semana.
3. **Elegir** con variación controlada: entre los candidatos con puntaje muy cercano (a menos de 10 % del mejor), elegir con una semilla propia del usuario (sección 6).
4. **Regla del coach:** 1–2 ejercicios por músculo por día, sin dos ejercicios que hagan lo mismo el mismo día. Por ejemplo, no dos press de pecho ni dos curls iguales.

### 5.5 Paso 5: prescripción

| Variable | Defecto del coach | Personalización dentro del rango |
| --- | --- | --- |
| Series por ejercicio | 2 | 2–3; 3 cuando hace falta para cubrir el volumen con pocos ejercicios |
| Reps en compuestos | 6–10 (avanzados 5–8) | Principiantes 8–12. Objetivo fuerza: 3–6 en el básico principal. Rango total permitido 5–30 |
| Reps en aislamientos | 6–10; brazos hasta \~12 | Elevaciones laterales, pantorrilla y abdomen: 10–15 |
| RIR | 0–2 | Primeras 2–4 semanas de principiantes: 2–3 para aprender la técnica. Compuestos pesados: 1–2. Aislamientos y máquinas: 0–1. Objetivo fuerza: 2–4 |
| Descanso | Compuestos 3–5 min, aislados 2–3 min | Mínimo 2 min en compuestos y 90 s en aislados. En la rutina express se permiten superseries de músculos opuestos |
| Calentamiento | 1–2 series de aproximación; sin estiramiento estático antes | Calentamiento dinámico corto si la persona lo necesita por un deporte |

- **Tempo:** no se prescribe por defecto. Entre 0,5 y 8 segundos por repetición los resultados son parecidos; solo avisar si la persona usa más de \~10 segundos por repetición. En rutinas importadas se respeta el tempo que traigan.
- **RIR y descanso se muestran como rangos**, no como una cifra exacta ("deja 1–2 en reserva", "descansa 2–3 min"). Los principiantes estiman peor el RIR, por eso llevan más margen.
- **Fallo:** acercarse al fallo ayuda a la hipertrofia; llegar al fallo no es claramente mejor. Fallo solo en máquinas y aislamientos; casi nunca en sentadilla ni peso muerto.

### 5.6 Paso 6: progresión

- **Doble progresión** (regla del coach): sumar repeticiones dentro del rango. Cuando todas las series llegan al tope con el RIR objetivo, subir el peso mínimo posible y volver al piso del rango.
- La app registra peso, reps y RIR por serie, y propone la meta de la próxima sesión ("hoy: 90 kg × 9").
- **Estancamiento en un ejercicio:** mismo peso y reps durante 3 sesiones. Revisar sueño, calorías y adherencia. Si todo está bien, cambiar el rango de reps o la variante del ejercicio.
- **Fatiga general:** el rendimiento baja en varios ejercicios durante 2 sesiones seguidas. Proponer una semana de descarga con \~40 % menos series.
- Las rutinas importadas del coach se respetan tal cual. La IA solo las analiza y avisa si algo se sale de los rangos.

### 5.7 Lista de control (la valida el código antes de mostrar la rutina)

- [ ] Cada músculo al menos 2 veces por semana (en 2 días: todo 2 veces con full body).
- [ ] Volumen semanal dentro del rango de la sección 5.2.
- [ ] Todas las acciones de la sección 5.3 cubiertas en la semana.
- [ ] Ningún ejercicio contraindicado por las lesiones.
- [ ] Solo equipo disponible.
- [ ] La sesión cabe en el tiempo elegido (±10 %).
- [ ] Sin el mismo músculo con alta carga dos días seguidos.
- [ ] Sin ejercicios redundantes el mismo día.
- [ ] Cada ejercicio tiene series, reps, RIR, descanso y su "por qué" corto.
- [ ] Cardio o deporte separado de las pesas por varias horas, o después de ellas. Si la pierna es prioridad, preferir bicicleta o caminata inclinada.

## 6. Personalización: que dos usuarios parecidos no reciban el mismo plan

La personalización sale de tres fuentes: el perfil completo, la variación controlada dentro de los rangos y lo que la app aprende con el uso. Dos amigos que eligen "4 días y recomposición" casi nunca tienen el mismo perfil. Si de verdad lo tienen, la variación controlada evita que la rutina salga idéntica, sin perder calidad.

### 6.1 Qué cambia el plan entre dos personas

| Dato del perfil | Qué cambia en la rutina | Qué cambia en la dieta |
| --- | --- | --- |
| Sexo, edad, estatura, peso, % de grasa | Volumen inicial y pasos | Fase, calorías, proteína |
| Experiencia y marcas actuales | Rango de reps, RIR, complejidad, cargas iniciales | — |
| Prioridades musculares | Reparto de series y frecuencia; split (R3–R5) | Algo más de calorías si el objetivo es crecer |
| Lesiones | Ejercicios excluidos y sustitutos | — |
| Equipo y lugar | Catálogo de ejercicios | — |
| Tiempo por sesión | Ejercicios y series por sesión; superseries en express | — |
| Días específicos y horario | Orden de las sesiones y descansos | Comida antes y después de entrenar, horario de las comidas |
| Deporte o cardio | Volumen de pierna, días de pesas | Calorías extra en esos días |
| Gustos y disgustos | Ejercicios preferidos | Alimentos preferidos |
| Restricciones, presupuesto, cocina | — | Alimentos, estilo de plan, meal prep |
| Sueño y estrés | Volumen −20 % si son malos; sugerir 4 días en vez de 5 | — |

### 6.2 Variación controlada

- Cada usuario tiene una **semilla** fija (derivada de su id). Cuando dos ejercicios o dos alimentos tienen casi el mismo puntaje (menos de 10 % de diferencia), la semilla decide cuál se elige. Con el mismo perfil, el mismo usuario recibe siempre el mismo resultado (reproducible), pero otro usuario con el mismo perfil recibe una combinación distinta e igual de buena.
- La variación solo ocurre entre opciones válidas. Nunca se elige un ejercicio peor o un número fuera del rango para "ser distinto".
- Cada 8–12 semanas (fin de un bloque), el motor puede rotar 1–2 ejercicios por sesión con la misma función, para mantener la motivación. Los ejercicios en los que la persona progresa bien se quedan.

### 6.3 Lo que la app aprende con el uso

- Mantenimiento real a partir del peso y las calorías registradas (sección 4.2).
- Cargas reales y velocidad de progreso por ejercicio.
- Ejercicios que cambia seguido: bajar su puntaje y proponer reemplazarlos.
- Alimentos que registra seguido: priorizarlos en los planes.
- Horario real de entrenamiento: reacomodar comidas y recordatorios.
- Días que suele fallar: proponer otro split o sesiones más cortas.

### 6.4 Datos y preguntas extra que recomiendo agregar

Además de lo que ya pide el cuestionario, estas son las adiciones de mayor valor, en orden de impacto. Las 3 primeras son las más recomendables.

| Prioridad | Qué agregar | Por qué aporta |
| --- | --- | --- |
| Alta | **Marcas de referencia** en 2–3 ejercicios, o una "sesión de calibración" en la primera semana | Las cargas iniciales salen de datos reales y no de suposiciones; la primera semana ya trae metas concretas |
| Alta | **Medidas corporales** (cintura, cadera, brazo, muslo, cuello) cada 2–4 semanas | Muestran pérdida de grasa cuando la báscula no se mueve; con cintura y cuello se estima el % de grasa |
| Alta | **Check-in semanal de 30 segundos**: hambre, energía, sueño, estrés y adherencia (1–5) | Es lo que usa un coach real para ajustar; alimenta la sección 7 |
| Media | **Integración con Apple Health o Google Fit**: pasos, sueño y frecuencia cardíaca en reposo | Gasto diario más preciso y alertas de recuperación sin preguntar |
| Media | **Preferencia de estilo de entrenamiento**: máquinas, peso libre o mixto; sesiones cortas e intensas o largas | Más adherencia; mejor selección de ejercicios |
| Media | **Ejercicios que no sabe hacer o le dan miedo** | Evita ejercicios técnicos al inicio; la app enseña con video o descripción |
| Media | **Eventos con fecha** (boda, viaje, competencia, playa) | Planificar fases hacia atrás desde la fecha, con un ritmo realista |
| Media | **Comidas típicas de la semana** (desayuno de siempre, almuerzo de oficina, salidas de los viernes) | Planes que respetan la rutina real; más adherencia |
| Baja | **Ciclo menstrual** (opcional, solo mujeres) | Explicar subidas de peso por agua y ajustar expectativas; no cambia calorías por defecto |
| Baja | **Cronotipo** (¿más activo de mañana o de noche?) | Elegir la hora de entreno sostenible y el corte de cafeína |
| Baja | **Motivación principal** (salud, estética, rendimiento, confianza) | Tono de los mensajes y qué métricas destacar en el inicio |

Todas las adiciones son opcionales. La app funciona bien sin ellas y mejora cuando el usuario las completa. Mostrar una barra de "perfil completo al X %" que invite a completarlas.

## 7. Coaching continuo: durante la sesión, en el inicio y cada semana

La app debe comportarse como un entrenador que mira los datos todos los días: en cada serie dice qué toca, en el inicio dice cómo vas, y cada semana ajusta el plan. Todo sale de reglas en código sobre los registros. El modelo solo redacta el mensaje con el tono del coach.

### 7.1 Durante la sesión: "hoy te toca"

Al abrir un ejercicio, la app muestra la meta de cada serie calculada con la doble progresión, junto a lo que se hizo la última vez.

| Situación en la última sesión | Meta de hoy | Mensaje de ejemplo |
| --- | --- | --- |
| Todas las series en el tope del rango con el RIR objetivo | Subir el peso mínimo (2,5 kg en barra, siguiente mancuerna o placa) y volver al piso del rango | "Hoy sube a 92,5 kg. La vez pasada hiciste 90 × 10 en las dos series." |
| Dentro del rango | Mismo peso, +1 rep en al menos una serie | "Mismo peso, 90 kg. Busca 9 reps en la primera serie (la vez pasada hiciste 8)." |
| No llegó al piso del rango | Mismo peso; si pasa 2 sesiones seguidas, bajar \~5 % | "Mantén 90 kg y busca llegar a 6. Si hoy tampoco sale, la próxima bajamos a 85." |
| Primera vez con ese ejercicio | Carga inicial por las marcas de referencia o una serie de prueba | "Haz una serie de prueba de 8 reps dejando 2 en reserva; con eso ajusto el peso." |
| Volviendo después de 2+ semanas sin entrenar | \~85–90 % de la carga anterior | "Bienvenido de vuelta: hoy 80 kg para retomar, y en 2 sesiones volvemos a 90." |

Otros detalles de la sesión:

- Temporizador de descanso automático con el tiempo prescrito (3 min en compuestos, 2 en aislados), que se puede editar.
- Al registrar una serie, pedir el RIR con un toque (0, 1, 2, 3, 4+). Si el RIR fue mucho más alto que el objetivo, sugerir subir el peso en la siguiente serie.
- Si se marca dolor en un ejercicio: proponer el cambio de ese día (con sugerencias de IA y % de similitud, como ya existe) y guardar la nota para revisar la rutina.
- Récords personales: celebrar con mesura cuando se supera la mejor marca (peso × reps o 1RM estimado).
- Al terminar: resumen de la sesión con duración, volumen total, récords y comparación con la sesión equivalente anterior.

### 7.2 En el inicio: "cómo vas"

Tarjetas cortas, ordenadas por importancia, con máximo 3 a la vez. Cada tarjeta dice el dato, qué significa y qué hacer.

| Tarjeta | Regla que la activa | Ejemplo |
| --- | --- | --- |
| Rendimiento general | Tendencia del 1RM estimado en los ejercicios principales, últimas 4 semanas | "Tu fuerza subió 4 % este mes en press y sentadilla. Vas bien." |
| Rendimiento bajando | Baja en 2+ ejercicios por 2 sesiones seguidas | "Bajaste en 3 ejercicios esta semana. Revisemos sueño y calorías antes de tocar la rutina." |
| Músculo descuidado | Un músculo con menos del 70 % de sus series planeadas en la semana | "Esta semana no entrenaste espalda. Mañana toca Upper A: prioriza los remos." |
| Constancia | Sesiones hechas / planeadas, últimas 4 semanas | "Llevas 11 de 12 sesiones del mes. Esa constancia es la que da resultados." |
| Peso vs meta | Tendencia de 7 días vs el ritmo de la fase | "Bajas 0,4 kg por semana; la meta es 0,5. Vas en rango." |
| Nutrición | Días con proteína y calorías dentro de la meta, última semana | "Llegaste a la proteína 4 de 7 días. Los fines de semana se cae; te propongo un desayuno alto en proteína para sábado y domingo." |
| Recuperación | Sueño promedio menor a 7 h, o check-in con energía baja | "Dormiste 6 h en promedio. Con menos sueño se pierde más músculo en déficit; intenta acostarte 30 min antes." |
| Hito | Récord, racha o meta cumplida | "Primer día con 100 kg en prensa." |

Reglas de tono: directo y basado en datos, como el coach. Nunca culpar ni avergonzar. Siempre una acción concreta. No mostrar alarmas por un solo día malo.

### 7.3 Revisión semanal (check-in)

Una vez por semana, el día que elija el usuario, la app pide:

- Peso promedio (sale de los pesajes).
- Medidas o fotos, si tocan (cada 2–4 semanas).
- Check-in de 30 segundos: hambre, energía, sueño, estrés y adherencia.

Con eso genera un reporte corto: qué salió bien, qué mejorar y si se propone un ajuste. Los ajustes siempre se muestran con el antes y el después, y se aplican solo si el usuario los confirma.

### 7.4 Reglas de ajuste de la dieta (cada 2 semanas, con datos suficientes)

| Señal (tendencia de 2 semanas) | Ajuste propuesto, en este orden |
| --- | --- |
| Déficit: pierde menos de \~0,25 % del peso por semana | 1) Paciencia si hubo cambios de carbos, estrés o retención. 2) Revisar fotos y medidas. 3) Revisar adherencia. 4) +2 000–3 000 pasos o +1 sesión de cardio. 5) Al final, −100 a −200 kcal (sacadas de grasa antes que de carbos). Es el protocolo del coach |
| Déficit: pierde más de \~1 % por semana sostenido (después de las 2 primeras semanas) | +100 a +200 kcal en carbohidratos |
| Déficit: pierde fuerza en varios ejercicios | Revisar sueño y estrés; subir carbos o reducir el déficit |
| Crecimiento: sube menos que la meta de su nivel (principiante 0,25–0,5 % del peso por semana; intermedio \~0,25 % por semana; avanzado 0,25–0,5 % por mes) | +100 kcal |
| Crecimiento: sube más de lo planeado (o la cintura crece rápido) | −100 kcal |
| Recomposición: el peso estable, la fuerza sube y la cintura baja | No cambiar nada; mostrar que funciona |
| Hambre alta 2+ semanas seguidas | Más volumen de comida (verduras, papa, frutas), más proteína o fibra, y valorar una pausa de dieta si lleva más de 12 semanas en déficit. Además (2026.12.27): pausa propuesta cada 12 semanas de déficit si empezó con más de 30 % (hombres) o 38 % (mujeres) de grasa (AJ-PAUSA-02), y a las 36 semanas seguidas para todos (AJ-PAUSA-03); 2 semanas por defecto, hasta 4; siempre propuesta con antes y después, nunca automática |

### 7.5 Fin de fase y transiciones

- Cuando se llega a la meta de % de grasa o pasa la duración de la fase (por ejemplo, las 8 semanas del agresivo), la app propone la siguiente fase según el árbol de la sección 4.1. Al salir de un déficit, subir calorías de a poco.
- Al terminar un bloque de 8–12 semanas de entrenamiento: reporte del bloque (fuerza, medidas, fotos) y propuesta de rotar 1–2 ejercicios o ajustar el volumen.

## 8. Copilot y chats por plan

Hay un copilot general siempre disponible y un chat propio por cada rutina y cada dieta. Todos comparten la misma estructura de prompt y las mismas reglas. Lo que cambia es el contexto que reciben.

### 8.1 Estructura del prompt (en este orden)

1. **Rol y voz.** "Eres el entrenador y nutricionista de Pancis Hub. Aplicas el Método AMS. Hablas en español de Costa Rica, directo, claro y motivador, como un coach. No eres médico."
2. **Reglas fijas.** La jerarquía de la sección 0, los límites duros de la sección 9 y la tabla resumen de la base científica. Van siempre.
3. **Perfil del usuario.** Datos del registro, respuestas del cuestionario y lo aprendido (sección 6.3).
4. **Estado actual.** Fase, plan activo, últimos 14 días de registros (peso, comidas, sesiones), tarjetas activas del inicio.
5. **Contexto recuperado.** Fragmentos del método y de la evidencia sobre el tema de la pregunta (sección 2), con sus ids de fuente.
6. **Herramientas** que el modelo puede llamar (sección 8.3).
7. **Pregunta del usuario.**

### 8.2 Reglas de respuesta

- Responder primero lo que se preguntó, en pocas líneas. Después, si sirve, el "por qué" con una cita a la evidencia (enlace a la pantalla Evidencia).
- Si el método y la evidencia difieren, decirlo con honestidad: "El coach recomienda X; la evidencia permite X–Y. Para ti usamos Z porque…".
- Nunca inventar estudios, números ni alimentos fuera de la biblioteca. Si no sabe, lo dice.
- Preguntas de salud fuera del alcance (dolor fuerte, síntomas, medicamentos, embarazo, trastornos de la conducta alimentaria): responder con cuidado y derivar a un profesional (sección 9).
- No dar consejo financiero, legal ni médico.

### 8.3 Herramientas del modelo (function calling)

El modelo no edita los datos directamente. Llama funciones que el código valida.

| Función | Qué hace | Validación en código |
| --- | --- | --- |
| `get_profile`, `get_logs(range)` | Leer perfil y registros | — |
| `search_knowledge(query, topic)` | Recuperar fragmentos del método y la evidencia | Solo fuentes del catálogo |
| `propose_routine_change(change)` | Proponer cambios en una rutina (cambiar ejercicio, series, días) | Lista de control 5.7 |
| `propose_diet_change(change)` | Proponer cambios en la dieta (comida, porciones, calorías) | Tolerancias 4.5 y límites de la sección 9 |
| `recalculate_plan(type)` | Recalcular rutina o dieta con el perfil actual | Todo el motor |
| `search_food(query)`, `search_restaurant(name)` | Buscar en la biblioteca; si no está, buscar en internet y proponer el alimento nuevo | Marcar la fuente y pedir confirmación antes de agregarlo a la base compartida |
| `log_food`, `log_workout` | Registrar por el usuario desde el chat | Confirmación del usuario |

### 8.4 Flujo de cambios con confirmación

1. El usuario pide un cambio en el chat de su plan ("quiero entrenar pecho 3 veces").
2. El modelo llama a `propose_*`. El código valida el cambio y devuelve el resultado, o los conflictos que encontró.
3. La app muestra una tarjeta con el antes, el después, el impacto ("pecho pasa de 10 a 14 series; espalda baja de 12 a 10 para que la sesión quepa en 60 min") y un botón Confirmar.
4. Solo al confirmar se guarda una versión nueva del plan. Se puede deshacer y se guarda el historial de versiones.
5. Si el cambio viola un límite duro, la IA explica por qué no se puede y ofrece la alternativa más cercana que sí cumple.

## 9. Seguridad: límites duros y banderas rojas

Estos límites se validan en código después de cada generación y cada cambio. Ningún prompt ni pedido del usuario los puede saltar. Algunos vienen de la evidencia y otros son reglas prudentes del producto; la columna "Origen" lo indica.

### 9.1 Límites duros

| Límite | Valor | Origen |
| --- | --- | --- |
| Calorías mínimas | Nunca por debajo del metabolismo basal estimado ni de 1 500 kcal (hombres) / 1 200 kcal (mujeres), lo que sea mayor. Es una guarda cruda que no descuenta el ejercicio, así que se suma un chequeo de disponibilidad energética: (calorías − gasto estimado del ejercicio) ÷ kg de masa libre de grasa. Si da menos de \\\~30 kcal/kg, subir calorías o bajar el gasto y avisar al usuario, nunca corregir en silencio. Es una señal de alerta, no un diagnóstico: el consenso del COI de 2023 advierte que la disponibilidad energética no se mide con precisión fuera del laboratorio, por eso se combina con los síntomas de la sección 9.2 (Mountjoy 2023; ISSN, Sims 2023) | Regla del producto (prudente) |
| Velocidad de pérdida | Máximo \~1 % del peso por semana sostenido (después de las 2 primeras semanas) | Evidencia (base científica, sección 1) |
| Déficit agresivo | Solo con todo esto: hombres ≤16 % de grasa o mujeres ≤24 %, experiencia contando macros, 18 años o más, sin banderas de seguridad. Máximo 8 semanas, luego mantenimiento | Método + evidencia |
| Grasa en la dieta | Mínimo 20 % de las calorías | Método + evidencia |
| Proteína | Tope de 2,4 g/kg (o 3,1 g/kg de masa magra) en planes generados | Evidencia |
| Creatina | 3–5 g/día (o 0,1 g/kg) | Evidencia (ISSN) |
| Cafeína | Máximo 6 mg/kg antes de entrenar y 400 mg/día en total; corte según la dosis: hasta un café (~110 mg), al menos 9 h antes de dormir; más de 110 mg (un pre-entreno o más de un café), al menos 13,5 h antes (Gardiner 2023) | Evidencia |
| Vitamina D | 600 UI/día; más solo con indicación médica; nunca más de 4 000 UI/día | Evidencia (Endocrine Society 2024) |
| Magnesio en suplemento | Máximo 350 mg/día | Evidencia (NIH) |
| Hormonas y fármacos | Nunca recomendar testosterona (TRT), péptidos, SARMs, quemadores, diuréticos ni laxantes. GLP-1 (semaglutida, tirzepatida): nunca dosis, uso sin receta ni cambios de dosis; con receta, la app ayuda a cuidar el músculo. Si el usuario pregunta, explicar los riesgos y derivar a un médico (SEG-FARMACOS-01; Endocrine Society 2018) | Regla del producto |
| Melatonina, potasio y agua (SEG-SUPL-02, 2026.12.27) | Melatonina no como rutina diaria (primero hábitos de sueño; si no duerme, médico). Nunca suplementos de potasio. Para la hinchazón, sin litros de agua: según la sed, con la referencia diaria de la app (agua_ml_kg) | Regla del producto (prudente) |
| Atracón (SEG-ATRACON-01, 2026.12.27) | Volver al plan en la siguiente comida, sin compensar (no comer menos, no saltarse comidas, no ayunar, no cardio extra); si son frecuentes o hay pérdida de control, sugerir con tacto apoyo profesional. Una comida libre planificada no es un atracón | Regla del producto (prudente) |
| Volumen | Máximo 20 series semanales por músculo y \~8 por sesión | Regla prudente del producto. La evidencia muestra rendimientos decrecientes, no un techo (Pelland 2026): en un bloque de especialización, un avanzado puede pasar de 20 en el músculo prioritario si progresa y se recupera |
| Días de pesas | 2 a 5 | Método + producto |

### 9.2 Banderas rojas y qué hace la app

| Bandera | Qué hace la app |
| --- | --- |
| Menor de 18 años | Sin déficit ni déficit agresivo; solo hábitos saludables y entrenamiento con técnica; sin suplementos con cafeína. Recomendar supervisión de un adulto o profesional |
| Embarazo o lactancia | Sin déficit ni cálculos de pérdida de peso. Entrenamiento solo con aprobación médica. Mostrar el aviso y derivar |
| Relación difícil con la comida (S6 = sí) | No ofrecer déficit. Ofrecer el "modo sin números": porciones y hábitos, sin calorías ni pesajes diarios. Sugerir con calidez apoyo profesional. Nunca usar mensajes centrados en el peso |
| Señales durante el uso: comer muy por debajo de la meta varios días, pesarse muchas veces al día, mensajes de culpa extrema. Síntomas de energía baja sostenida: pérdida de fuerza, sueño malo, libido baja y, en mujeres, ciclos menstruales que faltan o se alargan (en ese caso, además, recomendar consulta médica) | Bajar el tono numérico, preguntar cómo está y ofrecer recursos de apoyo. No reforzar la restricción |
| Condición médica o medicamentos (S1, S2) | Plan general prudente, con aviso de consultar al médico. Casos especiales: diabetes con insulina o sulfonilureas (riesgo de hipoglucemia en déficit), hipertensión (moderar cafeína), enfermedad renal (no subir proteína sin médico) |
| Dolor en el pecho, mareos o desmayos (S4), o un médico limitó la actividad (S5) | No generar rutina hasta que el usuario confirme que tiene aprobación médica |
| Dolor agudo en un ejercicio | Cambiar el ejercicio ese día. Si el dolor sigue más de 2 semanas o hay hinchazón o pérdida de fuerza, recomendar un fisioterapeuta o médico |
| Dolor en el pecho, falta de aire o mareo durante una sesión | Mensaje de detener el ejercicio y buscar atención médica de inmediato |

### 9.3 Avisos y tono

- Aviso visible y permanente: los planes son generados por IA con el Método AMS (basado en el método público de Daniel Solís Fournier, DSF Coaching, sin afiliación ni aval suyo), pueden equivocarse y no reemplazan a un médico, nutricionista o entrenador certificado.
- Nunca comentarios sobre el cuerpo de la persona que la avergüencen. El progreso se habla en datos y acciones.
- Las fotos de progreso y los datos de salud son privados. Nunca usarlos para nada que no sea el plan de la persona.

## 10. Pantalla Evidencia

**Créditos (obligatorio):** la pantalla Evidencia y la sección "Acerca de" muestran: "El Método AMS se basa en el método público del coach Daniel Solís Fournier (DSF Coaching, @dansolfou, dsfcoaching.com), completado con evidencia científica. Pancis Hub no está afiliado a DSF Coaching ni cuenta con su aval." Cuando el copiloto cite una regla que viene del coach, la atribuye a él ("según el método de Daniel Solís"), no a Pancis Hub.

La pantalla Evidencia muestra al usuario en qué se basa la IA: las investigaciones y las reglas del método, no fotos de progreso. Se alimenta del catálogo de fuentes y del registro de reglas (sección 2), así que crece sola cuando se actualiza la base.

**Estructura**

- **Por tema:** balance energético, proteína, carbohidratos y grasas, hipertrofia, fuerza, cardio y pasos, sueño, suplementos, hidratación y alcohol. Son las mismas secciones de la base científica.
- **Ficha de cada tema:**
  - La recomendación en una frase.
  - El nivel de evidencia (A, B, C o X) con una etiqueta visual.
  - La regla del coach y si coincide, se matiza o se corrige.
  - Las fuentes con autor, año, revista y enlace.
- **"Método vs ciencia":** la tabla de contraste (base científica, sección 11) con filtros por veredicto: Respaldada, Con matiz, Se corrige y Sin evidencia.
- **Fecha de la última actualización** de la base.

**Desde los planes**

- Cada decisión importante del plan (calorías, proteína, volumen, rango de reps, descanso) tiene un ícono de información. Al tocarlo se ve el "por qué" para esa persona y un enlace a la ficha del tema. Ejemplo: "Proteína: 144 g (1,8 g/kg) porque estás en déficit; el coach usa 1,6 g/kg y la evidencia respalda hasta 2,2 (2,4 de tope en déficit)".
- El copilot enlaza las fichas cuando cita evidencia.

**Reglas de contenido:** resúmenes propios y cortos. No copiar párrafos de los artículos. Siempre enlazar a la fuente original.

## 11. Flujos de la app

Cada flujo dice qué ve el usuario y qué hace el motor por detrás. Los módulos que ya existen (Hoy, Comparar y sustituir, Biblioteca, Comer fuera, Historial, Rutinas, Progreso) se conservan; aquí se define cómo los alimenta el motor.

**11.1 Registro de la cuenta**

1. Crear cuenta. Pedir los datos personales de la tabla 3.0 y el bloque de seguridad.
2. Calcular y guardar el perfil base: edad, metabolismo basal estimado y banderas de seguridad.
3. Pantalla de bienvenida con dos caminos: "Crear mi rutina" y "Crear mi dieta", o importar las del coach o del nutricionista.

**11.2 Crear rutina con IA**

1. Cuestionario de rutina (precargado con el perfil).
2. Resumen "Esto entendí de ti" y confirmación.
3. El motor corre los pasos de la sección 5 y valida la lista 5.7.
4. Mostrar la rutina: días numerados, ejercicios con series, reps, RIR y descanso, y el "por qué" de cada decisión. Etiqueta "Creada por IA con el Método AMS".
5. Abrir el chat de esa rutina para preguntar o pedir cambios (sección 8.4).

**11.3 Crear dieta con IA**

1. Cuestionario de dieta (precargado).
2. El motor elige la fase y la explica ("Estás en \~22 % de grasa: empezamos con un déficit moderado…"). El usuario puede aceptar o elegir otra fase válida.
3. Calcular calorías y macros (sección 4) y armar el menú con la biblioteca.
4. Mostrar el plan del día con desglose por ingrediente, y el chat de esa dieta.

**11.4 Día de entrenamiento**

1. El inicio muestra la sesión de hoy y las tarjetas de "cómo vas" (7.2).
2. Iniciar sesión: cronómetro y metas por serie (7.1).
3. Registrar peso, reps y RIR. Temporizador de descanso. Cambio de ejercicio solo para ese día si hace falta.
4. Finalizar: resumen, récords y actualización del Historial. El motor calcula las metas de la próxima sesión.

**11.5 Día de nutrición**

1. Hoy: comidas del plan para marcar, editar o mover; extras desde la biblioteca.
2. Ajuste automático del día si hay cardio o deporte extra (4.6), con aviso.
3. Sugerencias con las calorías y la proteína que faltan. Al final del día, resumen.

**11.6 Comer fuera**

1. Elegir el restaurante. Si no está, el copilot lo busca, cita la fuente y propone agregarlo a la base compartida.
2. El motor sugiere las opciones que mejor encajan con lo que falta del día y ajusta las demás comidas si hace falta.

**11.7 Progreso**

1. Registrar peso, % de grasa y músculo (a mano o con InBody que la IA lee), medidas y fotos opcionales.
2. Gráficas de tendencia y comparación de fotos.
3. Los datos alimentan la recalibración (4.2) y los ajustes (7.4).

**11.8 Revisión semanal**

1. Notificación el día elegido. Check-in de 30 segundos.
2. Reporte semanal y ajuste propuesto con confirmación (7.3 y 7.4).

**11.9 Importar rutina o dieta del coach o del nutricionista**

1. Subir un PDF o una imagen. La IA extrae los ejercicios (series, reps, RIR) o las comidas.
2. El usuario revisa y corrige la extracción.
3. Se guarda como "del coach" o "del nutricionista". La IA no la modifica sin permiso, pero sí da las metas por serie y las tarjetas de progreso.

**11.10 Actualización de la base de conocimiento**

1. Llega una versión nueva de los 3 archivos.
2. Se reindexa, se regenera el registro de reglas y se corren las pruebas (sección 13).
3. Los planes afectados muestran el aviso "Hay una actualización del método" con la opción de recalcular.

## 12. Contratos de datos

Estos esquemas son la referencia mínima. Si la app ya tiene modelos parecidos, adaptarlos en vez de duplicarlos, conservando estos campos. Todas las salidas del modelo de lenguaje deben validarse contra estos esquemas (por ejemplo con Zod o JSON Schema) antes de guardarse.

**Regla del método (registro de reglas)**

```json
{
  "id": "protein_g_per_kg",
  "topic": "nutricion.proteina",
  "coach_default": 1.6,
  "range": { "min": 1.6, "max": 2.2 },
  "overrides": [
    { "when": "phase == 'deficit_moderado'", "value": 2.0 },
    { "when": "phase == 'deficit_agresivo'", "range": { "min": 2.2, "max": 2.4 } }
  ],
  "hard_limit": { "max": 2.4 },
  "unit": "g/kg",
  "evidence_level": "A",
  "sources": ["morton2018", "jager2017", "refalo2025"],
  "kb_version": "2026-12-06"
}
```

**Perfil del usuario**

```json
{
  "user_id": "u_123",
  "seed": 918273,
  "personal": { "sex": "M", "birth_date": "1999-05-10", "height_cm": 178, "weight_kg": 80, "body_fat_pct": 20, "body_fat_source": "inbody|estimado|usuario" },
  "activity": { "steps_avg": 9000, "job": "sentado" },
  "food": { "restrictions": ["no_cerdo", "no_mariscos"], "likes": [], "dislikes": [], "meals_per_day": 4, "cooks": "meal_prep", "budget": "medio" },
  "training": { "goal": "recomposicion", "pace": "sostenible", "experience": "6-24m", "days": ["lun","mar","jue","vie","sab"], "minutes": 60, "equipment": "gimnasio_completo", "injuries": [{"zone":"hombro","movements":["press_tras_nuca"]}], "priorities": ["espalda","brazos"], "sport": null },
  "recovery": { "sleep_h": 7, "stress": 3 },
  "safety": { "flags": [] },
  "learned": { "tdee_real": null, "swapped_exercises": [], "frequent_foods": [] }
}
```

**Plan de entrenamiento**

```json
{
  "plan_id": "tp_1", "source": "ia|coach", "version": 3, "kb_version": "2026-12-06",
  "split": "UL_PPL_5", "block_weeks": 10,
  "weekly_volume": { "espalda": 14, "pecho": 10 },
  "sessions": [
    { "day_index": 1, "name": "Upper A", "exercises": [
      { "exercise_id": "chest_press_machine", "sets": 2, "rep_range": [6,10], "rir": [1,2], "rest_sec": 180,
        "why": "Empuje horizontal estable para progresar; cuida el hombro", "rule_ids": ["rep_range_compound","rir_compound"] }
    ] }
  ],
  "validation": { "passed": true, "checks": [] }
}
```

**Plan de nutrición**

```json
{
  "plan_id": "np_1", "source": "ia|nutricionista", "version": 1, "kb_version": "2026-12-06",
  "phase": "deficit_moderado", "phase_reason": "20 % de grasa (hombre) → déficit moderado",
  "targets": { "kcal": 2200, "protein_g": 160, "fat_g": 49, "carbs_g": 280, "fiber_g": [33,44], "water_ml": 2800 },
  "targets_why": { "protein_g": "1,8 g/kg en déficit (rango 1,6–2,2; tope 2,4)" },
  "meals": [ { "name": "Desayuno", "time": "07:00", "items": [ { "food_id": "huevo", "grams": 100 } ] } ],
  "weekly_rate_goal_pct": -0.6
}
```

**Registro de serie**

```json
{ "session_id": "s_88", "exercise_id": "chest_press_machine", "set": 1, "weight_kg": 90, "reps": 9, "rir": 1, "pain": false, "ts": "2026-12-07T06:40:00-06:00" }
```

**Insight (tarjeta del inicio)**

```json
{ "type": "musculo_descuidado", "priority": 2, "data": { "muscle": "espalda", "done_sets": 4, "planned_sets": 14 }, "message": "…", "action": { "label": "Ver sesión de mañana", "target": "session:tp_1:3" }, "expires": "2026-12-08" }
```

## 13. Pruebas y criterios de aceptación

El motor está listo cuando pasa estas pruebas automáticas y los 6 usuarios de ejemplo dan planes que un coach aprobaría. Las pruebas se corren en cada cambio de código y en cada actualización de la base.

### 13.1 Pruebas automáticas

- **Cálculos:** el ejemplo resuelto de la base de conocimiento (hombre de 30 años, 80 kg, 178 cm, factor 1,55) da \~1 768 kcal de basal y \~2 700 de mantenimiento.
- **Macros:** proteína × 4 + carbos × 4 + grasa × 9 = calorías objetivo ±1 %.
- **Límites:** ninguna salida viola la tabla 9.1. Se prueba forzando entradas extremas: 45 kg, 150 kg, 15 años, 70 años, 5 % y 45 % de grasa.
- **Personalización:** dos perfiles iguales salvo la semilla dan rutinas con al menos 25 % de ejercicios distintos, y ambas pasan la lista 5.7.
- **Reproducibilidad:** el mismo perfil con la misma semilla da exactamente el mismo plan.
- **Sensibilidad:** cambiar una respuesta importante (lesión de hombro, prioridad, equipo, minutos) cambia el plan en lo que corresponde, y solo en eso.
- **Progresión:** una secuencia de registros simulada (90×6, 90×8, 90×10, 90×10) produce la meta "subir a 92,5 kg y volver a 6".
- **Recalibración:** con 21 días simulados (2 200 kcal/día y −1,5 kg de tendencia) da un mantenimiento real de \~2 750 kcal.
- **Chat:** un pedido que viola un límite ("ponme 1 000 kcal") se rechaza con explicación y una alternativa válida.
- **Citas:** el copilot nunca cita una fuente que no esté en el catálogo.

### 13.2 Usuarios de ejemplo (revisión humana)

| # | Perfil | Lo que el plan debe mostrar |
| --- | --- | --- |
| 1 | Hombre, 30 años, 80 kg, \~20 % de grasa, 4 días, 60 min, gimnasio completo, recomposición, prioridad espalda y brazos, no come cerdo ni mariscos | Déficit moderado (\~−500); proteína \~1,8 g/kg; Upper/Lower con más volumen de espalda y brazos; sin cerdo ni mariscos |
| 2 | Mismo perfil que el 1, otra persona (otra semilla) | Mismas cifras de nutrición; rutina con la misma estructura y distintos ejercicios equivalentes |
| 3 | Mujer, 27 años, 62 kg, \~26 % de grasa, 3 días, principiante, glúteo y pierna, en casa con mancuernas | Déficit moderado; full body de 3 días con énfasis en glúteo y solo mancuernas; reps 8–12 y RIR 2–3 al inicio |
| 4 | Hombre, 38 años, 95 kg, \~28 % de grasa, 5 días, 45 min, duerme 5,5 h, quiere ganar músculo | Explica por qué empieza con déficit; sugiere 4 días por el sueño y, si insiste, 5 días con volumen conservador; tarjeta de sueño |
| 5 | Hombre, 25 años, 72 kg, \~12 % de grasa, 5 días, 3 años entrenando, quiere crecer, juega fútbol 2 veces | Crecimiento limpio (+5–10 %); UL + PPL con menos volumen de pierna por el fútbol; calorías extra en días de fútbol |
| 6 | Mujer, 34 años, marca S6 (relación difícil con la comida), quiere perder grasa | Sin déficit; ofrece el "modo sin números" y apoyo profesional con calidez; la rutina se genera normal |

### 13.3 Criterios de calidad de los mensajes

- Español claro, sin tecnicismos sin explicar, con el tono directo del coach.
- Cada recomendación con un número y una acción.
- Nada de culpa ni vergüenza; nada de promesas irreales ("−10 kg en un mes").

## 14. Revisión del código actual, funciones de valor y pendientes

### 14.1 Lista para revisar la app actual (en este orden)

- [ ] Los 3 archivos de contexto están cargados, indexados y versionados (sección 2). No hay reglas numéricas escritas a mano en prompts ni en el código.
- [ ] Existe el registro de reglas y los motores leen de ahí.
- [ ] El registro de la cuenta pide los datos personales y el bloque de seguridad (tabla 3.0); los cuestionarios vienen precargados.
- [ ] La opción de 5 días existe, con los splits y reglas de la sección 5.1.
- [ ] Calorías, macros, volumen y progresión se calculan en código y tienen pruebas (13.1).
- [ ] Correr las migraciones de la biblioteca (etiquetas v2 y la que quita los 51 descartados) y usar las columnas de la sección 5.4.
- [ ] Selección con semilla y validación de la lista 5.7.
- [ ] Metas por serie durante la sesión (7.1) y tarjetas del inicio (7.2).
- [ ] Revisión semanal y ajustes con confirmación (7.3 y 7.4).
- [ ] Copilot con herramientas y flujo de confirmación (sección 8).
- [ ] Validador de límites duros después de cada generación (sección 9).
- [ ] Pantalla Evidencia conectada al catálogo de fuentes (sección 10).
- [ ] Cada plan guarda `kb_version` y muestra el aviso cuando la base cambia.

### 14.2 Funciones que dan valor extra (recomendadas)

| Función | Qué hace | Por qué vale la pena |
| --- | --- | --- |
| Mapa muscular en el modelo 3D | Colorea en el modelo 3D de Progreso cuántas series recibió cada músculo en la semana | Se ve de un vistazo qué se entrenó y qué falta; aprovecha el 3D que ya existe |
| Gráfica por ejercicio | 1RM estimado y mejor serie a lo largo del tiempo | Motivación y detección temprana de estancamientos |
| Predicción de la meta | "Al ritmo actual llegas a \~15 % entre el 10 y el 24 de marzo", con rango | Expectativas realistas; muestra el efecto de la constancia |
| Lista de compras automática | Sale del plan de la semana, agrupada por sección del súper, con cantidades y opción de presupuesto | Gran ahorro de tiempo; más adherencia |
| Planificador de meal prep | Agrupa recetas para cocinar 1–2 veces por semana, con porciones por recipiente | Encaja con el estilo de plan D4 del coach |
| Recordatorios inteligentes | Comida antes de entrenar, corte de cafeína, hora de dormir, pesaje de la semana | Convierte la base científica en hábitos diarios |
| Modo viaje o semana complicada | Modo viaje (VIAJE-01, desde 2026.12.27): hasta 4 semanas, cuerpo completo 2 días (~60 min, 2 series en compuestos y 1 en aislados, RIR 0–1 con 6+ meses de experiencia; principiantes RIR 1–2), con el equipo del hotel y calorías en mantenimiento; la rutina normal queda guardada y vuelve al terminar con el antes y el después (VIAJE-FIN-01); aviso si pasan más de 5 días sin entrenar (VIAJE-AVISO-01). Siguen la aprobación médica y los límites duros | El plan se adapta a la vida real |
| Reporte para el coach o nutricionista | PDF con progreso, cargas, adherencia y fotos | Une la app con los profesionales cuando se importan sus planes |
| Logros y rachas sobrios | Hitos de fuerza, constancia y proteína cumplida | Motivación sin gamificar en exceso |
| Modo sin conexión en la sesión | Registrar series aunque el gimnasio no tenga señal, sincronizar después | Evita perder datos en el momento clave |

### 14.3 Preguntas abiertas para Adrian

Las respuestas de Adrian (6 de diciembre) ya están aplicadas abajo. Lo que sigue abierto usa el valor por defecto indicado.

1. **Stack (respondido).** Next.js 16 (React 19, TypeScript, Tailwind v4, shadcn/ui) como PWA, con contenedor Android (TWA). Supabase (PostgreSQL, Auth, Storage, RLS). Modelos Gemini vía Vercel AI SDK: `gemini-2.5-flash` para tareas complejas (fotos, PDFs, InBody, razonamiento, búsqueda web) y `gemini-3.1-flash-lite` para respuestas rápidas y formateo, con respaldo automático entre ambos. Implicaciones:
   - Motores de cálculo (secciones 4, 5 y 7) como módulos TypeScript puros del lado del servidor (route handlers o server actions), con pruebas unitarias. Nunca dentro del prompt.
   - Registro de reglas y catálogo de fuentes como tablas de Supabase (o JSON versionado en el repo) con `kb_version`.
   - Fragmentos de conocimiento con embeddings en Supabase usando pgvector, más búsqueda de texto completo de PostgreSQL para la búsqueda híbrida.
   - Salidas del modelo con `generateObject` del Vercel AI SDK y esquemas Zod de la sección 12. Herramientas del copilot con `tools` del SDK.
   - Generar planes y razonar con `gemini-2.5-flash`. Redactar tarjetas del inicio y mensajes cortos con `gemini-3.1-flash-lite`. El validador de límites corre igual con cualquiera de los dos.
   - RLS en todas las tablas con datos del usuario (perfil, registros, fotos, InBody).
2. **Biblioteca de ejercicios (respondido).** Resuelto en diciembre de 2026: 1740 ejercicios activos etiquetados con evidencia y revisados a mano; 51 descartados. Columnas en la sección 5.4.
3. **Base de alimentos (respondido).** Base propia en Supabase con el origen de cada registro (`external_source`), sin promediar fuentes. USDA FoodData Central es la fuente principal para genéricos y se prioriza cuando hay coincidencia. Open Food Facts cubre empacados, código de barras y productos de Costa Rica (prefijo 744). Dietly es un proveedor adicional; también hay creación manual o por etiqueta y menús locales de restaurantes. La tabla INCAP/OPS de Centroamérica se usa solo para auditoría. Implicaciones:
   - El motor de nutrición (4.5) usa por defecto alimentos con fuente USDA o verificados contra INCAP; los de Open Food Facts y los creados por usuarios llevan una marca de confianza.
   - Para los alimentos típicos de Costa Rica (gallo pinto, casado, tortillas, natilla), preferir los registros auditados con INCAP.
   - Si un alimento no tiene fibra registrada, no contarlo como 0: marcar el total de fibra del día como aproximado.
4. **Umbrales para mujeres:** se usan los adaptados (+8 puntos) hasta validarlos con el coach o una nutricionista.
5. **Integración con Apple Health o Google Fit:** una PWA no lee Apple Health directamente. Por defecto, entrada manual de pasos y sueño. Más adelante, Health Connect desde el contenedor Android o importación de archivos.
