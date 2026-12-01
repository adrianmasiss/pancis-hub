import { describe, expect, it } from "vitest";
import { ACTIVIDADES, actividad, kcalDe, nivelDe, rankingDeGasto } from "./met";

describe("kcalDe", () => {
  it("MET × kg × horas", () => {
    // Correr a 8 km/h (8,3 MET), 70 kg, 30 min = 290,5 → 291.
    expect(kcalDe(8.3, 70, 30)).toBe(291);
    expect(kcalDe(1, 60, 60)).toBe(60);
  });
});

describe("catálogo", () => {
  it("ids únicos y al menos un nivel por actividad", () => {
    const ids = ACTIVIDADES.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const a of ACTIVIDADES)
      expect(Object.keys(a.niveles).length).toBeGreaterThan(0);
  });

  it("dentro de una actividad, más intensidad es más MET", () => {
    for (const a of ACTIVIDADES) {
      const mets = (["suave", "moderada", "fuerte"] as const)
        .map((i) => a.niveles[i]?.met)
        .filter((m): m is number => m !== undefined);
      expect([...mets].sort((x, y) => x - y)).toEqual(mets);
    }
  });
});

describe("nivelDe", () => {
  it("sin la intensidad pedida, usa la más cercana", () => {
    const eliptica = actividad("eliptica")!;
    expect(nivelDe(eliptica, "suave")[0]).toBe("moderada");
    const inclinada = actividad("caminadora_inclinada")!;
    expect(nivelDe(inclinada, "fuerte")[0]).toBe("moderada");
  });
});

describe("rankingDeGasto", () => {
  it("ordena de mayor a menor gasto", () => {
    const r = rankingDeGasto(80);
    expect(r[0]!.kcal).toBeGreaterThanOrEqual(r.at(-1)!.kcal);
    expect(r[0]!.id).toBe("cuerda");
    expect(r).toHaveLength(ACTIVIDADES.length);
  });
});
