import { describe, expect, it } from "vitest";
import {
  calculateMethodTargets,
  decidePhase,
  type MethodTargetsInput,
} from "./targets";

const NOV = new Date("2026-11-25T12:00:00");

/** El ejemplo resuelto de la sección 4 del documento. */
const EJEMPLO: MethodTargetsInput = {
  biologicalSex: "masculino",
  weightKg: 80,
  heightCm: 178,
  ageYears: 30,
  activityLevel: "moderado",
  primaryGoal: "perdida_grasa",
  bodyFatPercentage: 20,
  today: NOV,
};

describe("calculateMethodTargets", () => {
  it("reproduce el ejemplo resuelto del documento", () => {
    const t = calculateMethodTargets(EJEMPLO);
    // Documento: basal ~1768, mantenimiento ~2700, déficit 2200.
    expect(t.maintenanceKcal).toBeGreaterThan(2650);
    expect(t.maintenanceKcal).toBeLessThan(2760);
    expect(t.calories).toBe(t.maintenanceKcal - 500);
    expect(t.proteinG).toBe(128);
    // Grasa al 20 % y carbohidratos con lo que sobra.
    expect(t.fatG).toBe(Math.round((t.calories * 0.2) / 9));
    expect(t.proteinG * 4 + t.fatG * 9 + t.carbohydrateG * 4).toBeCloseTo(
      t.calories,
      -1,
    );
    expect(t.fiberRangeG.min).toBe(Math.round((t.calories / 1000) * 15));
    expect(t.fiberRangeG.max).toBe(Math.round((t.calories / 1000) * 20));
    expect(t.decision.phase).toBe("deficit_moderado");
  });

  it("nunca menos de 4 comidas, y reparte la proteína entre ellas", () => {
    const t = calculateMethodTargets({ ...EJEMPLO, mealsPerDay: 3 });
    expect(t.mealsPerDay).toBe(4);
    expect(t.proteinPerMealG).toBe(32);
    expect(
      calculateMethodTargets({ ...EJEMPLO, mealsPerDay: 5 }).mealsPerDay,
    ).toBe(5);
  });

  it("la proteína es 1,6 g/kg en cualquier fase", () => {
    for (const goal of [
      "perdida_grasa",
      "ganancia_muscular",
      "mantenimiento",
      "recomposicion",
    ] as const)
      expect(
        calculateMethodTargets({ ...EJEMPLO, primaryGoal: goal }).proteinG,
      ).toBe(128);
  });

  it("aplica la guarda sobre el basal y lo dice", () => {
    const t = calculateMethodTargets({
      ...EJEMPLO,
      weightKg: 50,
      heightCm: 150,
      ageYears: 60,
      activityLevel: "sedentario",
      bodyFatPercentage: 30,
    });
    expect(t.safetyFloorApplied).toBe(true);
  });
});

describe("decidePhase", () => {
  it("con más de 16 % nunca hay superávit, aunque pida volumen", () => {
    const d = decidePhase({
      ...EJEMPLO,
      bodyFatPercentage: 25,
      primaryGoal: "ganancia_muscular",
    });
    expect(d.phase).toBe("deficit_moderado");
    expect(d.kcalOffset).toBe(-500);
    expect(d.notes.join(" ")).toMatch(/ganar músculo/);
  });

  it("entre 14 y 16 % queriendo músculo: recomposición en mantenimiento", () => {
    const d = decidePhase({
      ...EJEMPLO,
      bodyFatPercentage: 15,
      primaryGoal: "ganancia_muscular",
    });
    expect(d.phase).toBe("recomposicion");
    expect(d.kcalOffset).toBe(0);
  });

  it("entre 14 y 16 % contando macros ofrece el déficit agresivo, sin aplicarlo", () => {
    const d = decidePhase({
      ...EJEMPLO,
      bodyFatPercentage: 15,
      answers: { tracksMacros: true },
    });
    expect(d.phase).toBe("deficit_moderado");
    expect(d.notes.join(" ")).toMatch(/agresivo de 8 semanas/);
  });

  it("entre 10 y 14 % queriendo músculo: crecimiento limpio con superávit pequeño", () => {
    const d = decidePhase({
      ...EJEMPLO,
      bodyFatPercentage: 12,
      primaryGoal: "ganancia_muscular",
    });
    expect(d.phase).toBe("crecimiento_limpio");
    expect(d.kcalOffset).toBe(200);
  });

  it("en el rango ideal pidiendo perder grasa: mantenimiento", () => {
    expect(decidePhase({ ...EJEMPLO, bodyFatPercentage: 11 }).phase).toBe(
      "mantenimiento",
    );
  });

  it("al terminar un déficit, reverse diet antes que cualquier otra cosa", () => {
    const d = decidePhase({
      ...EJEMPLO,
      bodyFatPercentage: 25,
      answers: { justFinishedDeficit: true },
    });
    expect(d.phase).toBe("reverse_diet");
  });

  it("en la segunda mitad de diciembre, diet break", () => {
    expect(
      decidePhase({ ...EJEMPLO, today: new Date("2026-12-20T12:00:00") }).phase,
    ).toBe("diet_break");
    expect(
      decidePhase({ ...EJEMPLO, today: new Date("2026-12-10T12:00:00") }).phase,
    ).toBe("deficit_moderado");
  });

  it("sin % de grasa no hay superávit: empieza en recomposición", () => {
    const d = decidePhase({
      ...EJEMPLO,
      bodyFatPercentage: null,
      primaryGoal: "ganancia_muscular",
    });
    expect(d.phase).toBe("recomposicion");
    expect(d.notes.join(" ")).toMatch(/% de grasa/);
  });

  it("en mujeres respeta el objetivo y avisa que los umbrales son de hombres", () => {
    const d = decidePhase({
      ...EJEMPLO,
      biologicalSex: "femenino",
      bodyFatPercentage: 28,
      primaryGoal: "ganancia_muscular",
    });
    expect(d.phase).toBe("crecimiento_limpio");
    expect(d.notes.join(" ")).toMatch(/hombres/);
  });
});
