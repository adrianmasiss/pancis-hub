# Decisiones tecnicas

## 2026-07-19 - Documentacion como fuente de verdad

La documentacion existente en raiz se mueve a `docs/` porque el README ya declara esa estructura. No se elimina contenido valido.

## 2026-07-19 - Implementacion por fases

El alcance completo del prompt excede un cambio unico seguro. El proyecto se construira por fases: arquitectura, fundamentos, datos/auth, modulos MVP y calidad.

## 2026-07-19 - Supabase como backend oficial

Se adopta Supabase para Auth, PostgreSQL, Storage y Row Level Security porque coincide con los requisitos del producto y cubre el modelo multiusuario.

## 2026-07-19 - Offline limitado por privacidad

La PWA no almacenara datos corporales sensibles sin proteccion en `localStorage`. El soporte offline priorizara shell de aplicacion, contenido no sensible y sincronizacion controlada.

## 2026-07-19 - Asistente deterministico inicial

Mientras no exista una API de IA configurada, el asistente usara reglas deterministicas y respuestas demo claramente identificadas. Las claves reales nunca se expondran en frontend.

## 2026-07-19 - Evidencia cientifica

No se inventaran estudios, autores, DOI ni citas. Cuando una referencia no este verificada se usara el placeholder `Referencia pendiente de verificacion.`.

## 2026-07-19 - npm como gestor de paquetes

Se fija npm porque ya esta instalado en el entorno de desarrollo y Vercel lo soporta de forma nativa. No se usara pnpm ni bun.

## 2026-07-19 - Tailwind CSS v4

Se adopta la version que genera `create-next-app@latest` (v4, tokens CSS en `globals.css`). shadcn/ui la soporta. No se hara downgrade a v3.

## 2026-07-19 - Supabase local con CLI

El desarrollo usa Supabase CLI + Docker en local, sin proyecto cloud. Las migraciones quedan preparadas para `supabase link` y `supabase db push` cuando exista un proyecto remoto.

## 2026-07-19 - Tema con next-themes

Modo claro/oscuro/sistema con `next-themes` (`attribute="class"`, default `system`, persistencia en localStorage). El fondo oscuro no sera negro puro. Se respetara `prefers-reduced-motion`.

## 2026-07-19 - Auth SSR con @supabase/ssr

Se usa `@supabase/ssr` (clientes de navegador y servidor + middleware de sesion). `auth-helpers` esta deprecada y no se usara.

## 2026-07-19 - i18n con modulo TypeScript plano

Los textos viven en `src/i18n/es-419.ts` como objeto tipado, sin libreria de i18n. El tipado estricto da autocompletado y la estructura por claves permite migrar a una libreria (por ejemplo next-intl) sin reescribir componentes.

## 2026-07-19 - Migraciones por dominio

Siete migraciones ordenadas por dominio (helpers, identidad, catalogos, nutricion, entrenamiento, progreso/diario, storage) en lugar de una migracion gigante o una por tabla. Respeta dependencias de claves foraneas y facilita revision.

## 2026-07-19 - Sin tabla de roles en el MVP

Los catalogos (`foods`, `food_portions`, `exercise_catalog`, `articles`, `article_references`) son de solo lectura para usuarios autenticados; la escritura se hace con service role (seed o procesos administrativos). Se crea un helper `is_admin()` que lee `app_metadata.role` del JWT para habilitar un rol admin futuro sin migrar datos.

## 2026-07-19 - Enums como text + CHECK

Los valores enumerados se modelan como `text` con constraint `CHECK` en SQL, espejados por enums Zod en la aplicacion. Los enums nativos de PostgreSQL complican las migraciones.

## 2026-07-19 - Politica de soft delete

Soft delete (`deleted_at`) en `foods`, `recipes`, `workout_plans`, `articles` y `meals`, porque otros registros historicos los referencian. Delete duro en datos correctivos del propio usuario (`meal_items`, `workout_sets`, `body_measurements`, `daily_checkins`, `progress_photos` con borrado del objeto en Storage). `nutrition_targets` nunca se borra: se archiva con `status`.

## 2026-07-19 - Calculo inicial de objetivos nutricionales

BMR con Mifflin-St Jeor, TDEE con factores de actividad 1.2 a 1.725, ajuste por objetivo (perdida de grasa -15 %, recomposicion -5 %, ganancia +10 %). Proteina 1.8 g/kg, grasa minima 0.8 g/kg, resto carbohidratos; fibra 14 g por 1000 kcal; agua 35 ml/kg. Piso de seguridad: nunca por debajo de BMR x 1.1. El resultado se guarda con `source = 'estimacion_inicial'` y se presenta siempre como estimacion editable, nunca como valor exacto.

## 2026-07-19 - Playwright diferido a Fase E

En Fases B y C solo se usa Vitest + React Testing Library. Playwright y los flujos end-to-end se agregan en la fase de calidad, cuando exista el MVP completo que probar.

## 2026-07-19 - proxy.ts en lugar de middleware.ts

Next.js 16 renombro la convencion `middleware` a `proxy`. La proteccion de
rutas y el refresco de sesion viven en `src/proxy.ts` + `src/lib/supabase/proxy.ts`.
El gate de onboarding se resuelve en layouts de servidor para no consultar
la base de datos en cada request del proxy.

## 2026-07-19 - GRANT explicitos ademas de RLS

El stack local no otorga por defecto privilegios de datos a `authenticated`.
La migracion `20260719120008_grants.sql` concede `select/insert/update/delete`
sobre `public` a `authenticated` (y todo a `service_role`), incluyendo
default privileges para tablas futuras. `anon` no recibe privilegios: la
autorizacion fila a fila sigue siendo responsabilidad de RLS.

## 2026-07-19 - Numeros de formulario con setValueAs

Los inputs numericos se registran en react-hook-form con
`setValueAs: toOptionalNumber` (src/lib/forms.ts): cadena vacia pasa a
`undefined` antes de validar. Se evito `z.preprocess`, que rompe la
inferencia de tipos entre react-hook-form y zodResolver.

## 2026-07-19 - Usuario demo sembrado en auth.users

El seed inserta el usuario demo directamente en `auth.users` con los campos
de token como cadena vacia (GoTrue falla con NULL). Es un patron valido solo
para el stack local; en cloud los usuarios se crean via Auth API.

## 2026-07-19 - Formula del motor de equivalencias

Puntaje de similitud (menor = mas similar), implementado en
`src/features/foods/lib/equivalence.ts`:

```
score = 1  x |dif calorias (kcal)|
      + 10 x |dif proteina (g)|
      + 4  x |dif carbohidratos (g)|
      + 6  x |dif grasas (g)|
      + 2  x |dif fibra (g)|
      + 120 si el grupo alimentario es distinto
      + 15  si el estado crudo/cocido es distinto
      - 12  si la alternativa es favorita del usuario
      - 6   si la alternativa fue usada recientemente
```

La cantidad sugerida iguala el "macro ancla" del grupo del alimento
original (carbohidratos para carbohidratos/frutas/legumbres, proteina
para proteinas, grasas para grasas, calorias para el resto), redondeada
a multiplos de 5 g y acotada a 5-1500 g. Si la alternativa casi no
aporta el macro ancla, se iguala por calorias. Las alergias,
restricciones y alimentos no deseados declarados se excluyen por
coincidencia de nombre (conservador y visible). Los intercambios se
presentan siempre como aproximaciones con sus diferencias visibles,
nunca como equivalencias exactas.

## 2026-07-19 - Service worker conservador

El SW nunca cachea peticiones a Supabase ni datos personales: red
primero con fallback a /offline en navegaciones y cache primero solo
para estaticos inmutables (_next/static, iconos, logos). Se registra
solo en produccion. Cumple el principio de no exponer datos corporales
sensibles en caches del navegador.

## 2026-07-19 - Fechas por defecto en cliente con zona local

`toISOString().slice(0,10)` da la fecha UTC y cerca de medianoche es
"manana" local (bug encontrado por la suite E2E). Todo valor por defecto
de fecha en formularios cliente usa `todayLocalISO()` (src/lib/dates.ts).

## 2026-07-19 - Buckets privados

`progress-photos` e `inbody-files`, ambos privados, con limite de tamano y validacion MIME, rutas con prefijo `user_id/` y politicas de storage por propietario. Acceso de lectura mediante URLs firmadas de corta duracion.

## 2026-07-21 - Proveedores externos de alimentos: solo gratuitos

Se integran USDA FoodData Central (clave gratuita) y Open Food Facts
(sin clave). Edamam queda descartado pese a aparecer en el prompt
original: su plan util es de pago y el proyecto solo usa servicios
gratuitos.

Reglas de la integracion:

- **Todo por 100 g.** Cada proveedor normaliza a `NormalizedFood` antes
  de tocar la app; ningun modulo conoce la forma cruda de una respuesta.
  Coincide con la unidad del catalogo local.
- **Local primero.** La busqueda externa complementa al catalogo, nunca
  lo reemplaza. Cachea en `external_food_cache` (TTL 7 dias) porque las
  APIs gratuitas tienen limites de uso; nunca se cachea una respuesta
  vacia, para no congelar el resultado de un fallo.
- **Catalogo compartido.** Lo importado entra con `owner_user_id` null y
  un indice unico `(external_source, external_id)`: la deduplicacion es
  global y nadie reimporta lo que otro ya trajo. La escritura la hace el
  cliente service role, igual que las imagenes.
- **El cliente no manda macros.** `importExternalFood` recibe solo
  `(source, externalId)` y vuelve a pedir el dato al proveedor. Un
  usuario puede decir "importa el fdcId 12345", nunca "importa esto con
  estos valores": el catalogo compartido no se puede envenenar.
- **Importado != verificado.** Nada externo se marca `verified`; la UI
  lo muestra como fuente externa sin revisar.
- **Clasificacion por palabras completas.** El grupo alimentario se
  infiere de categoria y nombre y, si no alcanza, del macro dominante.
  La comparacion es por token y no por subcadena: con subcadenas, "res"
  coincidia dentro de "preserves" y clasificaba Nutella como proteina.
- **Deduplicacion en dos pasadas.** Primero por codigo de barras o
  nombre+marca; despues se colapsan las presentaciones distintas del
  mismo producto (mismo nombre, marca y macros), porque cada envase
  tiene su propio codigo y el catalogo solo guarda valores por 100 g.
- **Degradacion silenciosa.** Timeout de 8 s, 429 y respuestas no JSON
  devuelven vacio y quedan registradas: la busqueda local nunca se cae
  por un proveedor externo.

## 2026-07-21 - Compatibilidad 0-10, reajuste del dia y comidas modificadas

**Puntuacion de compatibilidad.** Cada sustitucion muestra una nota 0-10
global y por macro. Por macro se mide el error relativo contra el aporte
original, con un piso por macro (40 kcal, 5 g de proteina, 5 g de
carbohidratos, 3 g de grasa, 2 g de fibra) para no castigar diferencias
irrelevantes: sin ese piso, pasar de 1 g a 2 g de fibra contaria como un
100 % de error. La nota global es el promedio ponderado (proteina 0.35,
calorias 0.25, carbohidratos 0.15, grasas 0.15, fibra 0.10) menos
penalizaciones por cambiar de grupo (1.5) o mezclar crudo con cocido
(0.5), acotada a 0-10.

La nota es independiente del `score` de ordenamiento (distancia
ponderada): ese sigue decidiendo el orden y esta es solo para leerse. La
UI siempre la acompana de la advertencia de que es una aproximacion
orientativa y no una equivalencia exacta.

**Reajuste del dia.** Tras aceptar una sustitucion se calcula lo que
resta del objetivo y se redactan sugerencias priorizadas sobre las
comidas AUN pendientes. Umbrales para no generar ruido: media a partir
de 100 kcal / 10 g de proteina / 15 g de carbohidratos / 8 g de grasa /
6 g de fibra, y alta al 2.5x de eso. A igual severidad manda la
proteina. Si no hay desviaciones se dice explicitamente que el dia
cuadra, porque el silencio no comunica lo mismo. El motor NUNCA modifica
otra comida: solo describe. La hoja de intercambio deja de cerrarse al
confirmar para que el usuario vea como quedo el dia.

**Comidas completadas con cambios.** Nuevo estado
`completada_con_cambios` con su `modified_reason`. Suma al consumo igual
que `completada` (la agregacion solo excluye `omitida`), pero deja
registro de que el dia se desvio del plan. Solo se aplica a comidas ya
completadas: sustituir algo en una comida planificada no la completa
sola. El plan original nunca se sobrescribe.

## 2026-07-21 - Composicion corporal longitudinal (InBody)

Cada medicion se compara contra la anterior y contra la linea base, con
deltas y porcentaje de cambio acumulado.

- **Masa grasa y masa magra derivadas.** Se calculan desde el peso y el
  porcentaje de grasa (grasa_kg = peso x %grasa / 100). Es la lectura que
  hace util un InBody: el peso solo no distingue perder grasa de perder
  musculo.
- **Umbral de ruido por metrica** (0.3 kg de peso, 0.4 % de grasa, 0.5 de
  grasa visceral, 0.5 cm de cintura...). Por debajo de eso el cambio se
  declara estable: la bioimpedancia y la cinta metrica tienen error, y
  presentarlo como progreso seria falsa precision.
- **Solo se califica lo inequivoco.** Bajar grasa, grasa visceral o
  cintura es favorable; subir musculo o masa magra es favorable. El PESO
  depende del objetivo del usuario (perdida_grasa vs ganancia_muscular) y
  en recomposicion o mantenimiento queda neutro, porque por si solo no
  dice nada. El agua corporal siempre es neutra: depende de hidratacion,
  sodio y hora del dia.
- **Una medicion no es una tendencia.** Con un solo registro no se emite
  ninguna comparacion ni conclusion; se dice explicitamente que hace
  falta la siguiente.
- **Recomposicion.** Bajar masa grasa y subir musculo a la vez se
  destaca, exigiendo que AMBOS cambios superen su umbral de ruido para no
  anunciarla por decimas.

## 2026-07-21 - Biomecanica: atributos guardados, valoraciones calculadas

El catalogo guarda los atributos INTRINSECOS del ejercicio (articulaciones,
perfil de resistencia, punto mas dificil, estabilidad, rango, demanda
tecnica, fatiga sistemica, facilidad de progresion, errores comunes y
recomendaciones tecnicas, todo en escalas 1-10 donde aplica).

Las valoraciones que ve el usuario NO se guardan: se calculan segun su
objetivo, experiencia y la posicion del ejercicio en la sesion. La misma
caracteristica cambia de signo segun el contexto:

- Un ejercicio inestable penaliza a un principiante (el esfuerzo se va en
  estabilizar) y apenas afecta a un avanzado.
- Una maquina muy estable pero dificil de progresar rinde mas para
  resistencia que para fuerza.
- Un ejercicio muy fatigante colocado en la posicion 4 o posterior se
  penaliza: se llega cansado y la calidad de las series baja.

**Ninguna puntuacion se muestra sin motivo.** Cada valoracion incluye la
razon por la que salio ese numero, y la UI aclara que son orientativas y
que la anatomia y la movilidad individuales pueden cambiar la respuesta.

