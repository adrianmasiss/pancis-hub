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

## Pendiente del dueño

- El «sí» a la migración en producción, con respaldo antes.
- La regla de cafeína de 8–10 h, frente a Gardiner 2023, que da ≥13,2 h para
  un pre-entreno.
- La proteína en déficit (2,0–2,4 g/kg): ningún estudio de la biblioteca da
  ese rango.
- Si se revisa el estudio de Nutrients 2024 (keto) citado en el método.
