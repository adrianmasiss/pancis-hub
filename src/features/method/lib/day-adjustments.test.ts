import { describe, expect, it } from "vitest";
import {
  alcoholAdjustment,
  alcoholGrams,
  applyDayAdjustment,
  extraActivityAdjustment,
} from "./day-adjustments";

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

describe("§4.6 · metas del día en Hoy", () => {
  it("sin ajuste, las metas no cambian", () => {
    const r = applyDayAdjustment({ ...DIA, fiberG: 30 }, null, 80);
    expect(r.targets).toEqual({ ...DIA, fiberG: 30 });
    expect(r.changes).toEqual([]);
  });
  it("deporte extra: suma el punto medio del 50–75 % en carbohidratos", () => {
    const r = applyDayAdjustment(
      DIA,
      { extraMet: "futbol_casual", extraMinutes: 60 },
      80,
    );
    // 280–420 → 350 kcal → +88 g
    expect(r.targets.calories).toBe(2350);
    expect(r.targets.carbohydrateG).toBe(DIA.carbohydrateG + 88);
    expect(r.targets.proteinG).toBe(DIA.proteinG);
    expect(r.changes.map((c) => c.key)).toEqual(["calories", "carbohydrateG"]);
  });
  it("alcohol: baja la comida del día lo que usa el alcohol, nunca la proteína", () => {
    const r = applyDayAdjustment(DIA, { alcoholG: 28 }, 80);
    expect(r.targets.proteinG).toBe(DIA.proteinG);
    expect(r.targets.calories).toBeLessThan(DIA.calories);
    expect(DIA.calories - r.targets.calories).toBeGreaterThan(180);
    expect(r.notes.join(" ")).toMatch(/7 kcal\/g/);
  });
  it("los dos a la vez", () => {
    const r = applyDayAdjustment(
      DIA,
      { extraWatchKcal: 600, alcoholG: 14 },
      80,
    );
    expect(r.extra?.extraKcal).toEqual({ min: 300, max: 450 });
    expect(r.alcohol?.alcoholKcal).toBe(98);
  });
  it("sin peso, la actividad no se estima y lo dice", () => {
    const r = applyDayAdjustment(
      DIA,
      { extraMet: "padel", extraMinutes: 60 },
      null,
    );
    expect(r.changes).toEqual([]);
    expect(r.notes.join(" ")).toMatch(/Sin un peso registrado/);
  });
  it("gramos de alcohol de una bebida", () => {
    // Una lata de 355 ml al 4,5 %: ~12,6 g.
    expect(alcoholGrams(355, 4.5)).toBe(12.6);
    expect(alcoholGrams(150, 12, 2)).toBe(28.4);
  });
});