**Las sustituciones se explican, no se listan.** compareExercises()
redacta en que se parecen dos ejercicios, que se gana, que cambia y que
se pierde, con una compatibilidad 0-10 donde lo que mas pesa es compartir
musculo principal y patron. Si el musculo principal cambia, se dice
explicitamente que no es un sustituto.

Se elimino rankExerciseAlternatives (lib/alternatives.ts), que ordenaba
sin explicar: mantener dos motores de sustitucion competiendo habria sido
deuda tecnica inmediata.

## 2026-07-21 - Prescripcion y analisis de rutina

**Prescripcion (requisito 13).** El requisito prohibe explicitamente
repetir un esquema fijo tipo "4x12 para todo", asi que el esquema se
deriva de: si el ejercicio es compuesto o de aislamiento (deducido de
articulaciones y fatiga, no de una lista de nombres), el objetivo, la
experiencia, la demanda tecnica, la posicion en la sesion, la fatiga
sistemica y el volumen semanal que ya acumula ese musculo.

Efectos concretos: un principiante recibe mas RIR y menos series (la
tecnica se degrada antes que el musculo); un ejercicio tecnico exige mas
descanso y no llegar al fallo; a partir de la posicion 4 se recorta una
serie; un musculo con ~20 series semanales deja de sumar. Los unilaterales
avisan de que las series son POR LADO.

La prescripcion se muestra APARTE con sus motivos y no modifica la rutina:
aplicarla es siempre decision del usuario.

**Analisis de rutina (requisito 14).** Volumen semanal por musculo
(contando secundarios a la mitad, porque el estimulo es parcial),
frecuencia, patrones cubiertos y ausentes, redundancia por dia, orden
(ejercicios muy fatigantes al final) y ejercicios sin prescripcion.

Los hallazgos se clasifican en alta / mejora / opcional / observacion /
sin cambios, y siempre explican por que se emiten. Las referencias de
volumen (~6 series semanales como piso, ~22 como techo) son orientaciones
generales, no limites exactos, y el texto lo dice. Si no hay nada que
corregir se afirma explicitamente: el silencio no comunica lo mismo.

## 2026-07-21 - Historial de cambios y bienestar diario

**Historial (requisito 22).** Se completa audit_logs con
previous_values, new_values, reason y origin (usuario / ia / sistema /
importacion) en vez de crear una tabla paralela.

La asimetria de permisos es deliberada: el usuario puede LEER su propio
historial (policy por actor_user_id), pero la escritura no tiene policy y
solo ocurre con el cliente service role desde Server Actions. Si el
navegador pudiera insertar, el historial dejaria de ser un registro
confiable de lo que realmente paso.

recordChange() nunca lanza: un fallo registrando el historial no puede
tumbar la accion que lo origino. Se registra en consola y se sigue. Los
valores previos se leen ANTES de actualizar, porque despues del update ya
no existen. Nada se borra automaticamente.

Registrado hoy: sustitucion de alimento, cambio de estado de comida y
sustitucion de ejercicio.

**Bienestar diario (requisito 19).** El sueno, el estres, la energia, el
dolor muscular y el animo vuelven tras retirarse el modulo "diario", pero
ahora viven DENTRO de /progreso en vez de en una seccion propia: son parte
de como se lee el progreso junto a las mediciones, no un diario aparte.
Un registro por dia (indice unico user_id+date, upsert), con la fecha
local del usuario y no UTC.

## 2026-07-21 - El asistente usa los motores, no los reemplaza

El asistente conocia la dieta y los alimentos, pero no el entrenamiento
ni como quedaba el dia. Ahora recibe el resultado de los motores
deterministas ya calculados: alternativas de alimentos, alternativas de
ejercicio (`rankComparisons`), esquema sugerido (`recommendPrescription`)
y el analisis de la rutina activa (`analyzeRoutine`).

**Los motores mandan sobre el modelo.** Los numeros se calculan siempre
en codigo y se le pasan a Gemini ya resueltos, con instruccion explicita
de citarlos tal cual y no recalcular. Asi el asistente y las pantallas
nunca se contradicen: el 8.2/10 que dice el chat es el mismo que muestra
la hoja de sustitucion.

Al verificar en navegador aparecio que la ruta de Gemini (la que se usa
cuando hay clave) recibia solo `foodAlternatives`: los motores nuevos
alimentaban unicamente al proveedor deterministico de respaldo, que en
produccion casi nunca corre. Corregido pasando todo por ambas rutas.

**Busqueda tolerante de ejercicios.** Lo que el usuario escribe no coincide
literal con el catalogo ("cuantas series de sentadilla hago" deja
"sentadilla hago"). `findCatalogExercise` prueba la frase completa y va
soltando palabras del final hasta encontrar coincidencia.

**Acceso desde cualquier pantalla** (requisito 15) mediante boton
flotante, oculto en la propia pagina del asistente y por encima de la
barra inferior en movil.

## 2026-07-21 - Imagenes de ejercicios: free-exercise-db, no fotos de stock

Se descarto el banco de fotos generico que ya se usa para alimentos. Las
pruebas contra la API real fueron concluyentes: buscar "Plancha" devuelve
ensalada de papa y "Prensa de pierna" devuelve aceite de CBD, porque el
indice esta en ingles y varios nombres en espanol son ambiguos. Traducir
las consultas mejora poco: devuelve gimnasios genericos que no muestran
el movimiento.

Para un modulo de biomecanica una imagen que no corresponde al ejercicio
DESINFORMA sobre la tecnica, que es lo contrario de lo que se busca. Una
foto bonita pero equivocada es peor que ninguna foto.

Fuente elegida: free-exercise-db (github.com/yuhonas/free-exercise-db),
dominio publico (Unlicense), sin clave ni cuota, con 873 ejercicios y dos
imagenes por ejercicio. Se guardan AMBAS (posicion inicial y final):
juntas comunican el movimiento, que una sola foto no logra.

El mapeo nombre-en-espanol -> ejercicio-de-la-fuente es explicito en
scripts/import-exercise-images.mjs. Una coincidencia difusa acabaria
asignando la imagen equivocada; si un ejercicio nuevo no esta en el mapa
se reporta y se omite, nunca se adivina. Las imagenes se copian al bucket
propio exercise-images para no depender de que GitHub siga sirviendolas.

## 2026-07-21 - Emparejamiento de alimentos al importar dietas

El importador de dietas con IA tomaba la primera palabra del alimento y
hacia `ilike`, quedandose con el primer resultado. Fallaba con plurales
("Claras" no encontraba "Clara de huevo") y con acentos ("atún" no
encontraba "Atun en agua"), y cada fallo creaba un alimento personalizado
duplicado. En produccion habia 3 duplicados asi, uno de ellos con macros
identicos al del catalogo.

Ahora se traen los candidatos una vez y se puntuan en memoria
(`pickBestMatch`): nombres normalizados sin acentos, singularizados y
comparados por PALABRAS compartidas (Jaccard), no por prefijo. Comparar
por palabras evita que "Huevo" empareje con "Huevos revueltos con jamon".

El umbral (0.5) es deliberadamente alto y ante la duda no se sugiere
nada: una sugerencia equivocada se registra sin que el usuario lo note,
que es peor que pedirle que elija.

**Fusion de duplicados existentes** con scripts/merge-duplicate-foods.mjs:
repunta comidas, plantillas y recetas al alimento del catalogo, marca el
duplicado con soft delete y lo registra en audit_logs con origen
"sistema". No toca los snapshots ya registrados (requisito 22) ni fusiona
entradas del catalogo entre si: "Arroz blanco" crudo y cocido son
distintas a proposito, y ante esa ambiguedad no fusiona nada. Simula por
defecto; solo escribe con --apply.

**Nota sobre archivos .env:** las credenciales de produccion para scripts
viven en `.env.scripts`, NO en `.env.production.local`. Ese nombre lo
carga Next.js automaticamente al construir en modo produccion, y hacia
que la app local apuntara a la base de la nube con la clave anon local
("Invalid API key"), rompiendo la suite e2e.

## 2026-07-22 - Horarios de comida

`meals` y `diet_template_meals` guardan `scheduled_time`. Se usa `time` y
no `timestamptz` porque es una hora del dia recurrente ("07:30 cada dia"),
no un instante: con zona horaria se desplazaria al viajar o con el horario
de verano.

**El horario manda sobre el tipo de comida** al ordenar el dia. La
etiqueta no alcanza: con dos o tres snacks, "snack" no dice cual va antes.
Las comidas sin hora conservan el orden por tipo.

**Sin hora se ordena al FINAL, no al principio.** Sin horario no se puede
afirmar que una comida ocurra primero, y colocarla arriba desordenaria un
dia bien planificado. El campo es opcional a proposito: registrar una
comida rapida sin pensar en la hora sigue siendo valido.

## 2026-07-22 - Correcciones de alimentos por usuario

Los alimentos importados entran al catalogo COMPARTIDO, asi que un
usuario no puede editarlos: cambiarlos afectaria a todos. Pero los datos
comunitarios de Open Food Facts a veces vienen mal, y quedarse con un dato
equivocado sin poder tocarlo se siente como un defecto de la aplicacion.

`food_user_corrections` es una capa POR USUARIO que se superpone al leer,
sin alterar el dato original (el requisito 7.5 lo pide explicitamente).

- **Solo se guardan los campos corregidos.** Los que quedan en null
  heredan el catalogo, asi que si la fuente arregla su dato mas adelante
  el usuario se beneficia en todo lo que no haya tocado. Por eso los
  campos del formulario arrancan vacios, mostrando debajo el valor del
  catalogo como referencia.
- **null significa "no lo toque", no "borralo".** Distinguirlo importa
  para el estado crudo/cocido y para poder corregir un macro a 0, que es
  un valor legitimo.
- **Se registra el valor corregido, no el del catalogo.** Al agregar un
  alimento a una comida o al aceptar una sustitucion, el snapshot toma la
  correccion: registrar algo distinto de lo que el usuario ve seria
  incoherente. Los snapshots ya guardados no cambian nunca.
- Una sola correccion por alimento y usuario: se edita, no se acumula. Se
  puede quitar para volver al dato del catalogo.

## 2026-07-22 - Escaneo de codigo de barras sin dependencias

Se usa `BarcodeDetector`, la API nativa del navegador, en vez de una
libreria de terceros: no agrega peso al bundle y no hay que mantenerla.

**La entrada manual del codigo esta SIEMPRE disponible**, no como plan B
escondido. BarcodeDetector no existe en todos los navegadores (Safari es
el caso notable), y sin la alternativa manual la funcion seria inutil
justo en iPhone. Se detecta el soporte y se explica en pantalla en vez de
mostrar una camara que nunca va a funcionar.

**El digito verificador se valida antes de consultar.** EAN-13, EAN-8 y
UPC-A lo llevan calculado desde los demas digitos. Comprobarlo evita
gastar peticiones de Open Food Facts en lecturas erroneas y, sobre todo,
distingue "el escaner leyo mal" de "el producto no esta en la base", que
para el usuario son problemas muy distintos. Los formatos sin verificador
estandar se aceptan por longitud: rechazar lo que no sabemos validar
seria peor que consultarlo.

Un UPC-A de 12 digitos se normaliza a EAN-13 con un cero delante, que es
la forma que indexa Open Food Facts.

La camara se apaga al cerrar el dialogo y tambien si el componente
desaparece sin cerrarse: dejarla encendida seria un fallo grave.

## 2026-07-22 - Sustituir una comida completa por una receta

Cambiar toda la comida no es lo mismo que cambiar un alimento: hay que
decidir CUANTAS porciones de la receta se acercan a lo planificado.

`suggestServings` ancla en CALORIAS, no en un macro concreto. Una comida
completa mezcla fuentes, asi que ningun macro representa su papel del
modo en que la proteina representa a un filete. Se redondea a medias
porciones (un cuarto de receta rara vez es practico) dentro de un rango
de 0.5 a 4.

La compatibilidad usa el MISMO motor que los intercambios de alimento,
para que un 8/10 signifique lo mismo en las dos pantallas. No se aplican
las penalizaciones por grupo alimentario ni por crudo/cocido: una receta
no pertenece a un grupo ni tiene un estado unico.

Las correcciones del usuario tambien valen dentro de una receta: los
macros por porcion se calculan con los valores corregidos, no con los del
catalogo.

Solo se toca la comida registrada del dia; el plan original no cambia. Si
la comida ya estaba completada pasa a "completada con cambios", igual que
al sustituir un alimento suelto.

**Gotcha de UI:** el disparador debe ir dentro de `SheetTrigger`. Abrir la
hoja con `setOpen(true)` desde un boton externo NO pasa por
`onOpenChange`, asi que la carga de datos nunca se dispara y la hoja sale
vacia. Lo encontro la prueba e2e.

## 2026-07-22 - Versionado de dietas: snapshot inmutable

El historial ya registraba QUE cambio, pero no permitia volver atras.

**Modelo: foto completa en jsonb, no filas versionadas.** La plantilla
viva sigue siendo la que se edita a diario, sin columnas de version que
compliquen cada consulta del modulo. Versionar fila por fila con validez
temporal obligaria a filtrar por version en todas partes, a cambio de una
flexibilidad que aqui no se necesita.

**La foto guarda nombres y macros del momento**, no solo identificadores.
Si un alimento se elimina del catalogo o cambia sus valores, la version
sigue describiendo fielmente lo que el plan decia entonces.

**Sin UPDATE ni DELETE en la tabla de versiones.** Una version editable o
borrable deja de servir como respaldo de lo que hubo.

**Restaurar nunca destruye.** Antes de sobrescribir se guarda una version
del estado actual, y el estado restaurado tambien se versiona. Sin esta
segunda parte, la version mas reciente seria el respaldo previo y la
pagina reportaria "cambios sin guardar" justo despues de restaurar: lo
encontro la prueba e2e.

Las versiones identicas a la anterior se rechazan: solo ensuciarian el
historial.

Nota de pruebas: crear una dieta pasa por el flujo de IA (subir un PDF),
inviable en e2e, asi que la prueba la siembra con el rol de servicio
contra la base local (e2e/helpers/seed.ts). Nunca se usa con produccion.

## 2026-07-22 - Versionado de rutinas y componente comun

Las rutinas usan el mismo modelo que las dietas: foto inmutable en jsonb,
restaurar guarda el estado previo Y versiona el resultado, y no se
aceptan versiones identicas a la anterior.

Lo que cambia es el diff: en una rutina no interesa tanto la cantidad en
gramos como la PRESCRIPCION. Se comparan series, rango de repeticiones,
RIR y descanso campo por campo, y el texto dice "Sentadilla en Pierna:
series 3 -> 5". Un valor que pasa a estar vacio se muestra como guion, no
como cero: no son lo mismo.

La lista de versiones se extrajo a `components/shared/versions-card.tsx`
porque el comportamiento es identico en los dos modulos; solo cambian los
textos y de donde salen los datos. Cada dominio resume sus versiones y
redacta sus cambios pendientes, y el componente comun se encarga del
guardado, la confirmacion y la restauracion.

## 2026-07-22 - Asistente contextual desde cada elemento

