# Documentación de julio que sigue vigente

Reúne en un solo archivo las partes de la documentación de julio (paquete `spec/` y documentos del 26 de julio) que siguen vigentes. Manda `01-metodo-y-ia/especificacion.md`: donde algo de aquí choque con ella, gana la especificación. Cada sección conserva el texto original, solo con los títulos bajados un nivel.

## Índice

1. Gobierno científico (`04_SCIENTIFIC_GOVERNANCE.md`)
2. Motor de sustituciones nutricionales (`05_NUTRITION_SWAP_ENGINE.md`)
3. Plataforma de datos de alimentos (`06_FOOD_DATA_PLATFORM.md`)
4. Programación del entrenamiento (`07A_TRAINING_PROGRAMMING_SPLITS_TEMPO_FAILURE.md`)
5. Biometría e InBody 3D (`09_BIOMETRICS_INBODY_3D.md`)
6. Biblioteca de evidencia y RAG (`10_EVIDENCE_LIBRARY_AND_RAG.md`)
7. Seguridad, privacidad y límites de salud (`14_SECURITY_PRIVACY_SAFETY.md`)
8. Registro de fuentes semilla (`19_SOURCE_REGISTER.md`)
9. Chat con IA (26 de julio) (`06-chat-ia.md`)
10. Generación automática (26 de julio) (`08-generacion-automatica.md`)
11. Biblioteca de investigaciones (26 de julio) (`09-biblioteca-investigaciones.md`)
12. Esquema: respuesta de sustitución nutricional (`NUTRITION_SWAP_RESPONSE.md`)
13. Esquema: respuesta de sustitución de ejercicio (`EXERCISE_SWAP_RESPONSE.md`)
14. Esquema: registro de evidencia (`EVIDENCE_RECORD.md`)
15. Plantilla: revisión de investigación (`RESEARCH_REVIEW_TEMPLATE.md`)
16. Plantilla: aceptación de una función (`FEATURE_ACCEPTANCE_TEMPLATE.md`)

---

## 1. Gobierno científico

_Archivo original: `docs/04_SCIENTIFIC_GOVERNANCE.md`_


### Promesa correcta

No prometer “100 % comprobado”. Prometer recomendaciones trazables basadas en la mejor evidencia disponible, con limitaciones, nivel de confianza y fecha de revisión.

### Jerarquía

1. Guías y consensos reconocidos.
2. Revisiones sistemáticas y metaanálisis.
3. Ensayos controlados.
4. Estudios longitudinales.
5. Estudios agudos, biomecánicos o EMG.
6. Opinión experta y contenido educativo.

Un estudio EMG puede informar excitación muscular aguda, pero no prueba por sí solo hipertrofia regional longitudinal.

### Grados

- **A:** evidencia consistente y aplicable.
- **B:** favorable con limitaciones.
- **C:** evidencia indirecta o limitada.
- **D:** hipótesis, inferencia biomecánica o práctica.

### Registro de afirmaciones

Cada claim debe incluir texto, dominio, población, resultado, grado, referencias, limitaciones, vigencia, revisor y fecha.

### Macronutrientes

No usar un único número universal. Trabajar con rangos, objetivo, fase energética, entrenamiento, composición corporal, preferencias y seguridad.

### Revisión

- Revisión trimestral de reglas críticas.
- Búsqueda mensual de novedades.
- Alertas de retractación.
- Versionado.
- Aprobación humana antes de cambiar reglas de alto impacto.

### Formato de respuesta

Separar datos del usuario, cálculo, evidencia, inferencia, recomendación, limitación y acción.

---

## 2. Motor de sustituciones nutricionales

_Archivo original: `docs/05_NUTRITION_SWAP_ENGINE.md`_


### Propósito

Encontrar la porción de uno o varios alimentos que minimiza la diferencia respecto al alimento o comida original.

### Vector objetivo

```text
T = [kcal, proteína, carbohidratos, grasa, fibra]
```

El optimizador busca cantidades dentro de límites realistas.

### Error por nutriente

```text
error = abs(candidato - objetivo) / max(objetivo, epsilon)
```

### Función base

```text
E = wK*error_kcal + wP*error_proteína + wC*error_carbohidratos
  + wG*error_grasa + wF*error_fibra + penalizaciones
```

```text
score = clamp(10 * (1 - E_normalizado), 0, 10)
```

### Pesos contextuales iniciales

#### Alimento proteico

- Proteína 0.35.
- Calorías 0.25.
- Grasa 0.20.
- Carbohidratos 0.15.
- Fibra 0.05.

#### Fuente de carbohidratos

- Carbohidratos 0.35.
- Calorías 0.25.
- Proteína 0.15.
- Grasa 0.15.
- Fibra 0.10.

#### Comida completa

- Calorías 0.25.
- Proteína 0.30.
- Carbohidratos 0.20.
- Grasa 0.15.
- Fibra 0.10.

