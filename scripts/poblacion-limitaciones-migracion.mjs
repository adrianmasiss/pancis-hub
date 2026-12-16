/**
 * Escribe la migración que llena `research_sources.population` y
 * `limitations` desde scripts/datos/poblacion-limitaciones.json (paso 8,
 * decisión del dueño: solo lo que diga el resumen o el artículo; si no, sigue
 * «no registrada»). Solo llena lo vacío: nunca pisa un valor existente.
 *
 *   node scripts/poblacion-limitaciones-migracion.mjs AAAAMMDDHHMMSS
 */
import { readFileSync, writeFileSync } from "node:fs";

const stamp = process.argv[2];
if (!/^\d{14}$/.test(stamp ?? ""))
  throw new Error("Falta el stamp AAAAMMDDHHMMSS");
const { estudios } = JSON.parse(
  readFileSync("scripts/datos/poblacion-limitaciones.json", "utf8"),
);
const q = (s) => (s === null ? "null" : `'${s.replace(/'/g, "''")}'`);
const filas = Object.entries(estudios)
  .filter(([, e]) => e.poblacion || e.limitaciones)
  .map(
    ([id, e]) => `  ('${id}'::uuid, ${q(e.poblacion)}, ${q(e.limitaciones)})`,
  );
const sql = `-- GENERADO por scripts/poblacion-limitaciones-migracion.mjs desde
-- scripts/datos/poblacion-limitaciones.json. Población y limitaciones de los
-- estudios, tomadas solo del resumen del artículo (Europe PMC o Crossref).
-- Solo llena lo vacío; lo que el resumen no dice sigue sin registrar.
-- Solo datos: no cambia columnas.

update public.research_sources r
set population = coalesce(r.population, v.population),
    limitations = coalesce(r.limitations, v.limitations)
from (values
${filas.join(",\n")}
) as v(id, population, limitations)
where r.id = v.id;
`;
writeFileSync(`supabase/migrations/${stamp}_poblacion_limitaciones.sql`, sql);
console.log(`${filas.length} estudios en ${stamp}_poblacion_limitaciones.sql`);