El asistente ya era accesible desde cualquier pantalla (boton flotante),
pero al abrirlo habia que explicarle de que se estaba hablando. Ahora hay
un acceso directo en cada comida, cada alimento y cada ejercicio.

**Las preguntas se redactan para activar los motores que ya existen:**
"No tengo X" dispara las equivalencias de alimentos y "No puedo hacer X"
dispara la comparacion biomecanica. El acceso contextual no es solo un
atajo de navegacion: llega con la respuesta util ya calculada.

**La pregunta se precarga pero NO se envia sola.** Mandarla al abrir
gastaria una llamada al modelo por el simple hecho de tocar un boton, y
quitaria al usuario la posibilidad de ajustarla antes. La prueba e2e
verifica justamente que no haya respuesta hasta pulsar Enviar.

## 2026-07-22 - Filtros de sustitucion, y el que no se hizo

Al buscar una alternativa se puede elegir criterio: lo mas parecido (por
defecto), mas proteina, menos calorias, mas saciedad, o solo favoritos y
recientes.

**Se comparan DENSIDADES, no totales.** La cantidad sugerida ya iguala el
macro ancla del alimento original, asi que comparar totales daria "mas
proteina" como cierto por puro redondeo. Lo que el usuario busca es mas
proteina POR EL MISMO COSTO CALORICO, asi que el criterio usa proteina
por 100 kcal, y lo mismo para saciedad. Lo encontro un test: con totales,
las tres candidatas "mejoraban".

El indice de saciedad (proteina x1.5 + fibra x2) es una APROXIMACION para
ordenar, no una medida validada, y la UI dice que se compara por caloria.

Una alternativa que no mejora en el criterio elegido se excluye: ofrecer
como "mas proteina" algo que aporta menos seria mentir. Si nada mejora se
dice explicitamente en vez de mostrar la lista normal.

**No hay criterio economico.** El prompt lo pedia, pero la aplicacion no
tiene datos de precio y ninguna fuente gratuita los publica de forma
fiable para Costa Rica. Un orden "mas barato" inventado seria peor que no
ofrecerlo: el usuario confiaria en un dato que no existe.

## 2026-07-22 - Pasos de receta, conservacion y variantes

`instructions` era un unico bloque de texto. Cocinando con el telefono en
la mano eso obliga a releerlo entero para saber por donde se iba, asi que
los pasos pasan a `recipe_steps`, numerados y reordenables.

**El texto original NO se borra.** La migracion divide `instructions` por
lineas no vacias y crea un paso por cada una, pero conserva el campo: si
la division automatica quedo mal, el contenido sigue accesible desde la
propia receta. La conversion se probo con datos reales en una transaccion
con rollback antes de aplicarla, porque en local no habia recetas con
instrucciones y la logica habria llegado a produccion sin ejercitarse.

**El marcado de "hecho" no se guarda.** Es un apoyo mientras cocinas, no
un dato del historial: persistirlo obligaria a limpiarlo antes de volver
a cocinar la misma receta.

**Conservacion y meal prep son texto libre.** "3 dias en refrigeracion" y
"congelar en porciones individuales" no encajan en campos estructurados
sin inventar una taxonomia que el usuario tendria que aprender.

**Las variantes son recetas completas** con `parent_recipe_id` apuntando
al original, no diffs: una variante se edita y evoluciona por su cuenta.

## 2026-07-22 - Importar rutinas: analisis local, no IA

Las rutinas llegan como texto (mensaje del entrenador, nota del
telefono). Se analizan con un parser determinista en vez de mandarlas a
un modelo: es gratis, funciona sin conexion, no envia la rutina a ningun
servicio externo, y sobre todo es COMPROBABLE con tests. La importacion
de dietas usa IA porque parte de una foto o un PDF; aqui el texto ya
viene estructurado y no hace falta.

El parser es deliberadamente tolerante: reconoce "4x8-10", "RIR 2",
"@RPE 8", "desc 120" y "rest 3min", limpia vinetas y numeracion, y las
lineas que no entiende NO se descartan en silencio, se muestran al
usuario.

**Nada se guarda sin revisar.** Primero se muestra que se entendio, con
cuantos dias y ejercicios, y cuales quedaron sin equivalente en el
catalogo. Importar a ciegas una rutina mal interpretada seria peor que no
importarla.

**Los ejercicios sin equivalente se omiten, no se inventan.** Crear
entradas nuevas en el catalogo compartido a partir de un texto libre lo
llenaria de duplicados y de nombres mal escritos.

El emparejador de nombres se extrajo a `src/lib/name-matching.ts`: nacio
para los alimentos y ahora lo usan tambien los ejercicios.

## 2026-08-05 - El copiloto llama herramientas, y la respuesta es una de ellas

La fase 4 se habia dado por cerrada con el nombre "copiloto con
herramientas", pero el modelo no llamaba a ninguna: el servidor adivinaba
el tema por palabras clave y le servia todo precalculado. Funcionaba para
las preguntas que el detector reconoce, y dejaba sin un solo dato del
catalogo a todas las demas. Se conecta el bucle en vez de renombrar la
fase, porque el doc 08 lo pide explicitamente y porque la alternativa era
mantener el desajuste entre documento y codigo que ya nos costo una
sesion de despiste.

**La respuesta final viaja como herramienta (`responder`), no como salida
estructurada.** No es una preferencia: Gemini rechaza la combinacion con
`Function calling with a response mime type: 'application/json' is
unsupported`. O herramientas, o JSON forzado. Pasar la respuesta por una
herramienta sin `execute` da las dos cosas y no cuesta una llamada extra,
porque el ultimo paso del bucle ya es la respuesta.

Cuando aun asi contesta en texto plano, se reformatea en una segunda
llamada SIN herramientas. Es el unico momento en que se puede usar salida
estructurada, y evita tirar una respuesta buena que ya se pago.

**Coste.** El plan gratuito de Gemini permite 20 peticiones por minuto y
el bucle gasta de 2 a 4 por pregunta. El tope es `MAX_TOOL_STEPS = 4`, y
el prompt le pide no llamar a nada si ya puede responder. Cuando se agota
la cuota responde el motor deterministico, que es RF-015 funcionando.

**El modelo nunca dicta macros.** Las herramientas reciben y devuelven
identificadores; los numeros los pone el catalogo. Es la misma regla que
`importExternalFood` en la fase 1.

**Las `apply_*` del doc 08 no existen a proposito.** Las de escritura
devuelven una propuesta y no reciben cliente de base de datos, asi que la
confirmacion del usuario no es una convencion que el modelo pueda
saltarse.

## 2026-08-05 - La ambiguedad comida/ejercicio se resuelve contra el catalogo

"Cambiar el arroz de mi almuerzo por papa" caia en `exerciseSubstitute`,
porque la regla se dispara con el verbo "cambiar". El asistente contestaba
"no encontre ese EJERCICIO" a una pregunta sobre comida.

No se arregla con mas expresiones regulares, y anadirlas solo mueve el
problema. Se pregunta al catalogo: si el nombre no es un ejercicio y si es
un alimento, era una pregunta de comida. El catalogo es la unica fuente
que sabe la diferencia.

La busqueda de alimentos suelta palabras del final igual que la de
ejercicios, porque lo que el usuario escribe casi nunca coincide literal.

## 2026-08-10 - Los objetivos se recalculan, pero no solos

`calculateInitialTargets` corria unicamente en el onboarding. Quien bajaba
seis kilos o cambiaba de objetivo seguia comiendo contra las cifras de su
peso de partida, y la app no se lo decia: era la mitad viva del defecto
D-002, que la fase 3 dejo abierta al cerrar solo la parte de las constantes
sin fuente.

**No se aplica automaticamente.** Un objetivo nutricional reescrito sin
avisar es la clase de cambio silencioso que este producto no hace: la app
calcula, ensena las dos columnas de cifras y espera un clic. Guardar un
objetivo nuevo en Configuracion tampoco toca `nutrition_targets`; solo hace
aparecer el aviso.

**Un umbral, y con razon.** Se avisa cuando la diferencia supera el 3 % de
las calorias (con un piso de 60 kcal) o 5 g de proteina. Mifflin-St Jeor
tiene un error estandar cercano al 10 % sobre el gasto real: pedir que
alguien confirme un ajuste menor que el error del propio metodo es vender
una precision que no existe. La proteina entra por su cuenta porque cambiar
de objetivo mueve su rango g/kg sin mover apenas el total.

**Los objetivos definidos a mano no se tocan.** Si la fuente es `manual`, la
estimacion de la app no tiene autoridad para proponer nada.

**Se guarda con que datos se calculo** (`nutrition_targets.calculation_inputs`).
Sin eso el aviso solo puede decir "tu objetivo cambio"; con eso dice "se
calculo con 74 kg y hoy pesas 69.1". Las filas anteriores se quedan sin
entradas y para esas el aviso se limita a las cifras, que es lo honesto.

**Bug encontrado probandolo, no en los tipos.** `effective_from` usaba
`toISOString().slice(0, 10)`: a las 23:00 en Costa Rica el objetivo quedaba
fechado el dia siguiente. `todayInTimezone` sube a `src/lib/dates.ts` — ya
estaba duplicada en el dashboard y en el asistente — y el mismo arreglo va
al insert del onboarding, que arrastraba la misma linea.

## 2026-08-10 - Inicio se convierte en Hoy, y las tolerancias por fin se usan

La auditoria de julio dejo abierta una pregunta: el doc 13 pide una pantalla
"Hoy" y la app tenia "Inicio". Se convierte la que ya existe en vez de
anadir una quinta: dos pantallas diciendo casi lo mismo obligan a explicar
cual abre la app, y la respuesta honesta era que ninguna de las dos.

**La columna que faltaba es "faltan".** Habia objetivo y consumido; el
restante lo calculaba el usuario de cabeza. Ahora la tabla trae objetivo,
plan, llevas y faltan, que son las cuatro preguntas del doc 13.

**Las tolerancias existian desde la fase 3 y no las usaba ninguna
pantalla.** Estaban en `profiles`, con su `formula_versions` detras, y nadie
podia ni verlas ni cambiarlas: todo el mundo vivia con los valores por
defecto sin saberlo. Entran en dos sitios y con dos preguntas distintas que
conviene no mezclar:

- ¿El PLAN del dia cumple el objetivo? Se responde por la manana, antes de
  comer nada, y es lo que justifica cambiar el plan.
- ¿Lo CONSUMIDO se paso? Solo cuenta el exceso. Quedarse corto a las diez de
  la manana no es una desviacion, es que el dia acaba de empezar.

La fibra sigue sin tolerancia, como en el motor: es un objetivo de salud a
largo plazo, no una cuenta que cuadrar cada dia.

**Los anillos pierden su leyenda dentro de la tarjeta Hoy.** Traia
consumido/objetivo de cada macro, que es exactamente lo que dicen dos
columnas de la tabla. En telefono, ademas, la columna del plan se esconde:
"faltan" es la razon de ser de la vista y no puede quedar tras el scroll,
y lo que el plan aporta sigue dicho en el aviso de texto.

## 2026-08-18 - Registrar una comida del plan copia exactamente el dia visible

La pantalla de Nutricion permitia marcar una comida, pero la accion no recibia
la fecha seleccionada y copiaba siempre los alimentos base de la plantilla.
Una sustitucion valida para ese dia podia verse en pantalla y desaparecer al
registrarla. Ademas, un reintento creaba otra comida y un fallo entre inserts
podia dejar una fila parcial.

**La base de datos hace la operacion completa.**
`log_diet_template_meal(template_meal_id, date)` comprueba por RLS que la
comida pertenece al plan activo, aplica la sustitucion vigente para esa fecha
y crea comida e items en una sola transaccion. Una restriccion unica parcial
por usuario, comida de plantilla y fecha hace que los reintentos devuelvan la
fila existente en vez de duplicarla.

**La identidad no se deduce del nombre.** `meals.source_template_meal_id`
vincula el registro con su comida de origen. Dos comidas llamadas igual ya no
se marcan juntas por accidente.

**Una estimacion externa tambien se puede reproducir.** `meal_items.food_id`
puede ser nulo solo cuando existe `external_name`; al registrar se guardan ese
nombre y los macros que la persona vio. El historial conserva asi el estado
real del plan aunque el alimento no exista en la biblioteca.

**El plan no depende de tener un objetivo activo.** Si hay dieta pero faltan
objetivos nutricionales, la pantalla muestra el plan y avisa que no puede
calcular el restante. Ocultar la dieta confundia dos estados independientes.

## 2026-08-19 - La interfaz adopta la direccion nocturna aprobada en Figma

La informacion de las pantallas era correcta, pero la capa visual se sentia
como una suma de decisiones aisladas: fondo gris, tarjetas blancas muy
redondeadas, campos en capsula, degradados de marca y el mismo naranja para
demasiadas acciones. En escritorio, ademas, muchas vistas seguian siendo una
columna movil estirada.

**No se cambia el producto para arreglar su apariencia.** La jerarquia de
contenido y los flujos se conservan. El rediseño empieza en los tokens, la
tipografia y el shell para que cada pantalla mejore desde una base compartida;
despues se ajusta la composicion solo cuando existe una relacion real entre
bloques.

**La nueva direccion es performance nocturno y se clona, no se interpreta.**
El Figma premium pasa a ser la autoridad visual. Sus colores se midieron de las
exportaciones: lienzo `#082032`, tarjeta `#2c394b`, rail `#061826` y acento
`#f05a27`. Hoy y Nutricion se comparan a 390×844 y 1440×900 hasta reproducir
sus posiciones, alturas, radios y columnas.

**El tema oscuro abre el producto.** El claro sigue disponible, pero ya no
define la primera impresion. Hoy integra restante y macros en un solo panel en
escritorio; Nutricion agrupa las comidas y lleva sus totales a una columna
lateral, tal como pide la relacion entre ambos datos.

**El build no depende de Google Fonts.** La pila sans nativa conserva el tono
compacto de la referencia y permite compilar y probar sin red.

**La marca se simplifica a escalas pequeñas.** El PNG completo contiene un
subtitulo que se vuelve ruido en la barra movil. El shell usa el isotipo y
reconstruye “Pancis Hub” con texto vivo; el wordmark completo queda reservado
para tamaños donde todos sus elementos se leen.

**La navegacion se convierte en el ancla visual.** En escritorio el riel es
oscuro en ambos temas. En movil, los cinco destinos viven en una barra oscura
anclada. El asistente pasa a la barra superior en movil porque su FAB tapaba
campos y controles; en escritorio conserva el acceso flotante donde hay espacio.

El archivo `M6WQr6jEpGSv6BpKUAsuom` y `DESIGN.md` documentan la direccion
vigente; el primero es referencia visual y el segundo su contrato implementable.

## 2026-08-19 - La interfaz deja la copia literal y adopta una direccion propia

La reconstruccion del Figma consiguio cercania geometrica, pero no produjo el
caracter profesional que se buscaba. La causa no era el contenido ni la logica:
era un lenguaje visual basado en tarjetas grandes, azul pizarra y demasiado
radio que seguia sintiendose generico.

