# Función del Método DSF en cada ejercicio (2026-11-29)

## Qué
- `src/features/training/lib/dsf-functions.ts`: lista cerrada de 30 funciones
  (subdivisión o acción muscular) sacada del glosario y de «Por grupo muscular»
  del documento; las `complemento: true` no tienen receta en el documento.
  Además tipo (compuesto/aislado) y perfil (estirado/medio/acortado).
- Migración `20261129000000` (columnas `dsf_function`, `dsf_secondary`,
  `dsf_kind`, `dsf_profile`) y `20261129000001` (datos, generada).
- `scripts/clasificar-ejercicios.mts` (`npm run clasificar:ejercicios`):
  Gemini lite por lotes con la lista cerrada + REGLAS por nombre que ganan a
  la IA + `datos/funciones-dsf-correcciones.json` que gana a todo. Cache en
  `datos/funciones-dsf.json`, revisión en `datos/funciones-dsf-revision.tsv`.
- Sustitutos (`session-substitutes.ts`): con función en los dos, parecido =
  70 % función + 30 % músculos; desempata el perfil; excluye `no_fuerza`.
  La IA de «Cambiar ejercicio» recibe función y perfil.
- Análisis de rutina (`dsfFindings`): misma función y perfil el mismo día
  (alta), >2 del mismo grupo por día (mejora), subdivisiones sin cubrir en la
  semana contando secundarias (opcional).
- Generación: candidatos con función/perfil, sin `no_fuerza`, regla nueva en
  el prompt; los hallazgos «alta» disparan el reintento.
- Ficha (escritorio y móvil): «Función en el Método DSF».

## Trampas
- La IA lite ponía el curl martillo en bíceps y estiramientos como fuerza:
  por eso las REGLAS. Ojo con el orden (primera que coincide manda).
- Una llamada sin timeout colgó el script en el lote 29: ahora 90 s.
- `tsconfig`: `allowImportingTsExtensions` para que el .mts importe el .ts.

## Pendiente
- Migraciones NO aplicadas en producción ni commit hechos.
- Pocas opciones con foto en: cuádriceps aislado (3), aductores (3), sóleo (3),
  abducción (4), braquial (6), braquiorradial (6), pecho superior (9). Faltan
  del documento: bayesian curl, katana, sentadilla péndulo.
- Perfiles con algo de ruido de la IA (prensa «medio» vs «estirado").

## Segunda parte: ejercicios del método (migración 20261129000002)
Curados 116–123 con ficha completa y función DSF (fijada también en
`funciones-dsf-correcciones.json`): curl bayesiano, extensión katana,
sentadilla péndulo, pushdown cruzado, aperturas inversas con poleas cruzadas,
elevación lateral en máquina, talones sentado y de pie en máquina. Sin foto
(la generación los ofrece igual por tener `resistance_profile`). Enlazados en
`exercise-hints.ts` a las plantillas. Imágenes: wger no tiene de bayesian,
katana ni pushdown cruzado; las de wger son subidas por usuarios y algunas
están copiadas de sitios comerciales (1654 de fitnessvolt), así que no se
usaron sin verificar.
