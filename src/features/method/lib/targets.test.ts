import { describe, expect, it } from "vitest";
import { proteinPerKg, stepsMinimum,
  activityFactor,
  calculateMethodTargets,
  decidePhase,
  RULES,
  type MethodTargetsInput,
} from "./targets";
import reglas from "../reglas.json";

const NOV30 = new Date("2026-11-30T12:00:00");
const OCT = new Date("2026-10-15T12:00:00");

/** El caso ancla de la Guía §12–13: Adrian. */
const ADRIAN: MethodTargetsInput = {
  biologicalSex: "masculino",
  weightKg: 66,
  heightCm: 170,
  ageYears: 24,
  primaryGoal: "perdida_grasa",
  bodyFatPercentage: 16,
  dailySteps: 10000,
  trainingDaysPerWeek: 4,
  answers: { tracksMacros: false, sleepHours: 6, stress: "alto" },
  today: NOV30,
};

/** El ejemplo resuelto de la Base §4. */
const EJEMPLO: MethodTargetsInput = {
  biologicalSex: "masculino",
  weightKg: 80,
  heightCm: 178,
  ageYears: 30,
  primaryGoal: "perdida_grasa",
  bodyFatPercentage: 20,
  dailySteps: 10000,
  trainingDaysPerWeek: 4,
  today: OCT,
};

describe("casos de prueba de la Guía §13", () => {
  it("Adrian: déficit moderado ~2000 kcal, 132 P (2,0 g/kg en déficit, Base científica), 44 G, agresivo bloqueado y diet break", () => {
    const t = calculateMethodTargets(ADRIAN);
    expect(t.maintenanceKcal).toBe(2500);
    expect(t.calories).toBe(2000);
    expect(t.proteinG).toBe(132);
    expect(t.proteinRangeG).toEqual({ min: 132, max: 158 });
    expect(t.fatG).toBe(44);
    expect(t.carbohydrateG).toBe(268);
    expect(t.fiberRangeG).toEqual({ min: 30, max: 40 });
    expect(t.decision.phase).toBe("deficit_moderado");
    expect(t.decision.alternative).toBeNull();
    expect(t.decision.aggressiveBlocked).toMatch(/macros/);
    expect(t.decision.notes.join(" ")).toMatch(/18 de diciembre al 4 de enero/);
  });

  it("mismo perfil sin compromiso de pasos: 2250 / 1750 y la comparación", () => {
    const t = calculateMethodTargets({ ...ADRIAN, dailySteps: null });
    expect(t.activityFactor).toBe(1.4);
    expect(t.stepsAreGoal).toBe(true);
    expect(t.maintenanceKcal).toBe(2250);
    expect(t.calories).toBe(1750);
    expect(t.stepsComparison.withSteps).toMatchObject({
      maintenanceKcal: 2500,
      calories: 2000,
      carbohydrateG: 268,
    });
    expect(t.stepsComparison.withoutSteps).toMatchObject({
      maintenanceKcal: 2250,
      calories: 1750,
      carbohydrateG: 218,
    });
  });

  it("30 % pidiendo agresivo: déficit moderado, el agresivo no aplica", () => {
    const d = decidePhase({
      ...ADRIAN,
      bodyFatPercentage: 30,
      answers: { tracksMacros: true, sleepHours: 8, stress: "bajo" },
    });
    expect(d.phase).toBe("deficit_moderado");
    expect(d.alternative).toBeNull();
    expect(d.aggressiveBlocked).toMatch(/16 %/);
  });

  it("línea de tiempo: masa magra 55,4, meta 63,0 / 61,6 kg, 8–14 semanas", () => {
    const t = calculateMethodTargets(ADRIAN);
    expect(t.timeline).toEqual({
      leanMassKg: 55.4,
      target12Kg: 63,
      target10Kg: 61.6,
      weeklyLossKg: { min: 0.3, max: 0.4 },
      weeks: { min: 8, max: 14 },
    });
  });
});

