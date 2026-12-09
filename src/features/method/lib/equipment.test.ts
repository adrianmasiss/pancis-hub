import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  coarseEquipment,
  EQUIPMENT_PRESETS,
  inventoryFromLegacy,
  presetItems,
} from "./equipment";

/** El catálogo sembrado en la migración del paso 2 (la fuente de los ids). */
function seededCatalog() {
  const dir = join(process.cwd(), "supabase/migrations");
  const file = readdirSync(dir).find((f) =>
    f.endsWith("_perfil_planes_inventario.sql"),
  )!;
  const sql = readFileSync(join(dir, file), "utf8");
  return [
    ...sql.matchAll(/\('([a-z0-9_]+)', '([a-z_]+)', '[^']+', \d+, \d+\)/g),
  ].map((m) => ({ id: m[1]!, group_id: m[2]! }));
}

describe("inventario de equipo (§3.4)", () => {
  const catalog = seededCatalog();

  it("lee los 73 equipos de la migración", () => {
    expect(catalog.length).toBe(73);
  });

  it("cada preajuste usa solo ids del catálogo y no queda vacío", () => {
    for (const p of EQUIPMENT_PRESETS) {
      const items = presetItems(p.id, catalog);
      expect(items.length).toBeGreaterThan(0);
      for (const id of items) expect(catalog.map((c) => c.id)).toContain(id);
    }
  });

  it("los preajustes van de más a menos equipo", () => {
    const n = EQUIPMENT_PRESETS.map((p) => presetItems(p.id, catalog).length);
    expect([...n].sort((a, b) => b - a)).toEqual(n);
  });

  it("«Gimnasio en casa» trae exactamente los seis que pidió el dueño", () => {
    expect(presetItems("gimnasio_casa", catalog).sort()).toEqual([
      "banco_ajustable",
      "barra_dominadas",
      "barra_olimpica",
      "discos",
      "mancuernas",
      "rack_sentadilla",
    ]);
    expect(
      coarseEquipment(
        [{ items: presetItems("gimnasio_casa", catalog) }],
        catalog,
      ),
    ).toEqual(expect.arrayContaining(["mancuernas", "barra"]));
  });

  it("la respuesta vieja precarga el preajuste equivalente, marcado", () => {
    const inv = inventoryFromLegacy("basico", catalog)!;
    expect(inv).toMatchObject({
      location: "gimnasio",
      preset: "gimnasio_basico",
      derived: true,
    });
    expect(inventoryFromLegacy("casa", catalog)!.preset).toBe(
      "peso_corporal_bandas",
    );
    expect(inventoryFromLegacy(undefined, catalog)).toBeNull();
  });

  it("puente al generador de hoy", () => {
    expect(
      coarseEquipment(
        [{ items: presetItems("gimnasio_completo", catalog) }],
        catalog,
      ),
    ).toEqual(["gimnasio"]);
    expect(
      coarseEquipment(
        [{ items: presetItems("casa_mancuernas", catalog) }],
        catalog,
      ),
    ).toEqual(["mancuernas", "bandas"]);
    expect(coarseEquipment([{ items: [] }], catalog)).toEqual([]);
  });
});
