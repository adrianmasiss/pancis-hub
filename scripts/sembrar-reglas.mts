/**
 * Escribe la migración que siembra el registro de reglas en formula_versions
 * desde src/features/method/reglas.json (especificación §2).
 *
 *   node scripts/sembrar-reglas.mts 20261207000200
 *
 * El argumento es el prefijo de fecha de la migración. Cuando cambie
 * reglas.json (nueva versión), se genera una migración NUEVA con otra fecha:
 * las anteriores no se tocan. La prueba rules-registry.test.ts comprueba que
 * la última migración del registro coincide con reglas.json.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  registryMigrationSql,
  type ReglasJson,
} from "../src/features/method/lib/rules-registry.ts";

const stamp = process.argv[2];
if (!/^\d{14}$/.test(stamp ?? "")) {
  console.error("Uso: node scripts/sembrar-reglas.mts AAAAMMDDhhmmss");
  process.exit(1);
}
const root = join(import.meta.dirname, "..");
const reglas = JSON.parse(
  readFileSync(join(root, "src/features/method/reglas.json"), "utf8"),
) as ReglasJson;
const file = join(
  root,
  "supabase/migrations",
  `${stamp}_registro_reglas_${reglas.version.replace(/\./g, "_")}.sql`,
);
writeFileSync(file, registryMigrationSql(reglas));
console.log(`Escrita ${file}`);