**El Figma deja de ser la autoridad final.** Se conserva como antecedente de
estructura, pero la interfaz se dirige como un instrumento editorial de salud:
carbon calido, marfil, terracota, filetes de medicion y fotografia gastronomica
propia. Las referencias visuales se generan primero y el codigo se compara en
los mismos cuatro breakpoints antes de cerrar la etapa.

**Geist Sans se empaqueta localmente.** La dependencia `geist` aporta una sans
suiza consistente sin solicitar archivos remotos durante el build.

**Hoy responde con un medidor; Nutricion, con una cronologia.** La portada usa
un anillo de energia y macros abiertos sobre el lienzo. Nutricion organiza el
plan por hora, estado y alimento, con un resumen lateral. No se replica la misma
composicion en ambas pantallas.

**La fotografia tiene una funcion.** El recurso generado
`public/images/nutrition-editorial.png` da contexto a la comida y se recorta de
forma distinta según la vista; no reemplaza datos ni crea una hero de marketing.

## 2026-12-07 - Paso 2: decisiones del método y datos base

Decisiones del dueño del producto tras la auditoría del paso 1
(`docs/auditoria-paso-1.md`). Los valores viven en
`docs/contexto/01-metodo-y-ia/reglas.json` (versión 2026.12.07.2), copiado a
`src/features/method/reglas.json`, y en el registro de reglas (`formula_versions`,
claves `ams.*`).

1. **`cientifica.md`.** Se corrige la fuente en `docs/contexto` tomando la
   copia de la app como base (encabezados `###` que necesita el parser de
   referencias) y se agrega el bloque de créditos.
2. **`personalizacion.md` sale de la app y de Evidencia.** No se reemplaza por
   la especificación: es un documento técnico, no contenido para el usuario.
3. **Grasa: techo 35 %, defecto 20 %** (NUT-005, DIET-GRASA-01).
4. **Factor de actividad 1,4 «ligero»**, nunca «sedentario» en la interfaz, con
   recalibración a las 2–3 semanas (NUT-002, CALC-FACTOR-01, CALC-RECAL-01).
5. **Masa libre de grasa para la disponibilidad energética** desde cualquier
   % de grasa registrado (InBody, usuario o estimado), marcada como aproximada.
   Si el % es estimado, se usa el extremo prudente: se restan 4 puntos de
   grasa (`masa_magra_estimada_resta_puntos_grasa`), lo que da más masa magra
   y hace saltar antes la alerta. Sin % de grasa no se calcula y la app lo
   dice; nunca se infiere solo del peso (SEG-DE-01, NUT-008).
6. **Gasto del ejercicio con MET del Compendio 2024** (Herrmann y cols.,
   J Sport Health Sci 2024;13(1):6–12), con su código en `met_codigos`;
   kcal = MET × kg × horas, ajustable por el usuario. De relojes o apps cuenta
   el 50–75 % (`reloj_cuenta_pct`). El pádel no está en el Compendio: usa el
   MET del tenis (6,8, código 15675) marcado como aproximación y editable
   por el usuario (`met_aproximados`).
   Proteína: confirmado 2,0 g/kg en todo déficit moderado; la excepción de
   mucha grasa (§4.3) queda para el paso 4 (D-006). La etiqueta «Sedentaria»
   y el 1,2 del registro antiguo, también en el paso 4 (D-005).
7. **Se mantiene el bloqueo de menores en el registro** (`edad_minima` 18).
8. **El RAG empieza con búsqueda de texto completo de PostgreSQL**; los
   embeddings, después.
9. **Se quita `proteina_delgado_grasa_pct`** y se agregan los números que
   faltaban (sección 1.1 de la auditoría) con la especificación como fuente.
   Consecuencia: en déficit moderado la proteína es 2,0 g/kg para todos
   (NUT-PROT-01), no solo con ≤12 % de grasa.
10. **Se mantiene el requisito de 7 h de sueño** para el déficit agresivo.
11. **Usuarios existentes:** solo se les ofrece recalcular dentro de la app,
    con antes y después; sin push por ahora.

**Registro de reglas.** Cada valor de `reglas.json` lleva en `registro` su
unidad, nivel (A–D), tipo (método, evidencia, producto o adaptación), fuente y
claim. `scripts/sembrar-reglas.mts` genera una migración que lo siembra en
`formula_versions` con `kb_version`; una prueba exige que la migración coincida
con `reglas.json`. Las 16 filas de julio que el registro cubre se desactivan
(no se borran) y sus fuentes pasan a la fila nueva; siguen activas
`bmr_equation`, `compatibility_profiles`, `macro_tolerances_pct` y
`protein_fiber_density_weights`, que `reglas.json` no cubre. El copiloto
traduce las claves viejas a las nuevas (`activeFormulaKey`).

**Los 51 ejercicios descartados llevan una guarda.** La migración que los
quita aborta si alguna rutina activa usa uno, porque la RLS del catálogo
oculta los borrados y la pantalla de rutinas asume que el ejercicio existe.
`scripts/sql/quitados-en-uso.sql` lista los usos para reemplazarlos antes.

**Rangos de RIR y descanso en columnas nuevas** (`target_rir_min/max`,
`rest_seconds_min/max`); `target_rir` y `rest_seconds` no se tocan. El
check-in no necesitó migración: `daily_checkins` ya tenía `hunger` y `stress`.

## 2026-12-07 - Paso 3: registro, cuestionarios e inventario

Implementa la sección 3 de la especificación (registro con S1–S6,
cuestionarios de rutina y dieta precargados, inventario de equipo y preguntas
opcionales de la §6.4). Código en `src/features/method/lib/` (`questionnaire`,
`safety`, `answers`, `equipment`, `routine-request`) y en los componentes
`question-flow`, `question-field`, `inventory-editor`.

1. **Un solo catálogo de preguntas** (`STEPS`) para registro, rutina, dieta y
   «Más sobre ti». Cada pregunta guarda su número de la especificación. Los
   cuestionarios solo recorren los pasos con algo obligatorio sin responder;
   si no falta nada, abren en el resumen «¿Algo cambió?». Antes de guardar
   siempre se muestra «Esto entendí de ti».
2. **Formato 2 de `method_profile`, sin migración de datos.** El formato viejo
   se convierte al leer (`upgradeMethodProfile`, idempotente) y se escribe en
   el nuevo la próxima vez que la persona confirma algo. Equivalencias:
   casillas médicas → S1, S2, S3; grupo rezagado → prioridades; lesiones →
   zonas (lo no listado va a «Otra», el texto queda como movimientos);
   equipo → lugar y un inventario derivado del preajuste equivalente, marcado
   «de tu respuesta anterior». **Solo se vuelve a preguntar** S4, S5, lo que
   no existía antes y S6 cuando la respuesta vieja a «trastorno alimentario»
   fue «no» (la pregunta nueva es otra y se pregunta con otra redacción).
3. **Nivel viejo → experiencia nueva por el tramo prudente** (intermedio →
   6–24 meses, avanzado → 2–5 años). La persona lo ve y lo corrige en el
   resumen. Las columnas viejas (`primary_goal`, `experience_level`,
   `activity_level`) se siguen llenando, solo cuando su respuesta cambia, para
   no degradar un dato al ir y volver.
4. **Seguridad (§9, parcial hasta el paso 7).** Cualquier «sí» quita el déficit
   (más prudente que la §9.2 hasta tener el validador). S3, S4 o S5 bloquean la
   rutina hasta que la persona confirme aprobación médica (`medicalClearanceAt`);
   marcar de nuevo una de ellas borra la aprobación. El bloqueo se revisa
   también en el servidor (`startRoutineGeneration`). S6 guarda la marca
   `noNumbers`; el modo sin números es del paso 7. Menores de `edad_minima`
   no pasan del registro.
5. **El registro ya no crea objetivos nutricionales.** Se crean la primera vez
   que se confirma el cuestionario de dieta, con `calculateMethodTargets`.
6. **5 días de pesas se piden al generador actual como 4**, con aviso antes de
   confirmar, hasta el motor de rutinas del paso 5 (`GENERATOR_MAX_DAYS`).
7. **Inventario por preajustes** (gimnasio completo, básico, casa con
   mancuernas, peso corporal y bandas) con ids de `equipment_items`; se guarda
   por lugar en `user_equipment_inventories`. El generador actual recibe los
   6 tipos gruesos que entiende (`coarseEquipment`).
8. **Única migración: `body_measurements.neck_cm`** (pregunta 19).

**Confirmado por el dueño (2026-12-08):** los puntos 2 (S6 una sola vez), 3,
4, 5 y 6 tal cual. Además:

9. **Quinto preajuste, «Gimnasio en casa»**: rack, barra olímpica, discos,
   banco ajustable, mancuernas y barra de dominadas; exactamente esos seis.
10. **Hoy sin metas de nutrición** muestra «Crea tu plan de nutrición», que
    lleva al cuestionario de dieta, en vez de cifras vacías (teléfono) o de
    maqueta (computadora).
11. **Origen del % de grasa (pregunta 5)** en `method_profile.bodyFatMethod`:
    bioimpedancia (InBody), cinta con cuello y cintura (método de la Marina),
    DEXA u otro. Todo menos DEXA, y también sin origen conocido, es una
    estimación (`bodyFatIsEstimate`) y activa **BIA-01** en `decidePhase`: a
    menos de `bia_zona_limite_puntos` (3) de un umbral de fase, la fase más
    prudente, que es sin superávit (recomposición en mantenimiento) y sin
    déficit agresivo, con una nota para revisarlo en el check-in. No aplica a
    mujeres (sus umbrales llegan en el paso 4) ni cuando la fase la decide
    otra regla (derivación, diciembre, reverse diet). La recalibración de
    metas lo propone con antes y después, como siempre.

## 2026-12-14 - Paso 4: motor de nutrición

Implementa la sección 4 de la especificación y la guarda de calorías de la
§9.1 en código determinista, extendiendo `src/features/method/lib/targets.ts`.
Ningún número nuevo escrito a mano: todo sale de `reglas.json` (2026.12.07.2),
que no cambió, así que `formula_versions` sigue coincidiendo y **no hubo
migración**.

1. **Un solo motor.** `targets.ts` (con `reglas.json`). El basal, la edad y
   los tipos pasaron a `method/lib/energy.ts`; la disponibilidad energética a
   `method/lib/energy-availability.ts`. Se retiraron `nutrition-targets.ts`
   (`calculateInitialTargets`, `calculateTdee`, `DEFAULT_FORMULAS`),
   `formula-queries.ts` (`getNutritionFormulas`) y el
   `onboarding/lib/energy-availability.ts`, después de trasladar sus pruebas
   útiles (edad, Mifflin, casos de NUT-008). El umbral «óptimo» de 45 salió:
   no está en el registro.
2. **Fase.** Mujeres con los umbrales del coach + 8 puntos
   (`fase_grasa_pct_mujeres`, FASE-MUJ-01, con nota visible de que es una
   adaptación nuestra). BIA-01 también para mujeres. Sin % de grasa, una
   mujer que quiere volumen empieza en recomposición, igual que un hombre.
3. **Factor.** 1,8 con trabajo físico y entrenos; 1,7 con deporte o carrera,
   o con más de `pasos_minimos` pasos y más de `dias_pesas_para_factor`
   entrenos; 1,55 desde `pasos_moderado_min` (7 000) con
   `dias_pesas_para_factor` entrenos; 1,4 «ligero» en lo demás (D-005).
4. **Calorías.** El déficit se acota a `deficit_max_pct_mantenimiento` y a
   `ritmo_max_pct_peso_semana` del peso (las pruebas de extremos mostraron un
   hombre de 45 kg que con −500 planeaba perder 1,01 %/semana). Piso de la
   §9.1: basal o `piso_kcal` por sexo, lo que sea mayor.
5. **Disponibilidad energética (SEG-DE-01)** con las decisiones 5 y 6: masa
   libre de grasa de cualquier % registrado (con la resta de
   `masa_magra_estimada_resta_puntos_grasa` si es estimado), gasto con MET
   del Compendio (pesas por días × minutos de sesión; el deporte solo si su
   nombre corresponde a un MET, y si no se dice). Bajo 30, **el motor sube
   las calorías** al mínimo que lo cumple y lo avisa con el antes, el
   después y la otra opción (entrenar menos). Sin % de grasa no se calcula y
   se dice.
6. **Recalibración (CALC-RECAL-01).** `recalibrateMaintenance` usa los días
   con comidas registradas de las últimas `recalibracion_semanas[1]` semanas
   (mínimo `recalibracion_semanas[0]` × 7 días) y la tendencia del peso con
   promedios de `promedio_movil_peso_dias` días (más de un pesaje en cada
   extremo). Si da menos que el basal, los registros están incompletos y no
   se usa. La calcula el recálculo de Configuración.
7. **Proteína.** 2,0 g/kg en todo déficit moderado; con mucha grasa, 2,2 g
   por kg de masa magra (D-006); tope de 2,4 g/kg y 3,1 g/kg de masa magra.
   Sin % de grasa, `proteinMayBeOverestimated` (ya no se usa el IMC ≥ 30, que
   no está en el registro).
8. **Grasa** 20 % por defecto con preferencia opcional de 20–35 % (pregunta
   nueva «4.3» en «Para afinar» del cuestionario de dieta,
   `fatPreferencePct`). **Comidas:** mínimo 3, con 25 g o 0,25 g/kg por
   comida. **Fibra:** mínimo `fibra_min_g_dia`. **Agua:** 35 ml/kg y, si se
   conoce la duración de la sesión, + 500–1 000 ml por hora en días de
   entreno (se muestra; `water_ml` guarda la base).
9. **Ajustes por día (§4.6)** en `day-adjustments.ts`: deporte extra al
   50–75 % del gasto (Compendio o reloj) en carbohidratos, y alcohol a
   7 kcal/g descontado de carbohidratos y grasa sin bajar la grasa del 20 %.
   Desde la ronda 2 tienen pantalla en «Hoy» (ver abajo).
10. **Tolerancias de la §4.5** en `validatePlan`: calorías ±5 %, proteína
    animal ±10 g del objetivo (sin pasar el tope), grasa ±5 g (dentro de
    20–35 %), fibra mínima. `adjustPortions` recorta proteína y grasa
    sobrantes después de redondear a porciones. La edición por chat usa el
    piso por sexo y el techo de grasa de 35 % (`plan-edit.ts`).
11. **Nunca en silencio.** Cada cifra que el motor sube o recorta deja un
    aviso en `warnings` (con su regla y nivel), que se guarda en
    `calculation_inputs` y se muestra a la vista en «Plan con el Método AMS»
    y en la propuesta de recálculo de Configuración (`MethodWarnings`). El
    ajuste semanal se niega si dejaría las calorías bajo el piso.
12. **Usuarios actuales:** no se toca ningún objetivo guardado. Si con el
    motor nuevo sus metas cambian más que el ruido, Configuración les ofrece
    recalcular con el antes y el después (flujo de siempre).

### Paso 4 · ronda 2 (respuestas del dueño, 2026-12-14)

1. **Disponibilidad energética:** sigue subiendo las calorías sola, con
   aviso. El aviso dice que es una medida de prudencia, no un diagnóstico, y
   que el umbral se estudió sobre todo en mujeres deportistas.
