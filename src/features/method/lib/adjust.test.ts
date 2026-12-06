import { describe, expect, it } from "vitest";
import {
  applyKcalDelta,
  loadsDownTwoWeeks,
  weeklyAdjustment,
  weeklyAverage,
  type WeeklyInput,
} from "./adjust";

const BASE: WeeklyInput = {
  phase: "deficit_moderado",
  weekNumber: 4,
  weightKg: 66,
  avgCurrent: 65.6,
  avgPrevious: 66,
  adherence: 0.9,
  extraStepsActive: false,
  loadsDown2Weeks: false,
  sleepAvg: 7.5,
  lowEnergy: false,
  fastLossSustained: false,
  bodyFatPct: 16,
};

describe("motor de ajustes (Guía §8.2)", () => {
  it("semana 1: no se ajusta", () => {
    expect(weeklyAdjustment({ ...BASE, weekNumber: 1 }).rule).toBe(
      "AJ-SEM1-01",
    );
  });
  it("ritmo bueno: nada", () => {
    const a = weeklyAdjustment(BASE);
    expect(a.action).toBe("ninguna");
    expect(a.rateKg).toBeCloseTo(0.4);
  });
  it("muy rápido (> 1 % del peso) desde la semana 3: +150 en carbos", () => {
    const a = weeklyAdjustment({ ...BASE, avgCurrent: 65.1 });
    expect(a).toMatchObject({
      action: "subir_kcal",
      kcalDelta: 150,
      macro: "carbohidratos",
    });
    expect(
      weeklyAdjustment({ ...BASE, avgCurrent: 65.1, weekNumber: 2 }).action,
    ).toBe("ninguna");
  });
  it("lento con mala adherencia: revisar antes de tocar calorías", () => {
    const a = weeklyAdjustment({ ...BASE, avgCurrent: 65.9, adherence: 0.7 });
    expect(a.action).toBe("revisar_adherencia");
  });
  it("lento: primero pasos, después −150 de los carbos (la grasa no baja de 20 %)", () => {
    expect(weeklyAdjustment({ ...BASE, avgCurrent: 65.9 })).toMatchObject({
      action: "subir_gasto",
      stepsDelta: 2500,
    });
    expect(
      weeklyAdjustment({ ...BASE, avgCurrent: 65.9, extraStepsActive: true }),
    ).toMatchObject({
      action: "bajar_kcal",
      kcalDelta: -150,
      macro: "carbohidratos",
    });
  });
  it("lento sin llegar a la meta de pasos: primero la meta", () => {
    expect(
      weeklyAdjustment({
        ...BASE,
        avgCurrent: 65.9,
        stepsAvg: 7000,
        stepsGoal: 10000,
      }),
    ).toMatchObject({
      action: "revisar_adherencia",
      rule: "AJ-LENTO-PASOS-01",
    });
  });
  it("cargas bajando: quitar intervalos", () => {
    expect(weeklyAdjustment({ ...BASE, loadsDown2Weeks: true }).action).toBe(
      "quitar_intervalos",
    );
  });
  it("al 12 % en déficit propone reverse diet", () => {
    expect(weeklyAdjustment({ ...BASE, bodyFatPct: 12 })).toMatchObject({
      action: "transicion",
      transitionTo: "reverse_diet",
    });
  });
  it("crecimiento al 15 % propone un bloque de déficit", () => {
    expect(
      weeklyAdjustment({ ...BASE, phase: "crecimiento_limpio", bodyFatPct: 15 })
        .transitionTo,
    ).toBe("deficit_moderado");
  });
  it("reverse diet con el peso estable: siguiente escalón", () => {
    expect(
      weeklyAdjustment({ ...BASE, phase: "reverse_diet", avgCurrent: 66 }),
    ).toMatchObject({ action: "subir_kcal", kcalDelta: 150 });
  });
  it("las alarmas salen siempre", () => {
    const a = weeklyAdjustment({ ...BASE, sleepAvg: 6, lowEnergy: true });
    expect(a.alarms).toHaveLength(2);
  });
  it("sin pesos: lo pide", () => {
    expect(weeklyAdjustment({ ...BASE, avgCurrent: null }).action).toBe(
      "sin_datos",
    );
  });
});

describe("ayudas", () => {
  it("aplica el cambio al macro que toca", () => {
    expect(
      applyKcalDelta(
        { calories: 2000, carbohydrateG: 294, fatG: 44 },
        -150,
        "grasa",
      ),
    ).toEqual({ calories: 1850, carbohydrateG: 294, fatG: 27 });
  });
  it("promedio semanal pide al menos 3 pesos", () => {
    expect(weeklyAverage([66, 65.8])).toBeNull();
    expect(weeklyAverage([66, 65.8, 65.6])).toBeCloseTo(65.8);
  });
  it("cargas: bajan en la mayoría de los ejercicios dos semanas seguidas", () => {
    const m = (a: number, b: number) =>
      new Map([
        ["press", a],
        ["sentadilla", b],
      ]);
    expect(loadsDownTwoWeeks([m(100, 120), m(95, 115), m(90, 110)])).toBe(true);
    expect(loadsDownTwoWeeks([m(100, 120), m(95, 125), m(90, 110)])).toBe(
      false,
    );
  });
});