Son parámetros a calibrar, no conclusiones científicas.

### Penalizaciones

- Alergia o restricción: excluir.
- Datos incompletos.
- Porción irreal.
- Estado crudo/cocido ambiguo.
- Función alimentaria diferente.
- Baja calidad del dato.

### Combinaciones

Permitir hasta dos o tres alimentos para acercarse al objetivo, por ejemplo pancakes más una fuente proteica.

### Reajuste diario

```text
restante = objetivo_diario - consumido_confirmado
```

Puede proponer cambios en comidas pendientes, pero no aplicarlos sin confirmación.

### Respuesta obligatoria

- Porción original y sustituta.
- Calorías y macros antes/después.
- Diferencias absolutas y porcentuales.
- Compatibilidad.
- Confianza de datos.
- Fuente.
- Explicación.
- Ajuste opcional.

### Regla del ejemplo huevos/pancakes

No usar valores genéricos. Solicitar receta, marca o registro específico de pancakes antes de calcular.

---

## 3. Plataforma de datos de alimentos

_Archivo original: `docs/06_FOOD_DATA_PLATFORM.md`_


### Arquitectura híbrida

1. Base local.
2. USDA FoodData Central.
3. Open Food Facts.
4. Alimentos personalizados.
5. Proveedor premium opcional futuro.

### USDA FoodData Central

Adecuado para alimentos genéricos y nutrientes. Sus datos se publican bajo CC0. La API key debe permanecer en servidor.

### Open Food Facts

Adecuado para productos empacados, códigos de barras, marcas e imágenes. Sus datos son colaborativos y pueden estar incompletos; debe mostrarse calidad y fuente.

### Flujo

```text
consulta -> alias español -> búsqueda local -> proveedores externos
-> normalización -> deduplicación -> selección -> importación local
```

### Interfaz

```ts
interface FoodProvider {
  search(query: string, locale: string): Promise<ProviderFood[]>
  getById(id: string): Promise<ProviderFood | null>
  getByBarcode?(barcode: string): Promise<ProviderFood | null>
  normalize(input: unknown): NormalizedFood
  healthcheck(): Promise<boolean>
}
```

### Modelo normalizado

Nutrientes por 100 g, nombre, traducción, marca, código, imagen, preparación, fuente, confianza, fecha e identificador externo.

### Preparación

`raw`, `cooked`, `boiled`, `baked`, `fried`, `grilled`, `drained`, `prepared`, `unknown`.

No fusionar arroz crudo y arroz cocido.

### Calidad

- Verificado.
- Externo.
- Personalizado.
- Incompleto.

### Caché

- Búsquedas externas: 24 horas.
- Detalle: 30 días.
- Alimentos elegidos: persistentes.

### Imágenes

Usar imagen licenciada del proveedor, imagen propia o placeholder. Registrar atribución.

### Costa Rica y español

Añadir alias locales, unidades comunes, productos de Open Food Facts y alimentos personalizados; curación regional futura.

---

## 4. Programación del entrenamiento

_Archivo original: `docs/07A_TRAINING_PROGRAMMING_SPLITS_TEMPO_FAILURE.md`_


### Referencia comunicativa correcta

La referencia correcta es **Jeff Nippard**.

Pancis Hub puede inspirarse en su forma de traducir investigación a decisiones prácticas sobre nutrición, ejercicios, series, repeticiones, RIR, RPE, divisiones y progresión.

Debe tratarse como:

- inspiración comunicativa;
- fuente secundaria de descubrimiento;
- ejemplo de divulgación basada en evidencia.

No debe reemplazar estudios, revisiones sistemáticas, metaanálisis o consensos independientes.

### Objetivo del motor

Ayudar a decidir:

- cuántos días entrenar;
- qué división utilizar;
- cuántas veces entrenar cada músculo;
- cuánto volumen distribuir;
- qué series y repeticiones usar;
- qué tan cerca del fallo entrenar;
- cuánto descansar;
- qué tempo utilizar;
- cómo progresar;
- cuándo revisar fatiga o descarga.

No debe responder con una plantilla universal.

### Divisiones que debe soportar

#### Full Body

Adecuada normalmente para:

- 2 o 3 días disponibles;
- principiantes;
- personas con poco tiempo semanal;
- usuarios que desean repartir el estímulo por músculo.

Ventajas:

- buena frecuencia;
- descanso entre sesiones;
- estructura simple.

Limitaciones:

- sesiones potencialmente largas;
- necesidad de administrar fatiga y orden.

#### Upper / Lower

Adecuada normalmente para:

- 4 días;
- usuarios principiantes avanzados o intermedios;
- frecuencia aproximada de dos veces por semana por región.

Ejemplo:

```text
Lunes: Upper
Martes: Lower
Jueves: Upper
Viernes: Lower
```

#### Push / Pull / Legs

Puede utilizarse como:

