import { describe, expect, it } from "vitest";
import { alcoholAdjustment, extraActivityAdjustment } from "./day-adjustments";

const DIA = { calories: 2000, proteinG: 150, carbohydrateG: 210, fatG: 60 };

describe("§4.6 · día con deporte extra", () => {
  it("cuenta el 50–75 % del gasto del Compendio, casi todo en carbohidratos", () => {
    // Fútbol casual: 7 MET × 80 kg × 1 h = 560 kcal → 280–420
    const a = extraActivityAdjustment({
      weightKg: 80,
      met: "futbol_casual",
      minutes: 60,
    })!;
    expect(a.estimatedKcal).toBe(560);
    expect(a.extraKcal).toEqual({ min: 280, max: 420 });
    expect(a.extraCarbsG).toEqual({ min: 70, max: 105 });
    expect(a.text).toMatch(/snack extra/);
  });
  it("del reloj, el 50–75 % de lo que marca", () => {
    const a = extraActivityAdjustment({ weightKg: 80, watchKcal: 600 })!;
    expect(a.extraKcal).toEqual({ min: 300, max: 450 });
  });
  it("sin datos no inventa nada", () => {
    expect(extraActivityAdjustment({ weightKg: 80 })).toBeNull();
  });
});

describe("§4.6 · alcohol a 7 kcal/g", () => {
  it("se descuenta de carbos y grasa, nunca de la proteína", () => {
    const r = alcoholAdjustment(DIA, 28); // 2 cervezas ≈ 28 g → 196 kcal
    expect(r.alcoholKcal).toBe(196);
    expect(r.targets.proteinG).toBe(150);
    expect(r.targets.calories).toBe(2000);
    const removed =
      (DIA.carbohydrateG - r.targets.carbohydrateG) * 4 +
      (DIA.fatG - r.targets.fatG) * 9;
    expect(Math.abs(removed - 196)).toBeLessThanOrEqual(9);
    expect(r.exceeds).toBe(false);
  });
  it("la grasa no baja del 20 % de las calorías", () => {
    const r = alcoholAdjustment({ ...DIA, fatG: 45 }, 40); // grasa ya en ~20 %
    expect(r.targets.fatG * 9).toBeGreaterThanOrEqual(2000 * 0.2 - 9);
  });
  it("si no cabe, lo dice", () => {
    const r = alcoholAdjustment({ ...DIA, carbohydrateG: 20, fatG: 45 }, 60);
    expect(r.exceeds).toBe(true);
  });
});