2. **Ajustes por día en «Hoy»:** «Hice deporte extra» y «Tomé alcohol»
   (tarjeta `DayAdjustmentCard`, en computadora y teléfono). Cambian solo las
   metas de ese día y muestran el antes → después; el objetivo guardado no se
   toca. Se guardan en la tabla nueva `daily_target_adjustments` (una fila
   por usuario y día, RLS por dueño) y se aplican en `getDayPlan` y
   `getDashboardData`, así que Nutrición ve las mismas metas. El deporte
   extra suma el punto medio del 50–75 % en carbohidratos; el alcohol baja
   las calorías de comida lo que usa (7 kcal/g), de carbohidratos y grasa.
   Los gramos de alcohol salen de ml × % × 0,789 g/ml (densidad del etanol,
   constante física como los factores de Atwater). Sin peso registrado, la
   actividad elegida no se estima y la tarjeta lo dice. El copiloto usará lo
   mismo en el paso 7.
3. **Dos preguntas opcionales** en «Para afinar» del cuestionario de dieta
   (también en Configuración → Método → Tu dieta, que abre el mismo
   cuestionario): duración habitual del deporte (`sportMinutes`) y gasto del
   ejercicio de un reloj o app (`watchExerciseKcalPerDay`). Con el reloj se
   cuenta el 50–75 %, y la disponibilidad energética usa el 75 % (lo
   prudente); reemplaza la estimación con MET.
4. **Peso meta** (`goalWeightKg`, opcional, «Para afinar»). Con mucha grasa
   la proteína es el **mayor** entre peso meta × g/kg de la fase y 2,2 g/kg
   de masa magra, para que un peso meta muy bajo no la deje baja. Los topes
   de la §9.1 siguen mandando.

## 2026-12-14 - Paso 5: motor de rutina (especificación §5 y §6)

**Qué cambió.** La rutina ya no la arma la IA sobre una plantilla: la arma
código determinista en `src/features/method/lib/routine-engine.ts`, con las
acciones de la §5.3 en `routine-actions.ts` y los números en `reglas.json`
(versión 2026.12.14, registro en la migración
`20261214000100_registro_reglas_2026_12_14.sql`).

1. **Split de 2 a 5 días** (RUT-SPLIT-01). Se quitó el puente del paso 3 que
   convertía 5 días en 4. Con 5 días, antes de confirmar se sugiere 4 si hay
   menos de 6 meses de experiencia, sueño bajo, estrés alto o déficit
   agresivo. Si la persona confirma 5, se respetan sus 5 días con volumen
   conservador (parte baja del rango).
2. **Volumen semanal** por grupo según la experiencia, con hasta 2
   prioridades (RUT-VOLSEM-01). Cuenta con `muscle_groups_v2`: 1 directo,
   0,5 indirecto, 0,25 no cuenta. Tope de 20 por músculo y de
   `series_por_sesion_max` por sesión. Abdomen y pantorrilla no tienen meta
   de series: entran por cobertura. Lo que no cabe en el tiempo elegido se
   avisa («No cupo todo el volumen…») y la lista 5.7 lo acepta como faltante
   avisado, no como error.
3. **Selección en código** (RUT-SELECCION-01). Filtro duro por
   `equipment_required <@ inventario` y `ai_role`. Excluye `joint_load_v2` =
   3 en la zona con molestia y penaliza el 2. Puntúa el perfil estirado, la
   estabilidad y la técnica según la experiencia, los gustos y no repetir en
   la semana; la confianza A/B desempata. En un gimnasio, el peso corporal y
   las bandas pierden frente a su versión con carga
   (`peso_corporal_con_cargas`). Nunca dos ejercicios de la misma familia el
   mismo día, ni dos veces la misma acción en un día.
4. **Semilla** (`profiles.plan_seed`). Entre los candidatos a menos de
   `variacion_semilla_pct` del mejor decide la semilla: la misma persona
   recibe la misma rutina, y dos personas parecidas reciben ≥25 % de
   ejercicios distintos (probado con 5 pares).
5. **Prescripción en rangos** (RUT-RANGOS-01). Se escribe en
   `target_rir_min/max` y `rest_seconds_min/max`. `target_rir` y
   `rest_seconds` siguen llenándose por compatibilidad con el RIR más
   prudente y el descanso mínimo. Sin tempo. Descanso mínimo de 2 min en
   compuestos y 90 s en aislados. Fallo solo en máquinas y aislados.
   Duración con 3,5 / 2,5 min por serie. Si alguien edita un RIR o un
   descanso a mano, manda su valor único y los rangos de esa fila se borran.
   Las versiones y las copias conservan los rangos.
6. **La IA solo redacta** (`training/lib/routine-writing.ts`). Hace una
   llamada al nivel «rápido» con temperatura 0: escribe el «por qué», el
   nombre y la nota, y en cada hueco puede cambiar a una de sus opciones
   (mismo hueco, tipo y perfil). Nunca toca los números. Si falla o no hay
   clave, se guarda la rutina con el «por qué» del código. Ya no se necesita
   la IA para crear una rutina.
7. **`checkRoutine`** cubre la lista 5.7: días, frecuencia, redundancia,
   duración (±10 %; solo falla si se pasa), cobertura, full body seguido
   (RUT-FULLBODY-01 ya revisa días reales), alta carga del mismo músculo en
   días seguidos (RUT-CARGA-01), volumen, equipo, lesiones, «por qué» y
   cardio. Las rutinas guardadas antes (sin etiquetas v2) se revisan con lo
   que tienen.
8. **Plantillas R1–R17** quedan como referencia de estilo (se nombra la más
   cercana en la nota), no como molde.
9. **Las rutinas guardadas no cambian.** Solo crear o regenerar usa el motor.
10. **Progresión** (§5.6) en `progression.ts`: doble progresión,
    estancamiento y fatiga general, como funciones puras. La sesión las
    mostrará en el paso 6.

**Decisiones propias que el dueño puede cambiar:**

- La lista de grupos grandes (pecho, espalda, cuádriceps, isquios, glúteos).
- Con lugar «ambos», el inventario es la unión de los dos.
- No se baja el volumen de pierna por el deporte: no hay un número con
  fuente para hacerlo.

### Paso 5 · revisión del dueño (2026-12-14)

1. **Dificultad:** lo etiquetado como `avanzado` (p. ej. sissy squat, rodilla
   = 3) solo sale con 2 años o más de experiencia
   (`dificultad_avanzada_desde_experiencia`). Con 6–24 meses van la búlgara,
   la zancada o la prensa. El sissy squat del ejemplo no venía de una falla del
   filtro de molestias: ese ejemplo no tenía molestia de rodilla, y con ella el
   filtro ya excluye toda carga 3 (ahora con prueba en 2–5 días, varias
   semillas y tres inventarios).
2. **Banco en casa:** el preajuste «Casa con mancuernas» ya no marca el banco;
   solo cuenta si la persona lo marca. En gimnasio sigue dentro. 14 ejercicios
   que pedían banco sin tenerlo etiquetado se corrigen en la migración
   `20261214000200_catalogo_equipo_banco_y_pesas.sql`, y el motor descarta por
   nombre (banco, predicador, Scott) lo que no pida banco ni máquina si la
   persona no tiene banco. Un banco ajustable cuenta como banco plano.
3. **Volumen que no cabe:** un solo aviso con tres opciones: subir los
   minutos por sesión (con la cifra estimada a 2,5 min por serie), agregar un
   día (si hay menos de 5) o aceptar un poco menos.
4. Las decisiones propias del paso 5 quedan aprobadas.

### Paso 5 · pelota (2026-12-15)

Los ejercicios con pelota, fitball, bosu o balón medicinal ya tenían su ítem
etiquetado. Las «aperturas sobre pelota» salían porque el preajuste «Casa con
mancuernas» marcaba la pelota: ya no la marca (como el banco, cuenta solo si
la persona la marca). Hay protección por nombre (pelota, fitball, bosu, balón)
igual que la del banco. La misma migración
`20261214000200_catalogo_equipo_banco_y_pesas.sql` agrega la pesa que faltaba
a 4 ejercicios «con peso» sobre la pelota (crunch, giro y flexión lateral →
mancuernas; curl → balón medicinal). La hiperextensión «con peso» no usa pesa
según sus instrucciones y queda igual.

## 2026-12-15 - Paso 6: coaching continuo (especificación §7)

Implementa la sección 7 extendiendo lo que existía (`progression.ts`,
`adjust.ts`, `checkin.ts`). Números nuevos en `reglas.json` 2026.12.15 con su
registro (migración `20261215000100_registro_reglas_2026_12_15.sql`):
`tarjetas_ventana_semanas`, `crecimiento_ritmo_pct_por_nivel`,
`crecimiento_kcal_paso`, `checkin_escala_alta`, `checkin_min_registros_semana`,
`rir_toque_max`, `rir_sobre_objetivo_sugerir_subir`, `incrementos_carga`,
`regreso_sin_escalon` y `pausa_dieta_semanas`; `ajustes.ritmo_min_kg_semana`
pasa a `ajustes.ritmo_min_pct_semana`. Reglas nuevas:
SES-META-01, SES-RIR-01, SES-RESUMEN-01, INICIO-TARJ-01, AJ-CREC-NIVEL-01,
AJ-HAMBRE-01, AJ-PAUSA-01, AJ-PAUSA-FIN-01, AJ-RECOMP-01, AJ-TRANS-AGR-01,
AJ-TRANS-MANT-01, BLOQUE-01 y RUT-EXP-01. Sin columnas nuevas: `workout_sets.rir` y `daily_checkins.hunger`
y `stress` ya existían.

1. **Meta por serie (§7.1)** en `exerciseGoal` (`progression.ts`), con
   `nextTarget` para la doble progresión. «En el tope con el RIR objetivo»
   = reps ≥ tope y RIR ≥ el piso del objetivo (llegar al tope yendo al fallo
   cuando se pedía dejar 1–2 no sube el peso); sin RIR registrado cuentan
   las reps. Dentro del rango: mismo peso y +1 rep en la primera serie que no
   llegó al tope. Bajo el piso: mantener; tras
   `no_llega_bajar_tras_sesiones` sesiones seguidas con la misma carga,
   bajar `no_llega_bajar_carga_pct`. Primera vez: serie de prueba en el piso
   del rango (no se inventa un peso). Regreso tras `regreso_tras_semanas`:
   de las cargas que se arman bajando escalones desde la anterior, la más
   cercana al 90 % sin bajar del 85 % (empate: la más baja). Si ninguna cae
   en ese rango (10 kg con escalones de 2,5), se mantiene el peso y se bajan
   `regreso_sin_escalon.bajar_reps` reps, o una serie si quedaría bajo el
   piso del rango (decisión del dueño). Las cargas propuestas siempre se
   pueden armar.
2. **Escalones por equipo** (`incrementos_carga`, parámetros de producto,
   no evidencia): barra 2,5 kg, mancuernas y kettlebell el siguiente par
   (2 kg), máquinas y poleas un escalón de la pila (2,5 kg); lo demás
   (lastre en peso corporal) va como barra. La persona los cambia en
   Entrenamiento («Cuánto sube la carga», `method_profile.loadSteps`) entre
   `opciones_kg`. Con cargas chicas (el escalón es más de
   `carga_chica_salto_pct` de la carga) primero se suman hasta
   `carga_chica_reps_extra` reps sobre el tope y después se sube.
3. **RIR con un toque** (0, 1, 2, 3, 4+) en computadora y teléfono; se
   guarda en `workout_sets.rir`. Si queda `rir_sobre_objetivo_sugerir_subir`
   o más por encima del tope del objetivo, se sugiere subir el peso en la
   siguiente serie.
4. **Resumen al terminar** (`sessionSummaryNotes`): récords (peso, reps con
   el mismo peso o 1RM estimado de Epley), lo que subió frente a la vez
   anterior y lo que conviene mantener. En computadora «Finalizar» muestra
   el resumen y «Guardar entrenamiento» cierra; en el teléfono va dentro del
   resumen que ya existía.
5. **Tarjetas del inicio (§7.2)** en `home-cards.ts`: rendimiento bajando
   (`needsDeload`), músculo con menos de `musculo_descuidado_pct` de sus
   series en los últimos 7 días (con la rutina de 7+ días y al menos una
   sesión), peso fuera de ritmo, fin de bloque, fuerza que sube (1RM, 4
   semanas, ≥ 2 ejercicios con una semana entre la primera y la última),
   peso en rango y constancia; máximo `tarjetas_inicio_max`. El modelo
   rápido redacta el texto una vez por día y por cambio de datos (se guarda
   en `method_profile.coachCards`); si su texto trae un número que no estaba,
   esa tarjeta se queda con el del código. Sin clave de IA, el texto del
   código. Se ve en las dos interfaces.
6. **Check-in (§7.3)**: hambre y estrés (1–5) en el registro de hoy;
   promedio de la semana con `checkin_min_registros_semana` días o más;
   «alto» = `checkin_escala_alta` o más. El estrés alto sale como alarma.
7. **Ajustes (§7.4)**: crecimiento con la tendencia de 2 semanas contra la
   meta del nivel (sin experiencia registrada, el nivel con la meta más
   baja) y ±`crecimiento_kcal_paso`, cada `ajuste_dieta_cada_semanas`
   semanas. Hambre alta 2+ semanas: consejo de volumen de comida, proteína y
   fibra (acompaña a otro ajuste si lo hay); con más de
   `pausa_dieta_tras_semanas_deficit` semanas en déficit, propone una pausa
   en mantenimiento de `pausa_dieta_semanas` (2). La pausa guarda en
   `calculation_inputs.dietBreak` la fase y las calorías de antes; al
   cumplirla, el check-in y el inicio avisan y proponen retomar
   (AJ-PAUSA-FIN-01) con antes/después y confirmación. Ritmo mínimo del
   déficit: `ritmo_min_pct_semana` (0,25 % del peso por semana, §7.4), ya no
   0,25 kg fijos. Recomposición con fuerza arriba y cintura abajo: no se
   toca.
8. **Antes y después siempre** (`proposeChange`): la tarjeta del check-in
   muestra las cifras antes → después y el botón es «Confirmar el cambio».
   La acción aplica exactamente esa propuesta y se niega si los objetivos
   cambiaron entre medio. Un recorte que deje las calorías bajo el piso
   (SEG-BMR-01) o la disponibilidad energética bajo 30 (SEG-DE-01) llega
   bloqueado, con la razón y la alternativa; no hay botón.
9. **Transiciones (§7.5)**: meta de grasa con los umbrales de cada sexo
   (también el tope del crecimiento: +8 puntos para mujeres, la misma
   diferencia de FASE-MUJ-01); fin de las 8 semanas del agresivo → reverse
   diet; reverse diet que llegó al mantenimiento → mantenimiento, o
   crecimiento limpio si quiere músculo y está bajo `crecimiento_bajo`;
   fin de bloque de entrenamiento → tarjeta con la propuesta de rotar
   `rotacion_ejercicios_por_sesion` ejercicios (la rotación se hace desde la
   rutina, con su propia confirmación).
