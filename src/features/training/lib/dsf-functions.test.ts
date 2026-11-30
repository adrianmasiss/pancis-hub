import { describe, expect, it } from "vitest";
import {
  DSF_FUNCTIONS,
  FUNCIONES_POR_MUSCULO,
  describeDsf,
  fitsPrimaryMuscle,
  isDsfFunction,
} from "./dsf-functions";

describe("dsf-functions", () => {
  it("los ids no se repiten y todo lo permitido existe", () => {
    const ids = DSF_FUNCTIONS.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const lista of Object.values(FUNCIONES_POR_MUSCULO))
      for (const f of lista) expect(isDsfFunction(f)).toBe(true);
  });

  it("marca como dudoso lo que no cuadra con el músculo", () => {
    expect(fitsPrimaryMuscle("braquial", "biceps")).toBe(true);
    expect(fitsPrimaryMuscle("deltoide_medio", "biceps")).toBe(false);
    expect(fitsPrimaryMuscle("no_fuerza", "biceps")).toBe(true);
  });

  it("describe la función para la ficha", () => {
    expect(
      describeDsf({
        dsfFunction: "deltoide_medio",
        dsfSecondary: ["trapecio"],
        dsfKind: "aislado",
        dsfProfile: "acortado",
      }),
    ).toEqual({
      funcion: "Deltoide medio",
      tambien: ["Trapecio"],
      detalle: "Aislado · más duro contraído",
    });
    expect(describeDsf({ dsfFunction: "no_fuerza" })).toBeNull();
    expect(describeDsf({ dsfFunction: null })).toBeNull();
  });
});