- 3 días;
- ciclo continuo;
- 5 días;
- 6 días.

El sistema debe mostrar la frecuencia real. Un PPL de 3 días reiniciado cada semana suele dar una exposición semanal por grupo, mientras que un ciclo continuo cambia esa frecuencia.

#### Upper / Lower / Push / Pull / Legs

Adecuada normalmente para:

- 5 días;
- usuarios con más disponibilidad;
- intermedios o avanzados;
- distribución de mayor volumen.

Debe detectar solapamientos:

- tríceps y deltoides anterior entre upper y push;
- bíceps entre upper y pull;
- fatiga de pierna entre lower y legs.

#### Especialización

La arquitectura debe soportar:

- énfasis en brazos;
- espalda;
- glúteo;
- deltoides;
- músculos rezagados.

### Selección de días

El sistema debe preguntar:

- días disponibles;
- duración máxima por sesión;
- experiencia;
- objetivo;
- preferencias;
- equipo;
- recuperación;
- otros deportes;
- adherencia;
- músculos prioritarios.

La recomendación debe priorizar:

1. adherencia;
2. volumen distribuible;
3. recuperación;
4. frecuencia práctica;
5. preferencias.

No debe asumir que entrenar más días siempre es mejor.

### División y evidencia

Cuando el volumen está igualado, las rutinas split y full body producen resultados similares en fuerza e hipertrofia.

Por tanto, la división debe tratarse como una herramienta para distribuir:

- volumen;
- frecuencia;
- fatiga;
- tiempo;
- preferencias.

No como un estímulo independiente superior.

### Frecuencia muscular

El sistema debe mostrar cuántos estímulos recibe cada músculo.

Ejemplo:

```text
Pectoral: 2 estímulos/semana
Espalda: 2 estímulos/semana
Cuádriceps: 1 estímulo/semana
Isquiotibiales: 2 estímulos/semana
```

Debe interpretar la frecuencia principalmente como una forma de distribuir volumen y calidad de trabajo.

### Volumen semanal

Distinguir:

- series directas;
- series indirectas;
- series fraccionales;
- calentamientos;
- series efectivas.

Ejemplo:

- press de banca: directo para pectoral;
- contribución indirecta para tríceps y deltoides anterior;
- remo: directo para espalda e indirecto para bíceps.

No usar un número universal de series ideal.

Mostrar:

- volumen actual;
- frecuencia;
- evolución;
- rendimiento;
- recuperación;
- rendimientos decrecientes.

### Entrenamiento al fallo

Diferenciar:

- fallo técnico;
- fallo concéntrico momentáneo;
- fallo percibido;
- RIR;
- RPE;
- pérdida de velocidad.

Reglas:

- el fallo no es obligatorio en todas las series;
- la proximidad al fallo importa;
- el costo de fatiga depende del ejercicio;
- el fallo puede ser más práctico en ejercicios estables y aislados;
- puede ser menos conveniente en compuestos técnicamente exigentes;
- la última serie puede tener una recomendación distinta.

Ejemplo:

```text
Sentadilla:
2-3 RIR en la mayoría de series.

Extensión de cuádriceps:
0-2 RIR según técnica, fatiga y recuperación.
```

Son sugerencias contextuales, no reglas universales.

### Tempo y cadencia

Guardar el tempo en cuatro fases:

```text
excéntrica - pausa inferior - concéntrica - pausa superior
```

Ejemplo:

```text
2-0-1-0
```

Significa:

- 2 segundos excéntricos;
- sin pausa inferior;
- 1 segundo concéntrico;
- sin pausa superior.

Reglas:

- una excéntrica controlada puede mejorar técnica y consistencia;
- “cadencia 2” es ambiguo y debe aclararse;
- el sistema debe preguntar si significa dos segundos excéntricos o dos segundos totales;
- el tempo no debe ser innecesariamente lento;
- repeticiones extremadamente lentas pueden reducir carga y repeticiones;
- la concéntrica puede realizarse con intención de acelerar.

### Repeticiones

Usar rangos:

```text
3 × 8-10
```

Progresión doble:

1. mantener carga;
2. aumentar repeticiones;
3. al completar el máximo con el RIR objetivo, aumentar carga;
4. volver a la parte baja del rango.

Considerar:

- ejercicio;
- estabilidad;
- objetivo;
- carga;
- técnica;
- comodidad articular;
- fatiga.

### Descansos

El descanso debe permitir conservar rendimiento y técnica.

Considerar:

- multiarticular o aislado;
- carga;
- repeticiones;
- proximidad al fallo;
- caída de rendimiento;
- tiempo disponible.

No imponer descansos cortos solo por sensación de intensidad.

### Progresión

Soportar:

- doble progresión;
- aumento de carga;
- aumento de repeticiones;
- aumento de series;
- mejora de ROM;
- mejor control;
- menor RIR con misma carga;
- bloques.

Analizar varias sesiones, no una sola.