10. **Músculo descuidado por semana de calendario**: las series de lunes a
    hoy contra la parte proporcional de la meta semanal (meta × días
    transcurridos / 7). El texto lo dice: «a esta altura de la semana llevas
    1 de 3 series de espalda; tu meta semanal es 12».
11. **Experiencia sin registrar** (RUT-EXP-01): rutina como principiante;
    ritmo de crecimiento con la meta de avanzado.

## 2026-12-16 - Paso 7: copiloto y seguridad (especificación §8 y §9)

1. **Un solo validador** (`hard-limits.ts`) reúne los chequeos que estaban
   repartidos (piso de calorías, disponibilidad energética, grasa, días y
   volumen). Los demás módulos lo llaman; no repiten el chequeo.
2. **Velocidad de pérdida**: bloquea un plan o pedido por encima del tope;
   una medición real por encima del tope después de
   `ritmo_max_semanas_iniciales` semanas solo avisa (las primeras semanas son
   agua y glucógeno).
3. **Vitamina D**: entre la dosis habitual y 4000 UI es aviso; por encima,
   bloquea. Hormonas, fármacos, quemadores y SARMs: siempre se niegan.
4. **S4/S5**: no se genera rutina sin confirmar la aprobación médica; la
   dieta recibe el plan prudente (déficit moderado como mucho, sin
   agresivo), no queda sin déficit.
5. **S1/S2 con casos especiales** (casillas, sin detalles): diabetes con
   insulina o sulfonilureas → sin déficit hasta que el médico lo apruebe;
   hipertensión y enfermedad renal → ver 12 y 13 (corregido con el dueño).
6. **S6**: el modo sin números se enciende solo y la persona puede apagarlo
   (el déficit sigue fuera). Se ocultan calorías, macros y peso en Hoy,
   Nutrición y Progreso. Los gramos de cada alimento se cambian por su medida
   casera (taza, unidad, rebanada) cuando el alimento la trae en
   `food_portions` o en la equivalencia del plan; sin medida, «tu porción».
   No hay equivalencias de mano (palma, puño) en la app: el método no trae
   una tabla con fuente, así que solo las usa el copiloto como guía verbal.
   Apagarlo pide una confirmación suave en «Tu perfil del método».
7. **Pedidos peligrosos se deciden en código**, antes del modelo y con o sin
   cuota de IA. Preguntas («¿cuántas calorías tiene…?») no se rechazan.
8. **Citas**: la frase con una cita fuera del catálogo se borra entera; si
   un campo queda vacío, se dice que no hay fuente del catálogo.
9. **Chat de la rutina**: mismo flujo que el de la dieta (Confirmar, «sí»
   escrito, Descartar, Deshacer con versiones). Un límite duro no tiene
   Confirmar; romper la lista del método se puede aplicar, marcado como
   «fuera del método», solo si el cambio rompe algo que antes cumplía.
10. **La generación de rutina** falla en vez de guardar una rutina que rompa
    un límite duro (el motor no debería producirla).
11. **«Recalcular» la rutina** (botón del chat, «recalcula» escrito o
    `recalculate_plan` del copiloto): el motor la arma de nuevo con los datos
    de hoy (`engine-input.ts`, compartido con «Armar rutina») y queda como
    propuesta `reemplazar_rutina` en el chat de la rutina, con el antes y el
    después y Confirmar.
12. **Hipertensión** (SEG-HTA-01, decisión del dueño 2026-12-16): el sodio es
    un límite superior, `sodio_max_mg_dia_hipertension` = 2000 mg (OMS 2012:
    < 2 g/día en adultos). Un plan o pedido por encima bloquea; lo comido en
    el día solo avisa (Nutrición → Hoy, con los alimentos sin dato contados
    aparte). Sin estimulantes: pre-entrenos, suplementos de cafeína,
    sinefrina, yohimbina, DMAA. Entrenar está permitido (no bloquea la
    rutina). El generador de dieta todavía no suma sodio: los alimentos del
    catálogo del método no lo traen (resuelto en el paso 8, punto 9).
13. **Enfermedad renal** (SEG-RENAL-01, decisión del dueño 2026-12-16): la app
    no calcula la proteína (KDOQI 2020: 0,55–0,6 g/kg en estadios 3–5,
    0,6–0,8 con diabetes, 1,0–1,2 en diálisis). Pide la cifra de su médico o
    nutricionista (`renalProteinGKg`, acotada a los rangos de KDOQI); sin
    ella, como mucho `proteina_renal_max_sin_indicacion_g_kg` = 0,8 g/kg. Sin
    déficit hasta aprobación médica, sin proteína en polvo ni creatina, y el
    mínimo de proteína por comida se reparte dentro del tope.
14. **Más de `series_por_ejercicio.max` series** en un ejercicio (RUT-VOL-01)
    es aviso del método en el chat de la rutina, no límite duro: la propuesta
    queda «fuera del método».
15. **IDs de regla**: la respuesta de los chats y del copiloto pierde
    cualquier ID con forma de regla que no esté en `reglas.json`.

## 2026-12-15 - Paso 8: evidencia, créditos y base de conocimiento (especificación §2 y §10)

1. **Base de conocimiento con texto completo de PostgreSQL** (decisión 8 del
   paso 2; embeddings después). `base.md`, `plantillas.md` y `cientifica.md`
   se parten en fragmentos etiquetados (tema, tipo, crítica) en
   `knowledge-chunks.ts`: un bloque por subtítulo, tablas enteras, unidos
   hasta ~300–800 palabras. Se omiten la lista de reels, el directorio y las
   referencias sueltas.
2. **Secciones críticas siempre incluidas**, sin búsqueda: instrucciones del
   método (jerarquía y límites), base científica de referencia (0B),
   principios, y de la Base científica la §0 (cómo usarla), la §10 (resumen)
   y la §11 (contraste completo). Forman `METHOD_CORE`; el bloque de «cifras y
   margen» escrito a mano desaparece (ningún número fuera de los documentos y
   `reglas.json`).
3. **Versionado por huella**: `npm run metodo` copia los documentos desde
   `docs/contexto/01-metodo-y-ia`, calcula `KB_DOCS_HASH` y guarda
   `KB_UPDATED` (el día en que cambió). La app indexa sola esa huella la
   primera vez que busca (`kb_cargar`, llave de servicio); las versiones
   anteriores se conservan. Si PostgreSQL no responde, la búsqueda sigue en
   memoria con el mismo criterio. Si reglas.json trae una versión nueva sin
   migración del registro, el script la genera.
4. **kb_version de un plan = versión de reglas.json.** El aviso «Hay una
   actualización del método» compara solo las reglas que usa ese plan (dieta
   o rutina, en `rule-labels.ts`) entre su versión y la vigente; si la base
   cambió pero ninguna de esas reglas, no avisa. Solo los planes del motor
   (`origin = 'ia'`); los del coach o la nutricionista no dependen de las
   reglas. Un plan del motor sin versión guardada recibe un aviso genérico.
5. **Recalcular** reutiliza los flujos que ya piden confirmación: la rutina
   abre el chat con la propuesta del motor (`?recalcular=1`), y al
   confirmarla queda con la versión vigente (también si el motor la arma
   igual). La dieta abre el generador: primero el cambio de metas si lo hay
   (tarjeta de siempre, antes y después) y luego el plan nuevo junto al
   activo; se guarda con «Usar este plan».
6. **Evidencia**: fichas por tema (§1–§9) y «Método frente a la ciencia»
   (§11) con filtro por veredicto, leídos del documento. El nivel A/B/C/X sale
   del documento; población, limitaciones y DOI/PMID, de `research_sources`
   cuando el estudio citado está en el catálogo. Lo que el catálogo no tiene
   se dice («no registrada», «sin enlace»), no se rellena. Población y
   limitaciones (migración `20261217000300`) salen solo del resumen del
   artículo (Europe PMC o Crossref), empezando por los estudios que
   respaldan reglas; lo que el resumen no dice sigue «no registrada»
   (`scripts/datos/poblacion-limitaciones.json`).
7. **Nombres legibles** para las 118 reglas (`rule-labels.ts`, sin cifras).
   Una prueba exige que toda clave de `reglas.json` tenga nombre. Los pesos
   de selección de ejercicios (`seleccion_ejercicio`) mezclan las escalas 1–10
   y no se muestran.
8. **Ejercicios**: la ficha muestra los músculos de `muscles_v2` por rol
   (directo, indirecto, menor; conteo fraccional de Pelland 2026), el nivel de
   la etiqueta y sus referencias de `exercise_tag_references.csv`. El DOI y
   el PMID se buscaron con el verificador de evidencia-ams
   (`scripts/etiquetas-ejercicios-verificar.mjs`): solo se agregan si
   coinciden primer autor, título, año y revista; 46 de 70 tienen enlace. La
   puntuación por dimensión (/10) de la ficha de escritorio se retira: salía
   de las escalas 1–10 del catálogo (BIO-002). El motor las sigue usando.
9. **Sodio** (respuestas del dueño 2026-12-16): los 41 alimentos del método
   llevan el sodio de USDA FoodData Central (`sodio-alimentos.json`, con el
   fdcId y la descripción de cada uno). Frutos rojos y ensalada usan un
   equivalente de USDA, dicho en el archivo (fresa cruda; ensalada de lechuga
   con verduras sin aderezo, FNDDS). La whey queda «sin dato» (cambia por
   marca) salvo que la persona haya registrado su whey como alimento propio
   con el sodio de la etiqueta: entonces se usa esa y la lista de control lo
   dice. Sin margen inventado. Con presión alta, el generador cambia el
   alimento más salado por un sustituto del mismo papel con menos sodio y la
   lista de control (DIET-SODIO-01) bloquea guardar un plan por encima del
   tope. El generador y el aviso de Hoy dicen siempre que el total no incluye
   la sal de cocina.
10. **Créditos** (§10): el texto de la especificación, palabra por palabra, en
    Evidencia, Base científica y «Acerca de» (Configuración en escritorio,
    perfil en el teléfono), con la versión y la fecha de la base.


## 2026-12-17 - Parche de React dentro de Next (`patches/next+16.2.10.patch`)

**Qué arregla.** D-E2E-08 (`docs/DEFECTOS_CONOCIDOS.md`): tras una acción en
«Hoy» la pantalla podía quedarse congelada aunque el servidor respondiera bien.
La causa es un defecto de React en la copia que trae Next 16.2.10
(`next/dist/compiled/react-dom`, React 19.2): en `pingSuspendedRoot`, si la
promesa de una transición suspendida se resuelve mientras el render está en
curso, el aviso se descarta y el carril no se vuelve a intentar nunca. Es
react/react#35821, corregido upstream en react/react#36134.

**Qué cambia el parche.** Solo esa función, en
`react-dom-client.production.js` y `react-dom-client.development.js` de
`next/dist/compiled/react-dom/cjs/`: con el render en curso, el aviso queda
anotado en `workInProgressRootPingedLanes` (la rama que agrega #36134). Se
parcha el bundle estable, no `react-dom-experimental`: es el que usa el build
aunque esté activo `experimental.viewTransition`. Lo aplica `patch-package`
en `postinstall`, también en Vercel. En el JS minificado de producción se
reconoce como `…&&0==(2&uE)?sa(e,0):uD|=n` (los nombres cortos cambian por
build).

**Por qué un parche y no subir de versión.** La línea 16.2 de Next todavía no
trae un React con #36134, y subir de menor a ciegas por un solo defecto
arrastra cambios que no hemos revisado. El parche es de dos líneas, idéntico
al arreglo upstream, y se midió: 40 de 40 corridas seguidas de
`ajustes-del-dia` sin fallo con la máquina cargada (antes, hasta 10 de 15
fallaban).

**Qué lo cubre.**

- `src/lib/framework/react-ping-patch.test.ts` (unitaria): lee los dos
  bundles de `node_modules` y falla si `pingSuspendedRoot` ya no tiene la
  rama `? prepareFreshStack(root, 0) : (workInProgressRootPingedLanes |= pingedLanes)`.
  Impide que el parche se pierda en silencio.
- `e2e/ajustes-del-dia.spec.ts`: el recorrido donde apareció. El defecto es
  intermitente, así que una corrida verde no basta; repetirla
  (`npx playwright test e2e/ajustes-del-dia.spec.ts --repeat-each=20`).

**Al actualizar Next.** El nombre del parche lleva la versión: con otra,
`patch-package` avisa del desajuste e intenta aplicarlo igual. Si los
fragmentos no encajan, en CI (Vercel) el `postinstall` falla; en local solo
avisa, por eso está la prueba unitaria.

1. Quitar el parche y reinstalar limpio: mover `patches/next+16.2.10.patch`
   fuera de `patches/`, `rm -rf node_modules && npm ci`.
2. Correr `npx vitest run src/lib/framework/react-ping-patch.test.ts`.
   - **Pasa** sin el parche: el React de la versión nueva ya trae #36134.
     Borrar el parche. La prueba puede quedarse como guardia.
   - **Falla**: mirar `pingSuspendedRoot` en
     `node_modules/next/dist/compiled/react-dom/cjs/react-dom-client.production.js`.
     Si el arreglo está con otra forma (la prueba busca un texto concreto),
     comprobarlo contra el diff de #36134 y ajustar la prueba. Si no está,
     rehacer el parche para la versión nueva: editar los dos archivos igual
     que ahora, `npx patch-package next` y borrar el archivo de la versión
     vieja.
3. En cualquier caso, `e2e/ajustes-del-dia.spec.ts` con `--repeat-each=20`
   antes de unir.

## 2026-12-17 - Paso 9: verificación final de la especificación

1. **Los usuarios de ejemplo de la §13.2 son una prueba, no una revisión a
   mano.** `src/features/method/lib/usuarios-ejemplo.test.ts` arma dieta y
   rutina de los 6 usuarios con los motores reales (catálogo de 1740
   ejercicios, inventarios de gimnasio y casa) y comprueba los criterios de la
   §13.3: fase y calorías, proteína, días, ejercicios posibles con su equipo y
   avisos de seguridad. Usa una fecha fija de marzo para que el diet break de
   diciembre no decida. `REPORTE=1` imprime el reporte legible. Lo que la
   app todavía no hace (deporte del usuario 5) queda como `it.todo`.
2. **La lista 5.7 recibe las prioridades.** El tope de frecuencia no aplica a
   los grupos que la plantilla manda a 4 veces (R3) o 3–4 (R4). Ver D-P9-01.
3. **Cobertura de prioridad de pierna en el motor.** Glúteo medio y aductores
   se colocan cuando son prioridad (§5.3), en el día más corto que los admite
   y sin pasar los topes. Ver D-P9-02.
4. **Exclusiones por palabra entera.** Un gusto o alergia saca un alimento
   solo si nombra una palabra suya (con plural simple). Ver D-P9-03.
5. **Toda fuente de Evidencia enlaza a su original**: DOI, luego PubMed,
   luego la dirección guardada si es `https`. Sin nada enlazable no se
   inventa enlace. Ver D-P9-04.
6. **El e2e respeta la fecha del método.** `e2e/paso-9.spec.ts` lee
   `diet_break_diciembre` de reglas.json: cerca o dentro del diet break
   espera mantenimiento; el resto del año, déficit moderado. Sin esto la
   prueba cambia de resultado según el día.
7. **Pendientes que son decisiones de método, no defectos**, documentados en
   DEFECTOS_CONOCIDOS (D-P9-05 a D-P9-09) y resumidos en
   `docs/ESTADO_FINAL.md`: orden de días de `ul_enfasis5`, el deporte en la
   rutina y las calorías, la tarjeta de sueño desde el cuestionario, y las
   cifras que faltan pasar a reglas.json (cada una cambia la versión del
   método y pide su migración del registro).
8. **Sin migraciones en el paso 9.**

## 2026-12-17 - Cierre: D-P9-05 a D-P9-08

1. **La regla de la §5.7 manda sobre el orden de la plantilla** (D-P9-05).
   Con 5 días y énfasis, el motor prueba todos los órdenes de días y, si la
   persona no eligió días, todas las combinaciones de la semana. Se queda con
   la que no repite carga alta del mismo músculo en días seguidos; si empata,
   con los días por defecto. El día de énfasis solo lleva compuestos de los
   grupos prioritarios. Si aun así queda un conflicto, se rearma con el
   énfasis solo de aislados.
2. **Deporte con días fijos: opción 1** (D-P9-06, decidido por el usuario).
   - Si la persona dice qué días hace su deporte (pregunta nueva, opcional),
     en esos días se aplica solo el «deporte extra» de los ajustes de hoy:
     se suma el 50–75 % del gasto estimado (§4.6), casi todo en
     carbohidratos, y la proteína no cambia.
   - El factor de actividad deja de contar el deporte: queda el de los pasos
     y las pesas. Si no dice los días, sigue el factor híbrido
     (`factor_actividad.hibrido` = 1,7; el 1,8 es `trabajo_fisico`).
   - Una fila guardada en `daily_target_adjustments` manda sobre lo
     automático. En un día de deporte, «Hoy no hice deporte» guarda una fila
     vacía en vez de borrarla.
   - El día anterior al deporte no va pierna con carga alta
     (`RUT-DEPORTE-01`). El volumen de pierna no baja: no hay cifra con fuente.
   - **Diferencia con el factor híbrido, medida en `sport-days.test.ts`**
     (kcal por semana, ganar músculo, marzo de 2027):

     | Caso | Factor híbrido | Opción 1 | Diferencia |
     |---|---|---|---|
     | 72 kg, fútbol 2 × 90 min | 20 300 | 19 495 | −4 % |
     | 80 kg, fútbol 3 × 60 min | 21 000 | 20 300 | −3,3 % |
     | 62 kg, correr 3 × 60 min | 17 150 | 16 830 | −1,9 % |
     | 72 kg, fútbol 1 × 90 min | 20 300 | 19 023 | −6,3 % |

     La diferencia de −2 % a −6 % se acepta: el factor híbrido también es una
     estimación de grupo, y la recalibración de 2–3 semanas la corrige con
     datos reales. La prueba exige que la semana quede entre el total que
     cuenta el 50 % y el que cuenta el 100 % del deporte: nunca sin el
     deporte ni con el deporte contado dos veces.
3. **Tarjeta de sueño** (D-P9-07). Siguen mandando los días registrados. Solo
   si no hay ningún día con sueño registrado se usa lo contestado en el
   cuestionario. El umbral es `ajustes.sueno_alarma_h`, que ya existía.
4. **Ninguna cifra de regla a mano** (D-P9-08). reglas.json 2026.12.17 pasa
   de 118 a 142 claves.
   - Las claves sin fuente científica llevan `tipo: "producto"` y nivel D.
     Su fuente dice qué parte es del documento y qué parte es de la app.
   - Los textos que repiten una regla (cardio, regla de dolor, avisos,
     fichas del copiloto, prescripción) se arman con el valor de reglas.json.
   - Los umbrales de las escalas 1–10 de las fichas de ejercicio van en
     `valoracion_ejercicio`, oculta en Evidencia como `seleccion_ejercicio`
     (BIO-002).
   - Se quedan en el código: las constantes físicas, las cifras de los
     estudios citados, las tablas de alimentos y las plantillas D# (son datos
     de Plantillas, no reglas) y la lógica de lectura de rutinas.
   - Un cambio de texto de paso: la prescripción antigua decía «1–2 RIR» para
     principiantes; ahora sale de `rir.principiante_inicio` (2–3), como manda
     reglas.json.
