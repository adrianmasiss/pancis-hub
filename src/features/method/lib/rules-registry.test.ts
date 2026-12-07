import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import reglas from "../reglas.json";
import {
  KEPT_V1,
  REGISTRY_PREFIX,
  REPLACED_V1,
  activeFormulaKey,
  buildRegistryRows,
  payloadFromMigration,
  registryMigrationSql,
  type ReglasJson,
} from "./rules-registry";

const R = reglas as unknown as ReglasJson;
const migrations = join(process.cwd(), "supabase/migrations");

/** La migración del registro para la versión vigente de reglas.json. */
function currentMigration(): { file: string; sql: string } {
  const suffix = `_registro_reglas_${R.version.replace(/\./g, "_")}.sql`;
  const file = readdirSync(migrations)
    .filter((f) => f.endsWith(suffix))
    .sort()
    .at(-1);
  if (!file)
    throw new Error(
      `No hay migración del registro para reglas.json ${R.version}: corre «node scripts/sembrar-reglas.mts <fecha>».`,
    );
  return { file, sql: readFileSync(join(migrations, file), "utf8") };
}

describe("registro de reglas (especificación §2)", () => {
  it("cada valor de reglas.json tiene su registro (unidad, nivel, tipo, fuente)", () => {
    expect(Object.keys(R.registro).sort()).toEqual(
      Object.keys(R.valores).sort(),
    );
    for (const [k, m] of Object.entries(R.registro)) {
      expect(["A", "B", "C", "D"], k).toContain(m.nivel);
      expect(["metodo", "evidencia", "producto", "adaptacion"], k).toContain(
        m.tipo,
      );
      expect(m.fuente.length, k).toBeGreaterThan(5);
      expect(m.unidad.length, k).toBeGreaterThan(0);
    }
  });

  it("lo sembrado en la migración coincide con reglas.json", () => {
    const { sql } = currentMigration();
    expect(payloadFromMigration(sql)).toEqual(buildRegistryRows(R));
  });

  it("la migración es exactamente la que genera el script (nadie la editó a mano)", () => {
    expect(currentMigration().sql).toBe(registryMigrationSql(R));
  });

  it("toda fila lleva kb_version y clave con prefijo", () => {
    for (const row of buildRegistryRows(R)) {
      expect(row.kb_version).toBe(R.version);
      expect(row.key.startsWith(REGISTRY_PREFIX)).toBe(true);
    }
  });

  it("las v1 reemplazadas apuntan a valores que existen; las conservadas no se tocan", () => {
    for (const [old, target] of Object.entries(REPLACED_V1)) {
      expect(R.valores, `${old} → ${target}`).toHaveProperty(target);
      expect(activeFormulaKey(old)).toBe(`${REGISTRY_PREFIX}${target}`);
    }
    for (const key of KEPT_V1) expect(activeFormulaKey(key)).toBe(key);
  });

  it("ya no existe proteina_delgado_grasa_pct (decisión 9 del 2026-12-07)", () => {
    expect(R.valores).not.toHaveProperty("proteina_delgado_grasa_pct");
  });
});