### Fatiga y recuperación

Considerar:

- sueño;
- estrés;
- rendimiento;
- dolor;
- caída de repeticiones;
- motivación;
- volumen;
- adherencia;
- deportes adicionales.

No diagnosticar sobreentrenamiento.

### Deload

Puede sugerirse cuando existan varios indicadores persistentes.

Opciones:

- reducir series;
- reducir carga;
- aumentar RIR;
- reducir frecuencia temporal;
- mantener técnica.

No aplicarlo sin confirmación.

### Datos nuevos

#### training_preferences

- days_available;
- max_session_minutes;
- preferred_splits;
- disliked_splits;
- other_sports;
- priority_muscles.

#### program_blocks

- start_date;
- end_date;
- objective;
- split_type;
- progression_model;
- deload_strategy.

#### exercise_prescriptions

- set_min;
- set_max;
- rep_min;
- rep_max;
- rir_min;
- rir_max;
- tempo_eccentric;
- tempo_bottom_pause;
- tempo_concentric;
- tempo_top_pause;
- rest_min;
- rest_max.

#### muscle_weekly_loads

- direct_sets;
- fractional_sets;
- frequency;
- last_updated.

### Herramientas del copiloto

Añadir:

- `recommend_training_split`
- `compare_training_splits`
- `calculate_muscle_frequency`
- `calculate_weekly_volume`
- `analyze_failure_exposure`
- `interpret_tempo`
- `recommend_rep_range`
- `recommend_rest_interval`
- `propose_progression`
- `analyze_recovery_signals`

### Respuesta del sistema

```text
Recomendación principal
Por qué encaja contigo
Distribución semanal
Frecuencia por músculo
Volumen estimado
Series/repeticiones/RIR
Tempo
Descansos
Solapamientos
Alternativas
Evidencia
Nivel de confianza
```

### Reglas de seguridad

- no entrenar atravesando dolor agudo;
- no diagnosticar lesiones;
- no recomendar fallo sistemático sin contexto;
- no aumentar simultáneamente frecuencia, volumen e intensidad;
- no usar rankings absolutos;
- no ocultar evidencia incierta.

### Casos de prueba

- principiante de 3 días;
- intermedio de 4 días;
- usuario de 5 días;
- PPL de 3 y 6 días;
- upper/lower/PPL híbrido;
- sesiones de 45 minutos;
- alta fatiga;
- cadencia ambigua;
- fallo en todos los ejercicios;
- solapamiento excesivo;
- deporte concurrente.

---

## 5. Biometría e InBody 3D

_Archivo original: `docs/09_BIOMETRICS_INBODY_3D.md`_


### Objetivo

Visualizar progreso de forma premium sin convertir una estimación en una certeza.

### Datos

Peso, masa muscular esquelética, masa grasa, porcentaje graso, agua, grasa visceral, medidas, segmentos, ECW/TBW, impedancia, fecha y condiciones.

### Cuerpo 3D

Tecnología sugerida: Three.js, React Three Fiber y modelo glTF optimizado.

Segmentos: brazo izquierdo, brazo derecho, tronco, pierna izquierda y pierna derecha.

### Interacción

Hover, click, tooltip, comparación temporal, vista frontal/posterior, zoom y alternativa 2D accesible.

### Regla de precisión

Mostrar únicamente valores medidos o importados. Si el reporte solo ofrece masa magra segmental, no inventar grasa segmental ni llamarla músculo exacto: la masa libre de grasa incluye otros componentes.

### Comparación

Priorizar tendencias y mediciones bajo condiciones similares. Evitar conclusiones basadas en pocos días.

### Importación

MVP: entrada manual y archivo privado. Futuro: parser de PDF con revisión y confirmación.

### Aviso

La BIA es una estimación indirecta y puede variar por hidratación y condiciones de medición.

---

## 6. Biblioteca de evidencia y RAG

_Archivo original: `docs/10_EVIDENCE_LIBRARY_AND_RAG.md`_


### Fuentes gratuitas

- PubMed E-utilities.
- Europe PMC.
- Crossref.
- OpenAlex.
- Guías oficiales.
- Archivos subidos legalmente.

### Roles

- OpenAlex/Crossref: descubrimiento y metadata.
- PubMed/Europe PMC: literatura biomédica.
- Europe PMC OA o documentos autorizados: texto completo.

### Copyright

No descargar ni almacenar PDFs protegidos sin permiso. Guardar metadata, identificadores, enlaces, resúmenes propios y fragmentos autorizados.

### Pipeline

```text
búsqueda -> deduplicación DOI/PMID -> clasificación
-> retractación -> extracción autorizada -> segmentación
-> embeddings -> revisión -> publicación
```

### Documento

Título, autores, año, DOI, PMID, tipo, población, intervención, comparador, resultados, limitaciones, licencia, acceso y última revisión.

### Claims