5. **Migración** `20261217121341_registro_reglas_2026_12_17.sql`, generada
   por `scripts/sembrar-reglas.mts`: 142 filas `ams.*` con `kb_version`
   2026.12.17. No toca columnas.

## 2026-12-17 - Mejoras del entrenamiento (rama `entreno-mejoras`)

1. **Rutina armada a mano: origen nuevo `manual`** (decidido por el
   usuario). La guía aplica las reglas del método y avisa; no bloquea. Lo
   único que bloquea es la seguridad: aprobación médica pendiente y los
   límites duros de la §9.1 (por ejemplo, menos de 2 días de pesas). El
   texto de la pantalla y la nota guardada dicen que la rutina queda bajo
   responsabilidad de la persona. Las series, reps, RIR y descanso de cada
   ejercicio elegido salen de `prescribe()` (RUT-VOL-01), no de una cifra
   escrita a mano; el editor dejó de usar el 3 × 8–12 fijo al agregar.
2. **Cambiar por otro músculo, en los dos lugares** (decidido por el
   usuario): en el editor (permanente, «cada semana») y en «Cambiar solo
   hoy» («esta semana»). Antes de confirmar se ve la tabla de series por
   músculo antes/después con su meta. Solo se ofrecen ejercicios que la
   persona puede hacer con su inventario y sus molestias (`canDo` del
   motor).
3. **Avisos del antes/después: solo lo que el cambio empeora.** «Queda bajo»
   o «sin series» solo cuando las series de ese músculo bajan; subir series
   en un músculo que sigue bajo es avanzar, no un aviso. El tope prudente,
   «sobre su rango» y la frecuencia mínima avisan siempre que el cambio los
   provoque.
4. **Con 2 días, la lista 5.7 no exige frecuencia ni cobertura**
   (`frecuencia_no_aplica_hasta_dias`); la guía lo dice junto al ✓ para que
   «Falta…» no parezca un error.
5. **«Preguntar» abre el chat de esa rutina** (decidido por el usuario) con
   el ejercicio como contexto y cuatro preguntas sugeridas. Lo que el chat
   proponga sigue el flujo de confirmación (§8.4). `volver` solo acepta
   rutas propias de la app.
6. **Imágenes del equipo: ilustraciones propias en SVG** (opción A, estilo
   aprobado por el usuario el 2026-12-19). Una por cada id de
   `equipment_items` (73). Son dibujos de línea sin marcas, logos ni texto,
   con una tinta (`currentColor`) y la pieza que se usa en el acento
   (`--eq-accent`). La fuente son los archivos de
   `src/features/method/equipment-art/svg/`; `npm run equipo` genera
   `art.generated.ts`, y una prueba exige que haya exactamente una por id del
   catálogo. Se muestran en el inventario (cuestionario y perfil), en la
   sección «Equipo» de la ficha del ejercicio (con `equipment_required`, la
   pieza exacta) y en el chip de equipo del editor. El chip usa el equipo
   grueso de la ficha y **solo lleva dibujo cuando no hay duda**: «balón»,
   «cuerda» y «máquina» van sin dibujo, porque mostrar uno sería adivinar.

7. **Ronda 4 (probada en iPhone, 2026-12-19).**
   - **RIR en la fila de cada serie, único control.** La casilla muestra el
     objetivo de la rutina en gris hasta que la persona elige otro valor en
     las ruedas; la fila de un toque «RIR 0 1 2 3 4+» se quitó. La lógica
     vive en `features/training/lib/session-clock.ts` (`rirCell`).
   - **Pausa tocando el tiempo, sin hojas.** Detiene la sesión y el
     descanso. Al reanudar, o al terminar en pausa, los segundos se
     descuentan de la duración (`addSessionPause`). Las pistas «Toca el
     tiempo para pausar» y «Toca para ver todos» salen una sola vez por
     teléfono (`localStorage`, `pancis:pista:*`).
   - **La guía del armador se calcula en el teléfono.** `guideKit` trae una
     sola vez el contexto de la persona, para cada número de días del
     método, junto con la ficha y la prescripción de cada ejercicio. Desde
     ahí agregar, quitar o cambiar actualiza la guía en el mismo cuadro,
     con el mismo código puro que el servidor (`lib/guide-draft.ts`). Antes
     cada cambio esperaba 400 ms y un viaje al servidor.
   - **«Series por músculo» es un solo componente (`MuscleFill`)** en el
     armador, en el editor y en el antes y después. Nunca bloquea: pasar la
     meta o el tope prudente solo se avisa.
   - **«Dónde y con qué» tiene acceso directo** en Perfil y en el perfil del
     método. Se guarda solo con `saveEquipment`, sin recorrer el
     cuestionario de la rutina. Antes solo aparecía después de responder
     «¿Dónde entrenas?», en el paso 3 de 7.
   - **Las citas del copiloto se abren en una hoja** encima del chat
     (`citationPreview`). Solo muestra lo que está en la biblioteca y lo que
     trae la respuesta: el nivel de evidencia es la letra A–D tal cual, sin
     interpretación inventada.
   - **La barra «Entrenando» no se monta** sobre el campo del copiloto, las
     barras de guardar ni Entrenar › Hoy (que ya muestra «Sesión en curso»).
     Con el «+», la pantalla deja aire extra al final.

## 2026-12-19 - Cada estudio respalda solo lo que estudió (rama `entreno-mejoras`)

La hoja de una cita del copiloto mostraba King 2022 (comer carbohidratos
antes de entrenar) respaldando texto de DIETFITS y de un metaanálisis de
dietas cetogénicas. Había dos causas:

1. **El registro.** Una fila de la §11 de la Base científica con varias
   fuentes se le atribuía entera a cada una. Además, el buscador confundía
   apellidos: «Bell» estaba dentro de «Campbell», y «un ensayo del NIH» se
   tomaba por la ficha del magnesio.
2. **El copiloto.** Adjuntaba todo estudio nombrado en un fragmento
   recuperado, con `note: null`. La hoja mostraba entonces el resumen de la
   biblioteca bajo «Lo que respalda la respuesta».

Decisiones:

- **Cada parte cita su estudio en línea.** En la Base científica, una fila o
  un párrafo con varias fuentes dice «… (King 2022)» en cada parte. Una
  práctica sin estudio dice «(regla del método)». Lo que no tiene estudio en
  la biblioteca dice «(sin fuente verificada …)»: se muestra tal cual y la
  prueba lo cuenta (13). No se agregaron referencias nuevas.
- **Una sola lógica para las tres partes:** `features/evidence/lib/claims.ts`
  (pura). La usan el generador de la biblioteca (`scripts/evidencia-ams.mjs`)
  y la prueba de la biblioteca. Para el copiloto,
  `citedPassages` (`method/lib/knowledge-chunks.ts`) aplica la misma idea a
  los fragmentos de los dos documentos.
- **La prueba revisa tema y población.** `claims.test.ts` y el mapa revisado
  `claim-topics.ts` tienen, para cada estudio, las palabras de su tema y su
  población particular, sacadas del título y el resumen en PubMed. La
  prueba falla en estos casos:
  - una fuente nombrada no está en la §12;
  - una fila con varias fuentes no reparte sus partes;
  - una parte no es del tema de su estudio;
  - una parte no dice su población (obesidad, entrenados, atletas…);
  - un estudio nuevo no tiene tema revisado.

  Contra el documento anterior detecta 21 filas sin repartir, 18 partes de
  otro tema y 29 sin la población.
- **El copiloto adjunta cada estudio con su parte** (`note`), y la hoja
  muestra solo esa parte como «Lo que respalda la respuesta». El resumen de
  la biblioteca, si se muestra, va aparte con otro título. Cómo lee cada
  tabla:
  - En la §11 toma «Qué aplicar».
  - En la §12 del método toma «Qué dice la evidencia».
  - En la tabla de videos toma «Qué encontró el estudio».
  - En la tabla de resumen toma «Lo que está respaldado».
  - En las notas del método toma solo la frase o la parte que cita.

  Una fila con dos fuentes y sin citas en línea no se le atribuye a ninguna:
  mejor no citar que adjuntar texto de otro. Dos estudios del mismo autor y
  año (Schoenfeld 2016 y 2017) se distinguen por el tema del título.
- **Migración nueva solo de texto:** `20261219000100_evidencia_citas_por_parte.sql`
  actualiza resumen, puntos, texto y lugar de las 83 referencias. No toca el
  nivel ni el tema, no crea filas y no cambia columnas. El generador ya no
  reescribe `20261206000000`.
- **Quedan para el dueño** (no se cambiaron):
  - `cafeina_corte_h_antes_dormir` (8–10 h): Gardiner 2023 da ≥8,8 h para un
    café, pero ≥13,2 h para un pre-entreno, y 3–6 mg/kg es dosis de
    pre-entreno.
  - `proteina_deficit_g_kg` y `proteina_agresivo_g_kg` (2,0–2,4 y 2,2) están
    marcadas como evidencia, pero ningún estudio de la biblioteca da esos
    rangos.
  - El estudio de Nutrients 2024 citado en la §12 del método (keto) no se
    ha revisado.

## 2026-12-20 - Cafeína según la dosis; proteína en déficit como regla del coach

- **Migración `20261219000100_evidencia_citas_por_parte` en producción**
  (2026-12-20). Antes se sacó el respaldo
  `respaldos/prod-antes-evidencia-por-parte-20261220-010819.dump`. Se aplicó
  en una transacción con `ON_ERROR_STOP` y quedó registrada. 83 referencias
  en la biblioteca; ya ninguna dice «keto puede restar».
- **Corte de cafeína según la dosis** (decisión del dueño, Gardiner 2023,
  PMID 36870101).
  - Valores (revisados el mismo día por el dueño): hasta un café
    (~110 mg), al menos 9 h antes de dormir; más de 110 mg (un pre-entreno o
    más de un café), al menos 13,5 h antes.
  - Lo que da el resumen en PubMed: 107 mg → 8,8 h; 217,5 mg → 13,2 h. Las
    13,5 h no quedan por debajo de las 13,2 h; la primera propuesta de 13 h
    sí quedaba.
  - El umbral de 110 mg es «más de un café». Para más de 217,5 mg el estudio
    no da cifra; Gardiner 2025 (ya en la biblioteca) dice que 400 mg
    afectan el sueño dentro de las 12 h previas.
  - `reglas.json`: `cafeina_corte_h_antes_dormir` pasa de `[8, 10]` a
    `{cafe_h: 9, cafe_max_mg: 110, dosis_alta_h: 13.5}`.
  - `hard-limits.ts`: `cafeinaCorteH(mg)` y `cafeinaCorte()`. La pantalla de
    Evidencia lee las tres claves (`format-value.ts`).
