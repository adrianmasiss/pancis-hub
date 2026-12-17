import { describe, expect, it } from "vitest";
import reglas from "@/features/method/reglas.json";
import { RULE_LABELS, ruleLabel } from "./rule-labels";

describe("nombres de las reglas (paso 8)", () => {
  it("toda clave de reglas.json tiene nombre legible", () => {
    const sin = Object.keys(reglas.valores).filter((k) => !RULE_LABELS[k]);
    expect(sin).toEqual([]);
  });

  it("no hay nombres de reglas que ya no existen", () => {
    const sobran = Object.keys(RULE_LABELS).filter(
      (k) => !(k in reglas.valores),
    );
    expect(sobran).toEqual([]);
  });

  it("acepta la clave del registro con el prefijo ams.", () => {
    expect(ruleLabel("ams.sodio_max_mg_dia_hipertension")?.label).toBe(
      "Sodio máximo con presión alta",
    );
  });

  it("los pesos de selección de ejercicios (mezclan las escalas 1–10) no se muestran", () => {
    expect(ruleLabel("ams.seleccion_ejercicio")?.hidden).toBe(true);
    const ocultas = Object.entries(RULE_LABELS).filter(([, v]) => v.hidden);
    // Más los umbrales de las fichas (D-P9-08), también sobre escalas 1–10.
    expect(ocultas.map(([k]) => k)).toEqual([
      "seleccion_ejercicio",
      "valoracion_ejercicio",
    ]);
  });

  it("ningún nombre trae números (las cifras viven en reglas.json)", () => {
    const conNumero = Object.values(RULE_LABELS).filter((v) =>
      /\d/.test(v.label.replace(/1–10/, "")),
    );
    expect(conNumero).toEqual([]);
  });
});
