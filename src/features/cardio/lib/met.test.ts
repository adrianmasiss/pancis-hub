import { describe, expect, it } from "vitest";
import reglas from "@/features/method/reglas.json";
import {
  ACTIVIDADES,
  META_SEMANAL,
  actividad,
  kcalDe,
  nivelDe,
  rankingDeGasto,
} from "./met";

describe("META_SEMANAL (D-CARDIO-01)", () => {
  it("sale de reglas.json, con el mismo valor que tenía en el código (2–3)", () => {
    expect(META_SEMANAL).toEqual(reglas.valores.cardio_meta_semanal);
    expect(META_SEMANAL).toEqual({ min: 2, max: 3 });
  });
});

describe("kcalDe", () => {
  it("MET × kg × horas", () => {
    // Correr a 8,0–8,4 km/h (8,5 MET), 70 kg, 30 min = 297,5 → 298.
    expect(kcalDe(8.5, 70, 30)).toBe(298);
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

  it("toda actividad de reglas.json tiene nombre en la app, y al revés", () => {
    expect(ACTIVIDADES.map((a) => a.id).sort()).toEqual(
      Object.keys(reglas.valores.cardio_registro).sort(),
    );
  });

  it("los ids guardados en cardio_sessions siguen existiendo", () => {
    // Las sesiones viejas buscan su nombre por este id.
    for (const id of [
      "caminar",
      "caminadora_inclinada",
      "correr",
      "bici_estatica",
      "bici",
      "eliptica",
      "remo",
      "escaladora",
      "natacion",
      "cuerda",
      "futbol",
      "baloncesto",
    ])
      expect(actividad(id), id).toBeDefined();
    expect(actividad("caminadora_inclinada")!.label).toBe("Caminata en subida");
  });

  it("cada nivel trae código, MET, descripción y fecha de verificación", () => {
    for (const a of ACTIVIDADES)
      for (const [i, n] of Object.entries(a.niveles)) {
        expect(n.codigo, `${a.id}.${i}`).toMatch(/^\d{5}$/);
        expect(n.met, `${a.id}.${i}`).toBeGreaterThan(0);
        expect(n.descripcion.length, `${a.id}.${i}`).toBeGreaterThan(5);
        expect(n.detalle.length, `${a.id}.${i}`).toBeGreaterThan(0);
        expect(n.verificado, `${a.id}.${i}`).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
  });

  it("los códigos y MET del Compendio 2024 verificados el 2026-12-24", () => {
    const tabla = Object.fromEntries(
      ACTIVIDADES.map((a) => [
        a.id,
        Object.fromEntries(
          Object.entries(a.niveles).map(([i, n]) => [i, [n.codigo, n.met]]),
        ),
      ]),
    );
    expect(tabla).toEqual({
      caminar: {
        suave: ["17190", 3.8],
        moderada: ["17200", 4.8],
        fuerte: ["17220", 5.5],
      },
      caminadora_inclinada: { suave: ["17034", 5.3], moderada: ["17035", 7] },
      correr: {
        suave: ["12020", 7.5],
        moderada: ["12030", 8.5],
        fuerte: ["12050", 9.3],
      },
      bici_estatica: {
        suave: ["01216", 5],
        moderada: ["01220", 6],
        fuerte: ["01228", 8],
      },
      bici: {
        suave: ["01020", 6.8],
        moderada: ["01030", 8],
        fuerte: ["01040", 10],
      },
      eliptica: { moderada: ["02048", 5], fuerte: ["02049", 9] },
      remo: {
        suave: ["02071", 5],
        moderada: ["02072", 7.5],
        fuerte: ["02073", 11],
      },
      escaladora: { moderada: ["02065", 9.3] },
      natacion: {
        suave: ["18292", 5.8],
        moderada: ["18290", 8],
        fuerte: ["18280", 10.5],
      },
      cuerda: {
        suave: ["15552", 8.3],
        moderada: ["15551", 11.8],
        fuerte: ["15550", 12.3],
      },
      futbol: { moderada: ["15610", 7], fuerte: ["15605", 9.5] },
      baloncesto: { moderada: ["15050", 6], fuerte: ["15040", 8] },
    });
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
    const escaladora = actividad("escaladora")!;
    expect(nivelDe(escaladora, "suave")[0]).toBe("moderada");
    const subida = actividad("caminadora_inclinada")!;
    expect(nivelDe(subida, "fuerte")[0]).toBe("moderada");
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