describe("motor de fase (Guía §3)", () => {
  it("14–16 % con macros, 7 h de sueño y sin estrés alto: ofrece el agresivo", () => {
    const d = decidePhase({
      ...ADRIAN,
      bodyFatPercentage: 15,
      answers: { tracksMacros: true, sleepHours: 7.5, stress: "medio" },
      today: OCT,
    });
    expect(d.phase).toBe("deficit_moderado");
    expect(d.alternative).toBe("deficit_agresivo_8_semanas");
    expect(d.rule).toBe("FASE-AGR-01");
  });

  it("sin dato de sueño, el agresivo queda bloqueado", () => {
    const d = decidePhase({
      ...ADRIAN,
      bodyFatPercentage: 15,
      answers: { tracksMacros: true },
      today: OCT,
    });
    expect(d.alternative).toBeNull();
    expect(d.aggressiveBlocked).toMatch(/duermes/);
  });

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

  it("14–16 % queriendo músculo: recomposición en mantenimiento (Base §3.5)", () => {
    const d = decidePhase({
      ...EJEMPLO,
      bodyFatPercentage: 15,
      primaryGoal: "ganancia_muscular",
    });
    expect(d.phase).toBe("recomposicion");
    expect(d.kcalOffset).toBe(0);
  });

  it("10–14 % queriendo músculo: crecimiento limpio a +200 (5–10 % de superávit)", () => {
    const d = decidePhase({
      ...EJEMPLO,
      bodyFatPercentage: 12,
      primaryGoal: "ganancia_muscular",
    });
    expect(d.phase).toBe("crecimiento_limpio");
    expect(d.kcalOffset).toBe(200);
  });

  it("12–14 % queriendo perder grasa: déficit hasta el 10–12 %", () => {
    expect(decidePhase({ ...EJEMPLO, bodyFatPercentage: 13 }).phase).toBe(
      "deficit_moderado",
    );
  });

  it("en el rango ideal pidiendo perder grasa: mantenimiento", () => {
    expect(decidePhase({ ...EJEMPLO, bodyFatPercentage: 11 }).phase).toBe(
      "mantenimiento",
    );
  });

  it("al terminar un déficit, reverse diet antes que el % de grasa", () => {
    const d = decidePhase({
      ...EJEMPLO,
      bodyFatPercentage: 25,
      answers: { justFinishedDeficit: true },
    });
    expect(d.phase).toBe("reverse_diet");
  });

  it("diciembre: diet break del 18 al 4 de enero, y no se empieza un déficit si faltan < 14 días", () => {
    const at = (iso: string) =>
      decidePhase({ ...EJEMPLO, today: new Date(`${iso}T12:00:00`) }).phase;
    expect(at("2026-12-20")).toBe("diet_break");
    expect(at("2027-01-03")).toBe("diet_break");
    expect(at("2027-01-05")).toBe("deficit_moderado");
    expect(at("2026-12-10")).toBe("diet_break");
    expect(at("2026-12-03")).toBe("deficit_moderado");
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

describe("guardarraíles y fase actual", () => {
  it("con condición médica no hay déficit y se deriva", () => {
    const d = decidePhase({
      ...ADRIAN,
      bodyFatPercentage: 25,
      answers: { needsReferral: true },
    });
    expect(d.phase).toBe("mantenimiento");
    expect(d.kcalOffset).toBe(0);
    expect(d.rule).toBe("SEG-DERIVAR-01");
  });

  it("quien ya está en déficit lo sigue hasta el 18 de diciembre", () => {
    const d = decidePhase({
      ...ADRIAN,
      answers: { ...ADRIAN.answers, currentPhase: "deficit" },
      today: new Date("2026-12-10T12:00:00"),
    });
    expect(d.phase).toBe("deficit_moderado");
  });

  it("comprometerse a 10.000 pasos cuenta para el factor", () => {
    expect(
      activityFactor({
        ...ADRIAN,
        dailySteps: 5000,
        answers: { stepsCommitment: true },
      }).factor,
    ).toBe(1.55);
  });
});

describe("calculadora (Guía §4)", () => {
  it("reproduce el ejemplo resuelto de la Base §4", () => {
    const t = calculateMethodTargets(EJEMPLO);
    // Documento: basal ~1768, mantenimiento ~2700, déficit 2200. La
    // proteína en déficit sigue la Base científica: 2,0 g/kg (el documento
    // dice 1,6 → 128 g).
    expect(t.bmr).toBe(1768);
    expect(t.maintenanceKcal).toBe(2750);
    expect(t.calories).toBe(2250);
    expect(t.proteinG).toBe(160);
    expect(t.fatG).toBe(50);
  });

  it("proteína por fase: 1,6 fuera de déficit, 2,0 en déficit (Base científica §2)", () => {
    expect(proteinPerKg("mantenimiento")).toEqual({ kg: 1.6, maxKg: 2.2 });
    expect(proteinPerKg("crecimiento_limpio").kg).toBe(1.6);
    expect(proteinPerKg("deficit_moderado")).toEqual({ kg: 2, maxKg: 2.4 });
    expect(proteinPerKg("deficit_moderado", true).kg).toBe(2.2);
  });

  it("pasos: 8000, y 6000 desde los 60 años (Base científica §6)", () => {
    expect(stepsMinimum(30)).toBe(8000);
    expect(stepsMinimum(64)).toBe(6000);
    expect(stepsMinimum(null)).toBe(8000);
    expect(
      activityFactor({ ...ADRIAN, dailySteps: 8000 }).stepsAreGoal,
    ).toBe(false);
    expect(
      activityFactor({ ...ADRIAN, ageYears: 65, dailySteps: 6500 }).factor,
    ).toBe(1.55);
  });

  it("factor: 1,7 híbrido, 1,55 pasos y 3+ días, 1,4 si no", () => {
    expect(
      activityFactor({ ...ADRIAN, answers: { sport: "deporte" } }).factor,
    ).toBe(1.7);
    expect(activityFactor(ADRIAN).factor).toBe(1.55);
    expect(activityFactor({ ...ADRIAN, trainingDaysPerWeek: 2 }).factor).toBe(
      1.4,
    );
    expect(activityFactor({ ...ADRIAN, dailySteps: 6000 }).stepsAreGoal).toBe(
      true,
    );
  });

  it("nunca menos de 4 comidas, y reparte la proteína entre ellas", () => {
    const t = calculateMethodTargets({ ...EJEMPLO, mealsPerDay: 3 });
    expect(t.mealsPerDay).toBe(4);
    expect(t.proteinPerMealG).toBe(40);
  });

  it("no baja del basal y lo dice", () => {
    const t = calculateMethodTargets({
      ...EJEMPLO,
      weightKg: 50,
      heightCm: 150,
      ageYears: 60,
      dailySteps: null,
      bodyFatPercentage: 30,
    });
    expect(t.safetyFloorApplied).toBe(true);
    expect(t.calories).toBe(t.bmr);
    expect(t.decisions.find((d) => d.elemento === "calorias")?.regla).toBe(
      "SEG-BMR-01",
    );
  });

  it("muestra el cálculo paso a paso y guarda cada decisión con su regla", () => {
    const t = calculateMethodTargets(ADRIAN);
    expect(t.steps.map((s) => s.paso)).toContain("Metabolismo basal");
    expect(t.steps.find((s) => s.paso === "Mantenimiento")?.resultado).toBe(
      "2500 kcal",
    );
    const ids = new Set(RULES.map((r) => r.id));
    for (const d of t.decisions) expect(ids.has(d.regla)).toBe(true);
    expect(t.rulesVersion).toBe(reglas.version);
  });
});

describe("reglas.json", () => {
  it("IDs únicos, con tipo, fuente y fecha", () => {
    const ids = RULES.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const r of RULES) {
      expect(["metodo", "complemento", "evidencia"]).toContain(r.tipo);
      expect(r.fuente).toBeTruthy();
      expect(r.desde).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});
