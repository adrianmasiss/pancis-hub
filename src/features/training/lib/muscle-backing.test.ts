import { describe, expect, it } from "vitest";
import { muscleBacking } from "./muscle-backing";

describe("músculos y respaldo de un ejercicio (paso 8)", () => {
  const backing = muscleBacking({
    muscles_v2: { soleo: 1, gemelo: 0.25 },
    tag_confidence: "A",
    tag_sources: ["kinoshita2023", "no_existe"],
    tag_notes: "Rodilla flexionada: trabaja sobre todo el sóleo.",
    // Lo que nunca debe salir en la ficha.
    stability_v2: 8,
    technical_demand_v2: 3,
  } as Parameters<typeof muscleBacking>[0]);

  it("rol por conteo fraccional, con el nombre del catálogo", () => {
    expect(backing?.muscles).toEqual([
      { id: "soleo", name: "Sóleo", role: "directo" },
      { id: "gemelo", name: "Gemelo (gastrocnemio)", role: "menor" },
    ]);
  });

  it("solo cita referencias que existen, con su enlace verificado", () => {
    expect(backing?.references.map((r) => r.key)).toEqual(["kinoshita2023"]);
    expect(backing?.references[0]!.url).toBe(
      "https://doi.org/10.3389/fphys.2023.1272106",
    );
  });

  it("sin DOI ni PMID verificado no inventa enlace", () => {
    // Crossref solo tiene un resumen de congreso con ese título en otra
    // revista: no coincide con la cita (Phys Ther), queda sin enlace.
    const b = muscleBacking({
      muscles_v2: { recto_abdominal: 1 },
      tag_sources: ["escamilla2006"],
    });
    expect(b?.references[0]!.url).toBeNull();
  });

  it("con PMID en la referencia, enlaza a PubMed", () => {
    const b = muscleBacking({
      muscles_v2: { triceps: 1 },
      tag_sources: ["maeo2023"],
    });
    expect(b?.references[0]!.url).toBe(
      "https://pubmed.ncbi.nlm.nih.gov/35819335/",
    );
  });

  it("no expone las escalas internas", () => {
    expect(JSON.stringify(backing)).not.toMatch(
      /stability|technical|fatigue|joint_load/,
    );
  });

  it("sin músculos etiquetados no hay ficha de respaldo", () => {
    expect(muscleBacking({ muscles_v2: null })).toBeNull();
  });
});