Crear afirmaciones estructuradas asociadas a referencias, grado, población y limitaciones.

### Actualización

Alertas mensuales, revisión manual, versionado y fecha visible.

---

## 7. Seguridad, privacidad y límites de salud

_Archivo original: `docs/14_SECURITY_PRIVACY_SAFETY.md`_


### Datos sensibles

Biometría, fotografías, dieta, conversaciones, archivos, alergias e historial.

### Controles

RLS, almacenamiento privado, URLs firmadas, cifrado en tránsito, validación en servidor, auditoría, eliminación y exportación futura.

### IA

Enviar solo contexto necesario, permitir borrar conversaciones y no utilizar datos para entrenamiento sin consentimiento.

### Límites

Escalar dietas extremas, señales de trastorno alimentario, síntomas graves, lesiones agudas, recomendaciones farmacológicas y casos de menores.

### Aviso

> Pancis Hub es una herramienta educativa y de seguimiento. No sustituye la evaluación, el diagnóstico ni el tratamiento de profesionales de la salud.

### Alergias

Son restricciones duras: nunca mostrar candidatos incompatibles.

### Evidencia

No citar retractados, fuentes inexistentes o influencers como prueba primaria.

### 3D

El cuerpo es una visualización genérica, no un escaneo ni reconstrucción del usuario.

---

## 8. Registro de fuentes semilla

_Archivo original: `docs/19_SOURCE_REGISTER.md`_


Este registro es una semilla y debe versionarse.

### Nutrición

- Morton RW et al. Protein supplementation and resistance training. PMID: 28698222.
- Helms ER et al. Dietary protein during caloric restriction in resistance-trained lean athletes. PMID: 24092765. DOI: 10.1123/ijsnem.2013-0054.
- Nunes EA et al. Protein intake to support muscle mass and function. PMID: 35187864.
- Dietary Recommendations for Body Mass and Composition Manipulation in Athletes. 2025. PMID: 40841871. DOI: 10.1007/s40279-025-02285-4.
- ACSM. Nutrition and Athletic Performance. PMID: 19225360.

### Entrenamiento

- ACSM Position Stand: Resistance Training Prescription. 2026. PMID: 41843416.
- Robinson ZP et al. Proximity to failure meta-regressions. PMID: 38970765. DOI: 10.1007/s40279-024-02069-2.
- Refalo MC et al. Proximity-to-failure and hypertrophy. PMID: 36334240.
- Schoenfeld BJ et al. Weekly volume and muscle mass. PMID: 27433992. DOI: 10.1080/02640414.2016.1210197.
- Resistance Training Dose Response meta-regressions. PMID: 41343037.
- Effects of range of motion on muscle development. PMID: 32030125.
- Muscle length and regional hypertrophy review. PMID: 40570881. DOI: 10.1055/a-2615-4935.
- Exercise selection and regional hypertrophy. PMID: 34743671. DOI: 10.1080/02640414.2021.1929736.
- Pectoralis major excitation in flat and inclined bench press. PMID: 34644424. DOI: 10.1111/sms.14082.

### Biometría

- InBody Result Sheet Interpretation: https://research.inbody.com/result-sheet-interpretation/
- LaForgia J et al. Validity of segmental BIA. PMID: 19114394.
- Ward LC. Segmental BIA update. PMID: 22814626.

### APIs de alimentos

- USDA FoodData Central: https://fdc.nal.usda.gov/api-guide/
- Open Food Facts: https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/

### Investigación

- PubMed E-Utilities: https://eutilities.github.io/site/
- Europe PMC: https://europepmc.org/developers
- Crossref REST API: https://www.crossref.org/documentation/retrieve-metadata/rest-api/
- OpenAlex: https://developers.openalex.org/

### Ejercicios e inspiración

- wger: https://wger.readthedocs.io/
- Jeff Nippard: https://jeffnippard.com/ — referencia comunicativa, no sustituto de literatura científica.


### Programación del entrenamiento — actualización

#### Split versus Full Body

Ramos-Campo DJ et al. Efficacy of Split Versus Full-Body Resistance Training on Strength and Muscle Growth: A Systematic Review With Meta-Analysis. 2024. PMID: 38595233. DOI: 10.1519/JSC.0000000000004774.

#### Volumen y frecuencia

Pelland JC et al. The Resistance Training Dose Response: Meta-Regressions Exploring the Effects of Weekly Volume and Frequency on Muscle Hypertrophy and Strength Gains. 2025. PMID: 41343037.

Schoenfeld BJ et al. How many times per week should a muscle be trained to maximize muscle hypertrophy? PMID: 30558493.

#### Fallo y proximidad al fallo

Grgic J et al. Effects of resistance training performed to repetition failure or non-failure on muscular strength and hypertrophy. PMID: 33497853. DOI: 10.1016/j.jshs.2021.01.007.

