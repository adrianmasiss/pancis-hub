# Dataset unificado de ejercicios

Une [hasaneyldrm/exercises-dataset](https://github.com/hasaneyldrm/exercises-dataset)
(1.324 ejercicios, instrucciones en 6 idiomas, GIF) y
[yuhonas/free-exercise-db](https://github.com/yuhonas/free-exercise-db)
(876 ejercicios, nivel/fuerza/mecánica, dos fotos de dominio público).

## Correrlo

```sh
npx tsx scripts/merge.ts                 # o: node scripts/merge.ts (Node 22.6+)
npx tsx scripts/merge.ts --threshold=0.9 # umbral fuzzy (por defecto 0.85)
npx tsx scripts/merge.ts --doubtful=0.7  # desde dónde reportar dudosos (0.75)
npx tsx scripts/merge.ts --download      # copia las fotos de yuhonas a output/media
npx tsx scripts/merge.ts --fetch         # vuelve a bajar los JSON a sources/
```

Sin dependencias. Si `sources/` no tiene los JSON, los baja. Mismo input,
mismo output y mismo orden.

Salida en `output/`:

- `exercises.json`: todos los ejercicios de ambas fuentes, emparejados o no.
- `exercises.schema.json`: su JSON Schema (la salida se valida contra él).
- `match-report.json`: exactos, fuzzy con score, dudosos para revisar y no
  emparejados de cada fuente.

## Cómo empareja

1. **Nombre normalizado**: minúsculas, sin acentos ni puntuación, sinónimos
   (db → dumbbell, pulley → cable, lever → machine, «pull up» → pullup,
   «v. 2» y «(male)» fuera), plurales simples a singular, sin palabras vacías
   («with», «on», «grip»…) y palabras ordenadas. Todo en `scripts/vocab.ts`.
2. **Exacto** por nombre normalizado.
3. **Fuzzy**: el menor entre la similitud por letras (Levenshtein) y la
   similitud por palabras (cada palabra debe tener pareja, con tolerancia a
   un error de tipeo). Así «side push-up» no empareja con «push-up wide».
4. **Equipo como desempate**: nunca empareja equipos de familias distintas.
   «other» o vacío es compatible con cualquiera; Smith y trineo cuentan como
   «machine» porque yuhonas no los distingue.
5. Cada ejercicio entra en un solo par.

## overrides.json

```json
{
  "force": [{ "hasaneyldrm": "0294", "yuhonas": "Dumbbell_Bench_Press" }],
  "block": [{ "hasaneyldrm": "0025", "yuhonas": "Barbell_Bench_Press_-_Medium_Grip" }]
}
```

- `force`: empareja ese par sí o sí (antes que todo lo demás).
- `block`: ese par no se empareja nunca, ni exacto ni fuzzy.

Los ids son los originales de cada fuente (están en `match-report.json`).
Lo usual: revisar `doubtful` del reporte y pasar los buenos a `force`.

## Campos y prioridades

- Español → hasaneyldrm (sólo instrucciones: la fuente no traduce nombres,
  así que `name.es` no se llena).
- level / force / mechanic → yuhonas.
- Músculos → unión de ambas, normalizada (`MUSCLES` en `vocab.ts`). El
  `target` de hasaneyldrm es principal; `secondary_muscles` y `muscle_group`,
  secundarios.
- Instrucciones en inglés → los pasos de hasaneyldrm; si no hay, yuhonas.
- `category`: la de yuhonas (strength, stretching…); en ejercicios sólo de
  hasaneyldrm es su categoría, que es la zona del cuerpo.

## Media y licencias

- **yuhonas**: dominio público (Unlicense). `--download` las copia.
- **hasaneyldrm**: el texto es MIT, pero los GIF y miniaturas son
  **© Gym visual**. Su aviso dice que clonar el repo no da licencia sobre
  ellos. Por eso quedan enlazados al original con `media.attribution`, y
  `--download` no los copia. Para usarlos hay que conseguir la licencia con
  Gym visual (https://gymvisual.com/).
