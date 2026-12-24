# 2026-12-19 · Evidencia: cada estudio respalda solo lo que estudió

Rama `entreno-mejoras` (sin unir a main).

## Qué pasó

La hoja de la cita de King 2022 (carbohidratos antes de entrenar) mostraba,
como «Lo que respalda la respuesta», texto de DIETFITS y de un metaanálisis
de dietas cetogénicas. Había dos causas, y se corrigieron las dos:

- **El registro:** las filas con varias fuentes se le daban enteras a cada
  una, y el buscador confundía apellidos (Bell/Campbell, «ensayo del NIH»).
- **El copiloto:** adjuntaba todo estudio de un fragmento sin decir qué
  parte respaldaba, y la hoja mostraba el resumen de la biblioteca.

## Cambios

- `docs/contexto/01-metodo-y-ia/cientifica.md`:
  - 29 filas de la §11 reescritas, cada parte con su cita en línea.
  - En §1–§3: la población de Liu, Lin, ICECAP y DIETFITS, Monteyne con su
    resultado y la frase de grasas separada de la guía de EE. UU.
- `docs/contexto/01-metodo-y-ia/base.md` §12: la fila de keto ya no atribuye
  a Vargas-Molina lo que el metaanálisis no encontró.
- `src/features/evidence/lib/claims.ts`: referencias, pasajes, qué parte
  cita cada estudio y auditoría (pura).
- `src/features/evidence/lib/claim-topics.ts`: el tema y la población de los
  83 estudios, revisados contra PubMed.
- `src/features/evidence/lib/claims.test.ts`: la prueba de la biblioteca.
- `scripts/evidencia-ams.mjs`: usa `claims.ts` y escribe la migración nueva.
- `supabase/migrations/20261219000100_evidencia_citas_por_parte.sql`: solo
  actualiza texto. Aplicada en local; en producción, pendiente del «sí».
- `src/features/method/lib/knowledge-chunks.ts`: `citedPassages`, que lee las
  tablas según su forma y empareja el apellido como palabra entera.
  `knowledge-store.ts` y `toolset.ts` adjuntan cada estudio con su parte.
- `src/mobile/screens/copilot/citation-sheet.tsx`: «Lo que respalda la
  respuesta» muestra solo la parte; el resumen va aparte.
- `npm run metodo`: cambió la huella de los documentos; `reglas.json` no
  cambió.

## Pruebas

- Unitarias: todas en verde. Tipos y lint limpios.
- E2E completa: 58 pasaron y 1 se saltó (Dietly). Paso 8, paso 9 y flujo
  mínimo se repitieron con un build nuevo.
- Captura: «¿Qué encontró el estudio de King 2022…?» → la hoja muestra solo
  lo que encontró King.

## 2026-12-20 (segunda ronda)

- 20261219000100 aplicada en producción. Antes, el respaldo
  `respaldos/prod-antes-evidencia-por-parte-20261220-010819.dump`, con 109
  tablas.
- Cafeína según la dosis (9 h / 13 h, Gardiner 2023) y proteína en déficit
  como regla del coach. `reglas.json` pasa a 2026.12.20.
- Migraciones nuevas, aplicadas en local:
  - `20261220000100_evidencia_cafeina_proteina.sql`
  - `20261220011541_registro_reglas_2026_12_20.sql`
- Pruebas: unitarias 1727, tipos y lint limpios; e2e 58 de 59, con Dietly
  saltada.

## 2026-12-20 (tercera ronda)

- Cafeína: hasta ~110 mg, 9 h; con más, 13,5 h.
- En producción, con el respaldo `prod-antes-reglas-2026-12-20-20261220-015014`:
  - `20261220000100_evidencia_cafeina_proteina`
  - `20261220011541_registro_reglas_2026_12_20`
- ACSM/AND/DC 2016, verificada en el PDF de Dietitians of Canada: el 3–5 g/kg
  es para actividad ligera, no para entrenamiento moderado.
- 10 fuentes nuevas y los cambios de texto aprobados.
- `20261220000200_evidencia_fuentes_nuevas.sql` solo está en local.

## 2026-12-22 (cuarta ronda)

- `20261220000200` en producción, con el respaldo
  `prod-antes-fuentes-nuevas-20261222-093026`. La biblioteca tiene 93
  estudios.
- Reverse diet: «sin ensayos publicados». Trexler 2014 respalda solo que la
  adaptación metabólica existe.
- `20261222000100_evidencia_trexler_reverse_diet.sql` está en local.

## 2026-12-24 (quinta ronda)

- `20261222000100` en producción, con el respaldo
  `prod-antes-trexler-20261224-124118`.
- Pasos con 17190 y 17200 (caminar en la calle); la subida dice 6 a 10 %.
  Herrmann 2024 entra en la biblioteca, que queda con 94 estudios.
- En local: `20261224000100_evidencia_compendio_2024.sql` y
  `20261224124332_registro_reglas_2026_12_24.sql`.

- `20261224000100` y `20261224124332` en producción, con el respaldo
  `prod-antes-compendio-20261224-132426`.

## Pendiente del dueño

- Unir `entreno-mejoras` a main cuando el dueño lo diga.
- Rama aparte: `cardio/lib/met.ts` a `reglas.json` con los MET del 2024, cuando el dueño verifique los códigos.