Refalo MC et al. Influence of Resistance Training Proximity-to-Failure on Skeletal Muscle Hypertrophy. PMID: 36334240.

#### Tempo

Schoenfeld BJ et al. Effect of repetition duration during resistance training on muscle hypertrophy. PMID: 25601394. DOI: 10.1007/s40279-015-0304-0.

#### Descansos

Singer A et al. Give it a rest: a systematic review with Bayesian meta-analysis on the effect of inter-set rest interval duration on muscle hypertrophy. 2024. PMID: 39205815. DOI: 10.3389/fspor.2024.1429789.

#### Consenso

Currier BS et al. ACSM Position Stand. Resistance Training Prescription for Muscle Function, Hypertrophy, and Physical Performance in Healthy Adults. 2026. PMID: 41843416. DOI: 10.1249/MSS.0000000000003897.

---

## 9. Chat con IA (26 de julio)

_Archivo original: `docs-previos-vigentes/06-chat-ia.md`_


**Fase:** MVP (versión con contexto básico) → se profundiza en v2 con biblioteca de investigaciones completa

### Qué resuelve

El requisito explícito acá es que **no sea un chatbot genérico de nutrición pegado al costado de la app**. Tiene que comportarse como una conversación con alguien que conoce los datos reales de la persona — su biometría, su dieta y rutina actuales, y las fuentes científicas que el sistema ya tiene cargadas — de la misma forma en que esta conversación tiene contexto de lo que ya se habló antes.

### Diferencia entre "chatbot" y lo que se pide acá

| Chatbot genérico | Lo que necesita Pancis Hub |
|---|---|
| Responde con conocimiento general del modelo, sin ver los datos del usuario | Recibe como contexto la biometría, macros objetivo, dieta/rutina del día y los `research_sources` relevantes antes de responder |
| Cada pregunta es independiente | Tiene memoria de la conversación (`chat_messages`) dentro de la sesión del usuario |
| Puede inventar cifras con total confianza | Debe distinguir explícitamente cuándo una cifra viene de una fuente verificada del sistema y cuándo es una estimación general, y decirlo así en la respuesta |
| No sabe qué preguntarle de vuelta | Puede pedir aclaración si falta un dato biométrico necesario para responder con precisión |

### Diseño técnico: grounding, no solo prompt

Cada llamada a Gemini para el chat debe construirse con:

1. **Contexto del usuario:** su `biometric_profile` más reciente, `macro_targets` actuales, `diet_day`/`routine_day` de hoy.
2. **Contexto científico relevante:** no toda la biblioteca de investigaciones en cada llamada (sería carísimo en tokens y cuota), sino una búsqueda dirigida sobre `research_sources` según el tema de la pregunta (recuperación por palabras clave o embeddings, a definir en la implementación técnica).
3. **Instrucción explícita al modelo** de citar la fuente cuando la respuesta se apoye en un dato del sistema, y de aclarar cuando esté dando una opinión general no verificada contra la biblioteca.
4. **Historial reciente de la conversación**, no el historial completo indefinidamente (por límite de tokens y de cuota).

### Manejo de la cuota gratuita de Gemini

Ver el detalle completo de límites en `02-arquitectura-y-stack.md`. Lo que aplica específicamente al chat:

- El chat es, junto con la redacción de justificaciones de sustitución, el uso principal de la cuota de Gemini — hay que asumir que va a ser el cuello de botella del tier gratuito antes que cualquier otro módulo.
- Cachear respuestas a preguntas frecuentes con el mismo contexto nutricional no siempre es posible porque el contexto es personal, pero sí se puede cachear cosas como la explicación de un concepto general (ej. "qué es el timing de proteína") que no depende de datos individuales.
- Considerar un límite de mensajes por usuario por día en el MVP, comunicado con transparencia, mientras se mide el uso real.

### Casos de uso que debe cubrir en el MVP

- Preguntas abiertas de nutrición/entrenamiento con contexto del usuario ("¿por qué mi objetivo de proteína es este número?", "¿tiene sentido que hoy coma menos carbos si entreno piernas?").
- Consulta sobre un alimento no cargado en la biblioteca ("¿cuánta proteína tiene esto que no encuentro?") — la IA responde con una estimación clara marcada como no verificada, y el sistema ofrece guardarla en `foods` con `fuente = ia_sugerido` para revisión posterior.
- Sugerencia de sustituto cuando el usuario no tiene idea de qué elegir, tanto en dieta como en ejercicio (se conecta con `04-modulo-dieta.md` y `05-modulo-ejercicio.md`).

### Qué queda fuera de esta fase

- Generación completa de plan de dieta/rutina vía chat (eso es un flujo estructurado propio, `08-generacion-automatica.md`, no una respuesta de chat libre).
- Acceso del chat a la biblioteca de investigaciones completa con búsqueda semántica avanzada (en MVP alcanza con un set reducido y curado de fuentes; la búsqueda más sofisticada llega con `09-biblioteca-investigaciones.md` en v2).

