import { describe, expect, it } from "vitest";
import { householdPortion } from "./household-portion";

describe("householdPortion (modo sin números)", () => {
  it("usa la medida casera del alimento", () => {
    expect(householdPortion(244, null, [{ label: "1 taza", grams: 244 }])).toBe(
      "≈ 1 taza",
    );
    expect(householdPortion(366, null, [{ label: "1 taza", grams: 244 }])).toBe(
      "≈ 1½ tazas",
    );
    expect(householdPortion(38, null, [{ label: "½ taza", grams: 76 }])).toBe(
      "≈ ¼ taza",
    );
    expect(
      householdPortion(184, null, [{ label: "1 unidad pequeña", grams: 92 }]),
    ).toBe("≈ 2 unidades pequeñas");
  });

  it("ignora pesos y envases", () => {
    expect(
      householdPortion(85, null, [
        { label: "3 onzas", grams: 85 },
        { label: "1 envase (250 g)", grams: 250 },
      ]),
    ).toBeNull();
  });

  it("prefiere la equivalencia del plan si no habla de gramos", () => {
    expect(householdPortion(150, "1 pechuga pequeña", [])).toBe(
      "1 pechuga pequeña",
    );
    expect(
      householdPortion(150, "150 g", [
        { label: "1 pechuga pequeña", grams: 150 },
      ]),
    ).toBe("≈ 1 pechuga pequeña");
  });

  it("sin medida conocida, null (no inventa)", () => {
    expect(householdPortion(120, null, [])).toBeNull();
    expect(
      householdPortion(5000, null, [{ label: "1 taza", grams: 244 }]),
    ).toBeNull();
  });
});
