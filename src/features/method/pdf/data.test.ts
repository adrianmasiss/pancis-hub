import { describe, expect, it } from "vitest";
import { equivalences, methodFoodFor } from "./data";

describe("methodFoodFor", () => {
  it("reconoce alimentos de la biblioteca por nombre", () => {
    expect(methodFoodFor("x", "Arroz blanco", 130)?.slug).toBe("arroz");
    expect(methodFoodFor("x", "Pechuga de pollo", 165)?.slug).toBe("pollo");
    expect(methodFoodFor("x", "Atun en agua", 116)?.slug).toBe("atun");
  });
  it("no confunde crudo con cocido", () => {
    expect(methodFoodFor("x", "Arroz blanco crudo", 360)).toBeNull();
  });
  it("sin parecido no adivina", () => {
    expect(methodFoodFor("x", "Brocoli", 35)).toBeNull();
  });
});

describe("equivalences", () => {
  it("mantiene el macro principal del papel", () => {
    const eq = equivalences({
      meals: [
        {
          name: "",
          moment: "almuerzo",
          items: [{ slug: "arroz", grams: 150 }],
        },
      ],
    });
    const carbs = eq.find((e) => e.role === "Carbohidratos")!;
    expect(carbs.options[0]).toEqual({
      name: "Arroz blanco cocido",
      grams: 150,
    });
    expect(carbs.options.length).toBeGreaterThan(2);
  });
});
