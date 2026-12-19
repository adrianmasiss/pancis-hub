import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { EQUIPMENT_ART } from "./art.generated";
import { artForCatalogEquipment } from "./equipment-art";

/* El catálogo de equipo del método: un id por pieza. */
const ids = readFileSync(
  join(
    process.cwd(),
    "docs/contexto/02-biblioteca-ejercicios/catalogo_equipo.csv",
  ),
  "utf8",
)
  .trim()
  .split("\n")
  .slice(1)
  .map((l) => l.split(",")[0]);

describe("ilustraciones del equipo", () => {
  it("hay una por cada pieza del catálogo, y ninguna de más", () => {
    expect(ids).toHaveLength(73);
    expect(Object.keys(EQUIPMENT_ART).sort()).toEqual([...ids].sort());
  });

  it("cada una tiene nombre en español y nada de texto dentro del dibujo", () => {
    for (const [id, art] of Object.entries(EQUIPMENT_ART)) {
      expect(art.label.trim(), id).not.toBe("");
      expect(art.body, id).not.toMatch(/<text|<image|href=/);
    }
  });

  it("el equipo grueso de una ficha solo se dibuja cuando no hay duda", () => {
    expect(artForCatalogEquipment("barra")).toBe("barra_olimpica");
    expect(artForCatalogEquipment("maquina")).toBeNull();
    expect(artForCatalogEquipment("balon")).toBeNull();
    expect(artForCatalogEquipment(null)).toBeNull();
    for (const v of ["barra", "mancuernas", "kettlebell", "banda", "polea"])
      expect(EQUIPMENT_ART[artForCatalogEquipment(v)!], v).toBeDefined();
  });
});