---

## 10. Generación automática (26 de julio)

_Archivo original: `docs-previos-vigentes/08-generacion-automatica.md`_


**Fase:** v2 (depende de que `09-biblioteca-investigaciones.md` ya tenga cobertura suficiente)

### Qué resuelve

Un usuario nuevo se registra sin tener ni dieta ni rutina propia. En vez de dejarlo con una pantalla vacía, el sistema le arma un punto de partida completo basado en su biometría y objetivo, usando las mismas fórmulas y catálogo de ejercicios que ya usa el resto del sistema — no una recomendación genérica desconectada del resto de Pancis Hub.

### Por qué depende de la biblioteca de investigaciones

Generar una dieta y rutina completas desde cero es un salto de responsabilidad mayor que sustituir un ítem puntual: acá el sistema está tomando decisiones por la persona, no solo ofreciendo alternativas. Antes de habilitar esto:

- La cobertura de `formula_versions` para cálculo de macros debe estar validada, no ser el borrador inicial de `04-modulo-dieta.md`.
- El catálogo de `exercises` debe tener suficiente variedad por región muscular específica y por equipo disponible para armar una rutina balanceada real, no una lista corta repetida.

### Flujo propuesto

1. Onboarding recolecta biometría, objetivo (déficit/mantenimiento/superávit), nivel de experiencia en entrenamiento, días disponibles por semana, equipo disponible (gimnasio completo, casa con mancuernas, sin equipo, etc.) y restricciones alimentarias.
2. El sistema calcula `macro_targets` con la fórmula activa (igual que en el flujo manual).
3. Arma un `diet_day` base distribuyendo esos macros en comidas, priorizando alimentos verificados de `foods`/USDA sobre sugerencias no verificadas.
4. Arma una `routine` completa respetando días disponibles y equipo, con ejercicios elegidos para cubrir las regiones musculares específicas de forma balanceada (no solo "un ejercicio por grupo muscular grande").
5. Le muestra al usuario el plan generado con la posibilidad de pedir cambios puntuales inmediatamente, usando los mismos flujos de sustitución de `04-modulo-dieta.md` y `05-modulo-ejercicio.md` — la generación automática no es un sistema aparte, es un punto de partida sobre la misma infraestructura.

### Rol de la IA en este flujo

La selección de alimentos y ejercicios específicos para armar el plan es lógica determinística sobre datos ya estructurados (macros objetivo, catálogo de ejercicios etiquetado), no una llamada abierta a Gemini para "inventar" un plan. Usar la IA acá de forma directa consumiría cuota de forma innecesaria y sería menos confiable que un algoritmo de asignación sobre datos verificados. El rol de Gemini en este flujo se limita a redactar la explicación en lenguaje natural del plan generado ("por qué este plan tiene este reparto de macros y estos ejercicios"), no a decidir los números.

### Qué queda fuera de esta fase

- Ajuste continuo y automático del plan según adherencia real (eso es un sistema de feedback loop de v3, no de generación inicial).
- Planes que consideren lesiones o condiciones médicas específicas — esto requeriría supervisión profesional y está fuera del alcance de este documento por completo.

---

## 11. Biblioteca de investigaciones (26 de julio)

_Archivo original: `docs-previos-vigentes/09-biblioteca-investigaciones.md`_


**Fase:** versión mínima en MVP (solo las fuentes que ya sustentan fórmulas activas) → versión navegable completa en v2/v3

### Qué resuelve

Es la pieza que sostiene el principio central del proyecto: "ningún número mágico sin fuente". Es el lugar donde vive la evidencia (papers, posiciones oficiales, revisiones) que respalda cada fórmula de macros y cada clasificación de ejercicio por región muscular que usa el resto del sistema. También es, en su versión completa, un apartado navegable para que el usuario vea en qué se basa lo que la app le está diciendo.

### Dos capas distintas, no confundir

1. **Capa de datos (`research_sources` / `formula_versions`, ver `03-modelo-de-datos.md`):** existe desde el MVP. Es lo que consultan el módulo de dieta, el de ejercicio y el chat para citar fuentes. No requiere interfaz propia — es infraestructura.
2. **Capa navegable (`research_documents`, PDFs completos, resúmenes redactados para el usuario):** llega en v2/v3. Es la sección donde una persona curiosa puede entrar y leer por qué el sistema le recomienda lo que le recomienda, con el PDF original disponible.

### Contenido mínimo para el MVP

Antes de que `04-modulo-dieta.md` y `05-modulo-ejercicio.md` puedan pasar de "framework" a "números en producción", esta biblioteca necesita, como mínimo:

- Fuentes concretas para los rangos de proteína/carbohidratos/grasas por kg de peso corporal según objetivo (déficit, mantenimiento, superávit) y nivel de entrenamiento — revisiones sistemáticas o posiciones oficiales de asociaciones de nutrición deportiva reconocidas.
- Fuentes de biomecánica/EMG para al menos los grupos musculares principales (pecho, espalda, piernas, hombros) que sustenten la clasificación por región específica del catálogo de ejercicios.