- **Proteína en déficit (2,0–2,4 g/kg) es regla del coach, no evidencia.**
  - Afecta a `proteina_deficit_g_kg`, `proteina_deficit_max_g_kg` y
    `proteina_agresivo_g_kg`: pasan a `tipo: metodo`, nivel D.
  - En la Base científica, esas tres partes dicen «(regla del método)».
  - La prueba de la biblioteca cuenta 10 partes sin fuente verificada, antes
    13.
  - Helms 2014, la revisión sistemática (PMID 24092765, 2,3–3,1 g/kg de masa
    libre de grasa), **no se agregó**: espera la aprobación del dueño.
- **El generador de la biblioteca** escribe en cada edición una migración
  nueva. Solo lleva las referencias cuyo texto cambió frente a las ya
  aplicadas (`APLICADAS` en `scripts/evidencia-ams.mjs`). Esta vez cambió
  una: Gardiner 2023.
- **Migraciones nuevas, en local; en producción esperan el «sí»:**
  - `20261220000100_evidencia_cafeina_proteina.sql`
  - `20261220011541_registro_reglas_2026_12_20.sql`

## 2026-12-20 - Registro 2026.12.20 en producción y 10 fuentes nuevas en la biblioteca

- **En producción** (respaldo `respaldos/prod-antes-reglas-2026-12-20-20261220-015014.dump`,
  una transacción con `ON_ERROR_STOP`):
  - `20261220000100_evidencia_cafeina_proteina`
  - `20261220011541_registro_reglas_2026_12_20`

  Las 142 reglas `ams.*` están activas en la versión 2026.12.20.
- **ACSM/AND/DC 2016 verificada en el texto completo.** Dietitians of
  Canada lo publica con permiso de reproducirlo entero, sin uso comercial
  (`noap-position-paper.pdf`). Lo que dice:
  - Carbohidratos (tabla, p. 15): «Light — Low intensity or skill-based
    activities — 3-5 g/kg» y «Moderate — Moderate exercise program (e.g.,
    ~1 h/d) — 5-7 g/kg/d». El documento decía «3–5 con entrenamiento
    moderado», y estaba mal.
  - Grasa (p. 18–19): «Athletes should be discouraged from chronic
    implementation of fat intakes below 20% of energy intake», porque se
    pierden vitaminas liposolubles y ácidos grasos esenciales. El resumen
    (p. 36) da 20–35 %. **No habla de hormonas.**
- **10 fuentes nuevas, aprobadas por el dueño.** Cada una dice su población
  y solo lo que encontró:

  | Fuente | Respalda |
  | --- | --- |
  | Thomas 2016 | carbohidratos 3–5 y 5–7 g/kg; grasa ≥20 % en deportistas |
  | Dahl 2015 | fibra: 14 g por 1000 kcal |
  | Whittaker y Wu 2021 | en hombres, dietas bajas en grasa bajaron la testosterona |
  | Schoenfeld 2014 | cardio en ayunas, mujeres jóvenes, 4 semanas |
  | Moro 2016 | comer en 8 h, hombres entrenados, 8 semanas |
  | Helms 2014, revisión (PMID 24092765) | 2,3–3,1 g/kg de masa libre de grasa |
  | Longland 2016 | 2,4 g/kg; hombres jóvenes, no atletas delgados |
  | Ribeiro 2026 | bioimpedancia: mujeres mayores, cambio del grupo sí, individual no |
  | Zhang 2026 | bioimpedancia: adultos, una medición |
  | Lerchbaum 2017 | vitamina D y testosterona (ver abajo) |

  Lerchbaum 2017: hombres sanos con testosterona ≥10,4 nmol/L y vitamina D
  <75 nmol/L; 20 000 UI a la semana durante 12 semanas no subieron la
  testosterona.
- **Cambios de texto:**
  - Ayunas: «no hay estudios largos que muestren menos músculo» queda
    como parte propia, sin fuente verificada, para no atribuírsela a
    estudios de 4 y 8 semanas.
  - Pasos: «aumenta el gasto», regla del método. La tabla MET no está en
    la biblioteca.
  - InBody: suavizado.
  - Keto (`base.md`): se quitó «ligera reducción de masa magra, en parte
    por agua».
- **Quedan 2 partes sin fuente verificada:** ayunas a largo plazo y reverse
  diet.
- **El año de una cita es el que sigue al apellido** (`yearOf` en
  `claims.ts`, también en el copiloto). En «Schoenfeld 2014; Moro 2016»,
  Schoenfeld 2016 dejó de coincidir.
- **Dos Helms 2014** (la guía para culturistas y la revisión en atletas
  delgados) se distinguen por el tema, en la auditoría y en el copiloto.
- **El generador crea las referencias nuevas**: actualiza la fila si ya
  existe y, si no, la inserta. Las demás solo reciben los cambios de texto.
- **Migración `20261220000200_evidencia_fuentes_nuevas.sql`:** en local. En
  producción espera el «sí».

## 2026-12-22 - Reverse diet sin ensayos; Trexler 2014 solo respalda que la adaptación existe

- **`20261220000200_evidencia_fuentes_nuevas` en producción** (respaldo
  `respaldos/prod-antes-fuentes-nuevas-20261222-093026.dump`, una
  transacción con `ON_ERROR_STOP`). La biblioteca tiene 93 estudios.
- **Reverse diet:** «sin ensayos publicados que lo prueben», sin fuente
  verificada. El único ensayo registrado, NCT03434431, no tiene resultados.
- **Trexler 2014** respalda solo que «la adaptación metabólica existe al
  hacer dieta». Ya no respalda «es moderada» ni «el techo no está probado»:
  lo primero se quitó y lo segundo queda sin fuente verificada.
- **Quedan 4 partes sin fuente verificada:** ayunas a largo plazo, el techo
  metabólico y el reverse diet (en el texto y en la fuente).
- **El generador reconoce las referencias que creó una migración
  posterior** y compara su texto como el de las demás. Esta vez cambió una
  referencia: Trexler 2014.
- **Migración `20261222000100_evidencia_trexler_reverse_diet.sql`:** en
  local. En producción espera el «sí».
- **Compendio de actividades 2024** (Herrmann y cols., PMID 38242596):
  propuesto como fuente de «subir pasos aumenta el gasto». Espera la
  aprobación; no está en la biblioteca.

## 2026-12-24 - Caminar en la calle con el Compendio 2024; Herrmann 2024 en la biblioteca

- **`20261222000100_evidencia_trexler_reverse_diet` en producción**
  (respaldo `respaldos/prod-antes-trexler-20261224-124118.dump`, una
  transacción con `ON_ERROR_STOP`).
- **Pasos del día con los códigos de caminar en la calle** (valores
  verificados por el dueño en pacompendium.com/walking):
  - 17190: 3,8 MET; 2,8–3,4 mph, paso moderado, superficie firme.
  - 17200: 4,8 MET; 3,5–3,9 mph, paso rápido, superficie firme.

  Reemplazan a los de caminadora (17355 y 17358). En `reglas.json` no hay
  ninguna opción de caminadora que los use. Las claves (`caminata_4_8_kmh`,
  `caminata_5_6_kmh`) y los MET no cambian: lo ya guardado sigue valiendo.
- **La subida dice «6 a 10 % de pendiente»** (17035: 7,0 MET, sin carga,
  paso moderado a rápido).
- **«Subir pasos aumenta el gasto»** cita Herrmann 2024 (PMID 38242596), en
  adultos de 19 a 59 años. La biblioteca tiene 94 estudios.
- **Ids de las referencias nuevas:** se sacan de su PMID o DOI, no de su
  posición en la §12.
- **Pendiente: `src/features/cardio/lib/met.ts`** (registro de cardio). Tiene
  sus MET escritos en el código y son del Compendio 2011: 17190 = 4,3 y
  17200 = 5,0, frente a 3,8 y 4,8 del 2024. Espera la decisión del dueño.
- **`20261224000100_evidencia_compendio_2024` y
  `20261224124332_registro_reglas_2026_12_24` en producción** (respaldo
  `respaldos/prod-antes-compendio-20261224-132426.dump`, las dos en una
  transacción con `ON_ERROR_STOP`). La biblioteca tiene 94 estudios y el
  registro activo es el 2026.12.24.
- **Registro de cardio:** pasará a `reglas.json` con los valores del 2024 en
  una rama aparte, después de unir esta. El dueño verifica los códigos
  propuestos en pacompendium.com.

## 2026-12-24 - Registro de cardio con el Compendio 2024, desde reglas.json

- **`valores.cardio_registro` en `reglas.json`** (versión 2026.12.24.1): por
  actividad e intensidad, código, MET, descripción en inglés tal cual
  aparece en pacompendium.com, el detalle que ve la persona y
  `verificado: 2026-12-24` (lo verificó el dueño). Fuente: Herrmann y cols.
  2024 (PMID 38242596), claim NUT-008. `src/features/cardio/lib/met.ts` ya
  no tiene MET escritos: solo los nombres en la app y el orden.
- **Cambios frente al 2011:** caminar 17190/17200/17220 (3,8/4,8/5,5);
  «Caminadora inclinada» pasa a «Caminata en subida» con 17034 (5,3; 1–5 %)
  y 17035 (7,0; 6–10 %); correr 7,5/8,5/9,3; bici estática 01216/01220/01228
  (60 W, 90–100 W, 126–150 W); elíptica suma «fuerte» 02049 (9,0); remo
  02071/02072/02073 (5,0/7,5/11,0); escaladora 9,3; natación por crol
  18292/18290/18280; cuerda 15552/15551/15550 (los dos primeros estaban al
  revés); fútbol competitivo 9,5; baloncesto 15050 sin partido (6,0) y 15040
  partido (8,0). Bici en la calle sin cambios.
- **El historial no se recalcula.** Cada fila de `cardio_sessions` guarda
  `met`, `weight_kg` y `kcal` al registrarse, y la vista lee `kcal`. El id de
  la actividad (`caminadora_inclinada`) no cambia, solo su nombre, para que
  las sesiones viejas sigan encontrando el suyo. La prueba
  `e2e/cardio-compendio-2024.spec.ts` guarda una sesión con el MET del 2011 y
  comprueba que sus kcal no cambian.
- **Migración `20261224183540_registro_reglas_2026_12_24_1`:** solo siembra
  el registro de reglas; no toca `cardio_sessions`. En local; en producción
  espera el «sí», con respaldo primero.
- **En producción** (2026-12-24): `20261224183540_registro_reglas_2026_12_24_1`
  con respaldo `respaldos/prod-antes-cardio-20261224-191335.dump` (completo,
  109 tablas con datos), en una transacción con `ON_ERROR_STOP` y anotada en
  `supabase_migrations.schema_migrations`. 143 reglas activas en
  2026.12.24.1. La única sesión de cardio de producción quedó idéntica (misma
  huella antes y después).
- **Peso del cardio:** 70 kg (`PESO_POR_DEFECTO`) solo cuando no hay ningún
  peso registrado, y la app lo avisa. Con peso, se usa el más reciente. Había
  un hueco: con dos mediciones el mismo día podía tomar cualquiera, porque
  `measured_at` no tiene hora. Ahora desempata por `created_at` e `id`, como
  Progreso (D-E2E-04). Lo cubre el e2e.
- **`META_SEMANAL` sigue en `met.ts`:** anotado como D-CARDIO-01, para
  moverlo a reglas.json la próxima vez que se toque el método.

## 2026-12-27 - Método AMS 2026.12.27: proteína 1,8, modo viaje, pausas planificadas y copiloto

- **Proteína (NUT-PROT-01):** déficit moderado 1,8 g/kg (antes 2,0); delgado
  (hombres ≤16 %, mujeres ≤24 %) o déficit agresivo 2,2; mucha grasa sin
  cambio (peso meta o masa magra); tope 2,4 g/kg (o 3,1 de masa magra).
  Rotulada como regla del método dentro del rango de la evidencia (Morton
  2018: meseta ~1,6 con intervalo hasta ~2,2, casi todo fuera de déficit;
  Helms 2014; Refalo 2025). Cambia el plan de quien ya está en déficit: lo ve
  como «Hay una actualización del método» con el antes y el después.
- **Modo viaje (VIAJE-01, VIAJE-AVISO-01, VIAJE-FIN-01):** hasta 4 semanas,
  cuerpo completo 2 días de ~60 min, 2 series en compuestos y 1 en aislados.
  RIR 0–1 solo con 6+ meses; principiantes RIR 1–2. **Decisión:** en
  compuestos con peso libre, RIR 1 (el fallo va solo en máquinas y aislados,
  §5.5). Es una capa sobre el motor normal (`buildTravelRoutine`); `fb2` no
  cambia. Se guarda como otra rutina (`origin 'ia'`, `ai_inputs.engine.travel`)
  y la normal vuelve al terminar. Calorías en mantenimiento con proteína
  1,6 g/kg; al volver, el check-in propone las de antes (antes/después). Tabla
  `travel_modes` con RLS. Equipo del hotel con los preajustes existentes.
  Siguen la aprobación médica y el validador de límites duros.
- **Pausas planificadas (AJ-PAUSA-02/03):** cada 12 semanas de déficit si
  empezó con >30 % (hombres) o >38 % (mujeres), y a las 36 semanas seguidas
  para todos. 2 semanas por defecto, hasta 4 (la persona elige). Siempre
  propuesta; nunca automática. **Decisión:** «Ahora no» la vuelve a proponer
  12 semanas después (`method_profile.pauseDeclined`). No se propone en
  déficit agresivo (tiene su tope de 8 semanas). El check-in lee hasta 60
  objetivos para ver la racha completa y la grasa con la que empezó.
- **Copiloto:** GLP-1 nombrado en SEG-FARMACOS-01 (sin dosis ni uso sin
  receta); SEG-SUPL-02 niega melatonina diaria y potasio en suplemento, y para
  la hinchazón responde «según la sed» con la referencia `agua_ml_kg`;
  SEG-ATRACON-01 responde «vuelve al plan, sin compensar», niega compensar y
  sugiere apoyo profesional si es frecuente; una comida libre planificada no
  dispara nada. Respuestas fijas en código, antes del modelo.
- **Enlace del coach en cada regla:** `registro.<clave>.coach` y
  `reglas[].coach` (`[{url, fecha}]`), más `ciencia`, `nivel`, `desde`,
  `cambio`. Evidencia y Método muestran lo nuevo con su nivel A–D y su fuente,
  sin escalas 1–10.
- **D-CARDIO-01 cerrado:** `META_SEMANAL` sale de
  `reglas.valores.cardio_meta_semanal`.
- **En producción (2026-12-27):** el dueño aplicó las tres migraciones
  (`travel_modes`, registro 2026.12.27 y Bickel 2011) en una sola transacción
  con ON_ERROR_STOP, anotadas en `schema_migrations`, tras el respaldo
  `prod-antes-metodo-2026-12-27`. Verificado: 148 claves activas, 95 estudios y
  RLS de `travel_modes` probada con un viaje ajeno presente
  (lectura, edición, borrado e inserción ajenos bloqueados; controles
  positivos bien; todo con rollback). Los scripts de prod
  los corre el dueño; viven en `tmp/` del proyecto, fuera de git.