Este trabajo de curaduría — buscar, leer y cargar las fuentes reales, no solo el framework para guardarlas — es una tarea separada de la implementación de software y debería tratarse como tal en la planificación (no es algo que "sale solo" al escribir el código).

### Curaduría y control de calidad

- Cada fuente cargada necesita: tipo (estudio, revisión sistemática, posición oficial), año, y por qué se considera confiable (revista, si tiene revisión por pares, si es consenso de una asociación reconocida vs. un estudio aislado).
- Preferir revisiones sistemáticas y metaanálisis sobre estudios individuales cuando estén disponibles, precisamente porque el sistema se apoya en esto para decisiones que afectan el progreso físico real de las personas.
- Rol de administrador/curador (ver `03-modelo-de-datos.md`) responsable de mantener esto actualizado — no debe ser editable por usuarios regulares.

### Versión navegable (v2/v3)

- Listado de investigaciones por área (nutrición, entrenamiento, biomecánica).
- Resumen en lenguaje simple de cada una, sin perder el link al documento original.
- Vínculo visible entre cada investigación y dónde se usa en el sistema (ej. "esta fuente sustenta tu objetivo de proteína actual").
- Buscador, para que el chat IA pueda hacer recuperación dirigida en vez de mandar toda la biblioteca como contexto en cada llamada (ver la nota de cuota de Gemini en `02-arquitectura-y-stack.md` y `06-chat-ia.md`).

### Qué queda fuera de esta fase

- Subida de investigaciones por parte de usuarios regulares (fuera de alcance completo — rompería el control de calidad).
- Traducción automática de papers en otros idiomas (evaluar en v3 según necesidad real).

---

## 12. Esquema: respuesta de sustitución nutricional

_Archivo original: `schemas/NUTRITION_SWAP_RESPONSE.md`_


```json
{
  "original": {"name": "", "grams": 0, "nutrients": {}},
  "replacement": {"items": [], "nutrients": {}},
  "difference": {},
  "compatibility": {
    "overall": 0,
    "calories": 0,
    "protein": 0,
    "carbs": 0,
    "fat": 0,
    "fiber": 0
  },
  "data_confidence": "verified | external | custom | incomplete",
  "warnings": [],
  "day_impact": {},
  "adjustment_options": [],
  "sources": []
}
```

Separar compatibilidad nutricional de confianza en la calidad del dato.

---

## 13. Esquema: respuesta de sustitución de ejercicio

_Archivo original: `schemas/EXERCISE_SWAP_RESPONSE.md`_


```json
{
  "original": {"exercise_id": "", "name": "", "goal": "", "primary_regions": []},
  "candidate": {"exercise_id": "", "name": ""},
  "compatibility": {
    "overall": 0,
    "regional_target": 0,
    "movement_pattern": 0,
    "resistance_profile": 0,
    "range_of_motion": 0,
    "stability": 0,
    "equipment": 0,
    "fatigue": 0,
    "skill": 0
  },
  "similarities": [],
  "differences": [],
  "advantages": [],
  "limitations": [],
  "set_rep_adjustment": null,
  "evidence_level": "A | B | C | D",
  "confidence": "high | moderate | low",
  "sources": []
}
```

---

## 14. Esquema: registro de evidencia

_Archivo original: `schemas/EVIDENCE_RECORD.md`_


```json
{
  "document_id": "",
  "title": "",
  "authors": [],
  "year": 0,
  "doi": null,
  "pmid": null,
  "document_type": "",
  "population": "",
  "question": "",
  "methods": "",
  "findings": "",
  "limitations": "",
  "applicability": "",
  "evidence_grade": "A | B | C | D",
  "is_retracted": false,
  "license": "",
  "source_url": "",
  "reviewed_at": "",
  "reviewed_by": ""
}
```

---

## 15. Plantilla: revisión de investigación

_Archivo original: `templates/RESEARCH_REVIEW_TEMPLATE.md`_


### Referencia

### Pregunta

### Población

### Diseño

### Intervención y comparador

### Resultados

### Limitaciones

### Aplicabilidad a Pancis Hub

### Claim propuesto

### Nivel de evidencia

### Decisión

- [ ] Incorporar
- [ ] Incorporar con advertencia
- [ ] No incorporar
- [ ] Requiere revisión

### Revisor y fecha

---

## 16. Plantilla: aceptación de una función

_Archivo original: `templates/FEATURE_ACCEPTANCE_TEMPLATE.md`_


### Problema

### Historia

### Reglas

### Casos normales

### Casos límite

### Seguridad

### Accesibilidad

### Pruebas

### Métricas

### Criterios de aceptación

- [ ]

### Evidencia relacionada
