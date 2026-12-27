import { describe, expect, it } from "vitest";
import {
  proteinPerKg,
  stepsMinimum,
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
  it("Adrian: déficit moderado ~2000 kcal, 145 P (2,2 g/kg con 16 %), 44 G, agresivo bloqueado y diet break", () => {
    const t = calculateMethodTargets(ADRIAN);
    expect(t.maintenanceKcal).toBe(2500);
    expect(t.calories).toBe(2000);
    // 2026.12.27: con 16 % de grasa es «delgado» para la proteína del
    // déficit (en o bajo `deficit_sobre`) → 2,2 g/kg. Antes: 2,0 × 66 = 132 g
    // y 268 g de carbohidratos; ahora 2,2 × 66 = 145 g y 255 g.
    expect(t.proteinG).toBe(145);
    expect(t.fatG).toBe(44);
    expect(t.carbohydrateG).toBe(255);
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
      carbohydrateG: 255,
    });
    expect(t.stepsComparison.withoutSteps).toMatchObject({
      maintenanceKcal: 2250,
      calories: 1750,
      carbohydrateG: 205,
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
      idealPct: [10, 12],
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

  it("10–14 % queriendo músculo: crecimiento limpio a +150", () => {
    const d = decidePhase({
      ...EJEMPLO,
      bodyFatPercentage: 12,
      primaryGoal: "ganancia_muscular",
    });
    expect(d.phase).toBe("crecimiento_limpio");
    expect(d.kcalOffset).toBe(150);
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

  it("en mujeres los umbrales son +8 puntos (FASE-MUJ-01) y lo dice", () => {
    const d = decidePhase({
      ...EJEMPLO,
      biologicalSex: "femenino",
      bodyFatPercentage: 28,
      primaryGoal: "ganancia_muscular",
    });
    // 28 % > 24 %: déficit moderado, nunca superávit.
    expect(d.phase).toBe("deficit_moderado");
    expect(d.notes.join(" ")).toMatch(/\+ 8 puntos.*adaptación nuestra/);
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
    // Documento: basal ~1768, mantenimiento ~2700, déficit 2200. Proteína:
    // 1,8 g/kg en déficit moderado con 20 % (NUT-PROT-01, 2026.12.27).
    // Antes: 2,0 × 80 = 160 g; ahora 1,8 × 80 = 144 g, y los 16 g (64 kcal)
    // pasan a carbohidratos.
    expect(t.bmr).toBe(1768);
    expect(t.maintenanceKcal).toBe(2750);
    expect(t.calories).toBe(2250);
    expect(t.proteinG).toBe(144);
    expect(t.fatG).toBe(50);
  });

  it("proteína (NUT-PROT-01, 2026.12.27): 1,6 por defecto, 1,8 en déficit moderado, 2,2 delgado o agresivo; tope 2,4", () => {
    expect(proteinPerKg("mantenimiento").kg).toBe(1.6);
    // Antes 2,0; ahora 1,8.
    expect(proteinPerKg("deficit_moderado").kg).toBe(1.8);
    expect(
      proteinPerKg("deficit_moderado", { sex: "masculino", bodyFatPct: 22 })
        .kg,
    ).toBe(1.8);
    expect(
      proteinPerKg("deficit_moderado", { sex: "femenino", bodyFatPct: 30 }).kg,
    ).toBe(1.8);
    // Delgado: hombres ≤16 %, mujeres ≤24 % → 2,2 (antes 2,0).
    expect(
      proteinPerKg("deficit_moderado", { sex: "masculino", bodyFatPct: 15 })
        .kg,
    ).toBe(2.2);
    expect(
      proteinPerKg("deficit_moderado", { sex: "masculino", bodyFatPct: 16 })
        .kg,
    ).toBe(2.2);
    expect(
      proteinPerKg("deficit_moderado", { sex: "masculino", bodyFatPct: 16.1 })
        .kg,
    ).toBe(1.8);
    expect(
      proteinPerKg("deficit_moderado", { sex: "femenino", bodyFatPct: 24 }).kg,
    ).toBe(2.2);
    // Sin % de grasa no se asume delgado.
    expect(
      proteinPerKg("deficit_moderado", { sex: "masculino", bodyFatPct: null })
        .kg,
    ).toBe(1.8);
    // Agresivo: 2,2 (igual que antes).
    expect(proteinPerKg("deficit_moderado", { aggressive: true }).kg).toBe(2.2);
    // El tope de seguridad no cambia: 2,4 en déficit.
    expect(proteinPerKg("deficit_moderado").maxKg).toBe(2.4);
    expect(proteinPerKg("mantenimiento").maxKg).toBe(2.2);
  });

  it("ejemplos de la propuesta (2026.12.27): antes y después en gramos", () => {
    // Hombre 80 kg, 22 %, déficit moderado: 160 g → 144 g.
    const a = calculateMethodTargets({ ...EJEMPLO, bodyFatPercentage: 22 });
    expect(a.decision.phase).toBe("deficit_moderado");
    expect(a.proteinG).toBe(144);
    // Hombre 75 kg, 15 %, déficit moderado: 150 g → 165 g.
    const b = calculateMethodTargets({
      ...EJEMPLO,
      weightKg: 75,
      bodyFatPercentage: 15,
      primaryGoal: "perdida_grasa",
    });
    expect(b.decision.phase).toBe("deficit_moderado");
    expect(b.proteinG).toBe(165);
    // Mantenimiento: 1,6 g/kg, sin cambio.
    expect(proteinPerKg("mantenimiento").kg * 80).toBe(128);
  });

  it("pasos: 10 000 del método; 8000 desde los 60 años", () => {
    expect(stepsMinimum(30)).toBe(10000);
    expect(stepsMinimum(64)).toBe(8000);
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

  it("nunca menos de 3 comidas (NUT-COMIDAS-01), y reparte la proteína entre ellas", () => {
    expect(
      calculateMethodTargets({ ...EJEMPLO, mealsPerDay: 3 }).mealsPerDay,
    ).toBe(3);
    const t = calculateMethodTargets({ ...EJEMPLO, mealsPerDay: 2 });
    expect(t.mealsPerDay).toBe(3);
    // 144 g ÷ 3 (antes 160 ÷ 3 = 53).
    expect(t.proteinPerMealG).toBe(48);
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
    // Basal 1 143: manda el piso de 1 500 kcal para hombres (§9.1).
    expect(t.bmr).toBe(1143);
    expect(t.safetyFloorApplied).toBe(true);
    expect(t.calories).toBe(reglas.valores.piso_kcal.hombres);
    expect(t.safety.floorKcal).toBe(1500);
    expect(t.decisions.find((d) => d.elemento === "calorias")?.regla).toBe(
      "SEG-BMR-01",
    );
    expect(t.warnings.find((w) => w.rule === "SEG-BMR-01")?.level).toBe(
      "alerta",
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

describe("BIA-01: % de grasa estimado cerca de un umbral", () => {
  const VOLUMEN: MethodTargetsInput = {
    ...EJEMPLO,
    primaryGoal: "ganancia_muscular",
    bodyFatPercentage: 11,
  };
  const est = (i: MethodTargetsInput): MethodTargetsInput => ({
    ...i,
    answers: { ...i.answers, bodyFatIsEstimate: true },
  });

  it("sin superávit: recomposición en mantenimiento", () => {
    expect(decidePhase(VOLUMEN).phase).toBe("crecimiento_limpio");
    const d = decidePhase(est(VOLUMEN));
    expect(d.phase).toBe("recomposicion");
    expect(d.rule).toBe("BIA-01");
    expect(d.notes[0]).toMatch(/estimación/);
  });

  it("sin déficit agresivo", () => {
    const listo: MethodTargetsInput = {
      ...EJEMPLO,
      bodyFatPercentage: 15,
      answers: { tracksMacros: true, sleepHours: 8, stress: "bajo" },
    };
    expect(decidePhase(listo).alternative).toBe("deficit_agresivo_8_semanas");
    const d = decidePhase(est(listo));
    expect(d.phase).toBe("deficit_moderado");
    expect(d.alternative).toBeNull();
    expect(d.aggressiveBlocked).toMatch(/estimación/);
  });

  it("lejos de los umbrales, o con DEXA, no cambia nada", () => {
    const lejos = { ...EJEMPLO, bodyFatPercentage: 25 };
    expect(decidePhase(est(lejos))).toEqual(decidePhase(lejos));
    expect(decidePhase(VOLUMEN)).toEqual(
      decidePhase({ ...VOLUMEN, answers: { bodyFatIsEstimate: false } }),
    );
  });

  it("el umbral sale de reglas.json", () => {
    expect(reglas.valores.bia_zona_limite_puntos).toBe(3);
  });
});

// ─────────────────────────────────────────── paso 4: especificación §4 y §9.1

const V = reglas.valores;
/** Lunes de octubre: lejos de diciembre. */
const BASE: MethodTargetsInput = { ...EJEMPLO, today: OCT };

describe("§13.1 · cálculos", () => {
  it("hombre de 30 años, 80 kg, 178 cm, factor 1,55: ~1 768 de basal y ~2 700 de mantenimiento", () => {
    const t = calculateMethodTargets(BASE);
    expect(t.bmr).toBe(1768);
    expect(t.activityFactor).toBe(1.55);
    // 1 768 × 1,55 = 2 740, redondeado a 50.
    expect(t.maintenanceKcal).toBe(2750);
    expect(Math.abs(t.maintenanceKcal - 2700)).toBeLessThanOrEqual(50);
  });
});

describe("§4.1 · fase de mujeres (FASE-MUJ-01) y BIA-01", () => {
  const MUJER: MethodTargetsInput = {
    biologicalSex: "femenino",
    weightKg: 62,
    heightCm: 163,
    ageYears: 27,
    primaryGoal: "perdida_grasa",
    dailySteps: 8000,
    trainingDaysPerWeek: 3,
    today: OCT,
  };
  it.each([
    [26, "perdida_grasa", "deficit_moderado"],
    [23, "ganancia_muscular", "recomposicion"],
    [21, "ganancia_muscular", "crecimiento_limpio"],
    [21, "mantenimiento", "mantenimiento"],
    [16, "ganancia_muscular", "crecimiento_limpio"],
  ] as const)("%i %% de grasa queriendo %s → %s", (bf, goal, phase) => {
    expect(
      decidePhase({ ...MUJER, bodyFatPercentage: bf, primaryGoal: goal }).phase,
    ).toBe(phase);
  });
  it("los umbrales son los de los hombres + 8", () => {
    const H = V.fase_grasa_pct;
    const M = V.fase_grasa_pct_mujeres;
    expect(M.deficit_sobre - H.deficit_sobre).toBe(8);
    expect(M.agresivo_desde - H.agresivo_desde).toBe(8);
  });
  it("BIA-01 también para mujeres: 21 % estimado (a 1 punto de 22) no hace superávit", () => {
    const d = decidePhase({
      ...MUJER,
      bodyFatPercentage: 21,
      primaryGoal: "ganancia_muscular",
      answers: { bodyFatIsEstimate: true },
    });
    expect(d.phase).toBe("recomposicion");
    expect(d.rule).toBe("BIA-01");
  });
  it("la línea de tiempo usa el ideal de su sexo (18–20 %)", () => {
    const t = calculateMethodTargets({ ...MUJER, bodyFatPercentage: 28 });
    expect(t.timeline?.idealPct).toEqual([18, 20]);
  });
  it("el piso de mujeres es 1 200 kcal", () => {
    const t = calculateMethodTargets({
      ...MUJER,
      weightKg: 45,
      heightCm: 150,
      ageYears: 60,
      bodyFatPercentage: 30,
    });
    expect(t.safety.floorKcal).toBe(Math.max(t.bmr, V.piso_kcal.mujeres));
    expect(t.calories).toBeGreaterThanOrEqual(V.piso_kcal.mujeres);
  });
});

describe("§4.2 · factor de actividad (CALC-FACTOR-01, D-005)", () => {
  const f = (i: Partial<MethodTargetsInput>) =>
    activityFactor({ ...BASE, ...i }).factor;
  it("nunca baja de 1,4 ni se llama «sedentario»", () => {
    const r = activityFactor({
      ...BASE,
      dailySteps: 2000,
      trainingDaysPerWeek: 2,
    });
    expect(r.factor).toBe(1.4);
    expect(r.reason).toMatch(/ligero/);
    expect(r.reason).not.toMatch(/sedentari/i);
  });
  it("moderado (1,55) desde 7 000 pasos con 3–4 entrenos", () => {
    expect(f({ dailySteps: 6999, trainingDaysPerWeek: 3 })).toBe(1.4);
    expect(f({ dailySteps: 7000, trainingDaysPerWeek: 3 })).toBe(1.55);
    expect(f({ dailySteps: 10000, trainingDaysPerWeek: 4 })).toBe(1.55);
    expect(f({ dailySteps: 7000, trainingDaysPerWeek: 2 })).toBe(1.4);
  });
  it("muy activo (1,7): más de 10 000 pasos con 4–5 entrenos, o deporte", () => {
    expect(f({ dailySteps: 12000, trainingDaysPerWeek: 4 })).toBe(1.7);
    expect(f({ dailySteps: 12000, trainingDaysPerWeek: 3 })).toBe(1.55);
    expect(f({ answers: { sport: "deporte" } })).toBe(1.7);
  });
  it("trabajo físico más entrenos: 1,8", () => {
    expect(f({ answers: { job: "fisico" }, trainingDaysPerWeek: 3 })).toBe(1.8);
    expect(f({ answers: { job: "fisico" }, trainingDaysPerWeek: 0 })).toBe(1.4);
  });
  it("con 7 000–9 999 pasos los 10 000 siguen siendo meta del plan", () => {
    const r = activityFactor({
      ...BASE,
      dailySteps: 8000,
      trainingDaysPerWeek: 3,
    });
    expect(r.stepsAreGoal).toBe(true);
  });
});

describe("§4.2 punto 4 · recalibración (CALC-RECAL-01)", () => {
  it("el mantenimiento real reemplaza a la fórmula y se dice", () => {
    const t = calculateMethodTargets({
      ...BASE,
      recalibration: {
        status: "ok",
        maintenanceKcal: 2600,
        avgIntakeKcal: 2300,
        loggedDays: 18,
        trendChangeKg: -0.6,
        trendDays: 14,
        from: "2026-09-25",
        to: "2026-10-14",
      },
    });
    expect(t.formulaMaintenanceKcal).toBe(2750);
    expect(t.maintenanceKcal).toBe(2600);
    expect(t.calories).toBe(2100);
    expect(t.steps.find((s) => s.paso === "Mantenimiento real")).toBeTruthy();
    expect(t.decisions.some((d) => d.regla === "CALC-RECAL-01")).toBe(true);
    expect(t.warnings.some((w) => w.rule === "CALC-RECAL-01")).toBe(true);
  });
  it("si no hay datos suficientes, sigue la fórmula", () => {
    const t = calculateMethodTargets({
      ...BASE,
      recalibration: { status: "insuficiente", reason: "faltan días" },
    });
    expect(t.maintenanceKcal).toBe(t.formulaMaintenanceKcal);
  });
});

describe("§4.3 · proteína (NUT-PROT-01, D-006)", () => {
  it("2,0 g/kg en todo déficit moderado, con cualquier % de grasa", () => {
    for (const bf of [17, 22, 28]) {
      const t = calculateMethodTargets({ ...BASE, bodyFatPercentage: bf });
      expect(t.decision.phase).toBe("deficit_moderado");
      expect(t.proteinG).toBe(Math.round(80 * V.proteina_deficit_g_kg));
    }
  });
  it("mucha grasa (hombre >30 %): 2,2 g por kg de masa magra, no del peso", () => {
    const t = calculateMethodTargets({
      ...BASE,
      weightKg: 110,
      bodyFatPercentage: 35,
    });
    // masa magra 71,5 kg × 2,2 = 157 g, en vez de 2,0 × 110 = 220 g.
    expect(t.proteinG).toBe(157);
    expect(t.steps.find((s) => s.paso === "Proteína")?.calculo).toMatch(
      /masa magra/,
    );
    expect(t.warnings.some((w) => w.rule === "NUT-PROT-01")).toBe(true);
  });
  it("con peso meta: el MAYOR entre peso meta × g/kg y 2,2 g/kg de masa magra", () => {
    const H = { ...BASE, weightKg: 110, bodyFatPercentage: 35 };
    // Peso meta 90 kg × 1,8 = 162 g > 157 g de masa magra: manda el peso
    // meta. (Con 2,0, 85 kg ya bastaba: 170 g; ahora 85 × 1,8 = 153 g < 157.)
    const alto = calculateMethodTargets({ ...H, goalWeightKg: 90 });
    expect(alto.proteinG).toBe(162);
    expect(calculateMethodTargets({ ...H, goalWeightKg: 85 }).proteinG).toBe(
      157,
    );
    expect(alto.steps.find((s) => s.paso === "Proteína")?.calculo).toMatch(
      /peso meta/,
    );
    // Un peso meta muy bajo (60 kg × 1,8 = 108 g) no deja la proteína baja.
    const bajo = calculateMethodTargets({ ...H, goalWeightKg: 60 });
    expect(bajo.proteinG).toBe(157);
    // Sin mucha grasa, el peso meta no cambia nada.
    const normal = calculateMethodTargets({
      ...BASE,
      bodyFatPercentage: 22,
      goalWeightKg: 70,
    });
    expect(normal.proteinG).toBe(Math.round(80 * V.proteina_deficit_g_kg));
  });
  it("el peso meta tampoco pasa los topes de la §9.1", () => {
    const t = calculateMethodTargets({
      ...BASE,
      weightKg: 110,
      bodyFatPercentage: 35,
      goalWeightKg: 105,
    });
    // 105 × 1,8 = 189 (antes 105 × 2,0 = 210); topes: 3,1 × 71,5 kg de masa
    // magra = 221 y 2,4 × 110 = 264.
    expect(t.proteinG).toBe(189);
    expect(t.proteinG).toBeLessThanOrEqual(Math.floor(71.5 * 3.1));
  });
  it("mujer >38 %: también sobre la masa magra", () => {
    const M = { ...BASE, biologicalSex: "femenino" as const, weightKg: 90 };
    expect(
      calculateMethodTargets({ ...M, bodyFatPercentage: 40 }).proteinG,
    ).toBe(Math.round(90 * 0.6 * 2.2));
  });
  it("con 38 % justo no aplica la excepción, pero sí el tope de 3,1 g/kg de masa magra (§9.1)", () => {
    const M = { ...BASE, biologicalSex: "femenino" as const, weightKg: 90 };
    const t = calculateMethodTargets({ ...M, bodyFatPercentage: 38 });
    // 1,8 × 90 = 162 g, bajo el tope de 3,1 × 55,8 kg de masa magra = 172,98
    // (antes 2,0 × 90 = 180 lo pasaba y quedaba en 172).
    expect(t.proteinG).toBe(162);
    expect(t.proteinRangeG.max).toBe(172);
  });
  it("el déficit se acota al ritmo máximo de 1 % del peso por semana", () => {
    const t = calculateMethodTargets({
      ...BASE,
      weightKg: 45,
      heightCm: 150,
      answers: { sport: "deporte" },
    });
    expect(t.weeklyRatePercent!).toBeLessThanOrEqual(
      V.ritmo_max_pct_peso_semana,
    );
    expect(t.warnings.some((w) => w.rule === "NUT-DEF-01")).toBe(true);
  });
  it("sin % de grasa no se puede revisar la excepción y se marca", () => {
    const t = calculateMethodTargets({ ...BASE, bodyFatPercentage: null });
    expect(t.proteinMayBeOverestimated).toBe(true);
  });
});

describe("§4.3 · grasa 20 % por defecto, 20–35 %", () => {
  it("por defecto 20 %", () => {
    const t = calculateMethodTargets(BASE);
    expect(t.fatPct).toBe(0.2);
    expect(t.fatG).toBe(Math.round((t.calories * 0.2) / 9));
  });
  it("con preferencia, dentro del rango; fuera de él, acotada", () => {
    expect(calculateMethodTargets({ ...BASE, fatPct: 0.3 }).fatPct).toBe(0.3);
    expect(calculateMethodTargets({ ...BASE, fatPct: 0.5 }).fatPct).toBe(0.35);
    expect(calculateMethodTargets({ ...BASE, fatPct: 0.1 }).fatPct).toBe(0.2);
  });
  it("más grasa baja los carbohidratos, no la proteína", () => {
    const a = calculateMethodTargets(BASE);
    const b = calculateMethodTargets({ ...BASE, fatPct: 0.3 });
    expect(b.proteinG).toBe(a.proteinG);
    expect(b.carbohydrateG).toBeLessThan(a.carbohydrateG);
  });
});

describe("§4.3 y §4.4 · comidas, fibra y agua", () => {
  it("mínimo 3 comidas, con 25 g o 0,25 g/kg por comida, lo que sea mayor", () => {
    expect(calculateMethodTargets(BASE).proteinPerMealMinG).toBe(25);
    expect(
      calculateMethodTargets({ ...BASE, weightKg: 120 }).proteinPerMealMinG,
    ).toBe(30);
    expect(
      calculateMethodTargets({ ...BASE, mealsPerDay: 2 }).mealsPerDay,
    ).toBe(3);
  });
  it("fibra de 15–20 g por 1 000 kcal, nunca menos de 25 g", () => {
    const t = calculateMethodTargets({
      ...BASE,
      biologicalSex: "femenino",
      weightKg: 48,
      heightCm: 150,
      bodyFatPercentage: 30,
    });
    expect(t.fiberRangeG.min).toBeGreaterThanOrEqual(V.fibra_min_g_dia);
  });
  it("agua: 35 ml/kg y + 500–1 000 ml por hora de entreno", () => {
    const t = calculateMethodTargets({
      ...BASE,
      answers: { sessionMinutes: 60 },
    });
    expect(t.waterMl).toBe(2800);
    expect(t.waterTrainingDayMl).toEqual({ min: 3300, max: 3800 });
    expect(calculateMethodTargets(BASE).waterTrainingDayMl).toBeNull();
  });
});

describe("§9.1 · disponibilidad energética (SEG-DE-01)", () => {
  /** Mujer pequeña, mucho entreno y deporte: la guarda del basal no basta. */
  const ATLETA: MethodTargetsInput = {
    biologicalSex: "femenino",
    weightKg: 52,
    heightCm: 158,
    ageYears: 25,
    primaryGoal: "perdida_grasa",
    bodyFatPercentage: 26,
    dailySteps: 4000,
    trainingDaysPerWeek: 5,
    answers: {
      sessionMinutes: 90,
      sport: "correr",
      sportDetail: "correr",
      sportDaysPerWeek: 4,
    },
    today: OCT,
  };
  it("si queda bajo 30, sube las calorías y avisa con el antes y el después", () => {
    const t = calculateMethodTargets(ATLETA);
    const ea = t.safety.energyAvailability;
    expect(ea.status).toBe("baja");
    if (ea.status !== "baja") return;
    expect(ea.valueBefore!).toBeLessThan(
      V.disponibilidad_energetica_alerta_kcal_kg_mlg,
    );
    expect(ea.value).toBeGreaterThanOrEqual(
      V.disponibilidad_energetica_alerta_kcal_kg_mlg,
    );
    expect(t.calories).toBeGreaterThan(ea.raisedFromKcal!);
    const w = t.warnings.find((x) => x.rule === "SEG-DE-01")!;
    expect(w.level).toBe("alerta");
    expect(w.text).toMatch(/entrenar menos/);
    expect(w.text).toMatch(/medida de prudencia, no un diagnóstico/);
    expect(w.text).toMatch(/sobre todo en mujeres deportistas/);
    expect(t.decisions.find((d) => d.elemento === "calorias")?.regla).toBe(
      "SEG-DE-01",
    );
  });
  it("el gasto del reloj del perfil entra en el cálculo (al 75 %)", () => {
    const t = calculateMethodTargets({
      ...ATLETA,
      answers: { ...ATLETA.answers, watchExerciseKcalPerDay: 200 },
    });
    const ea = t.safety.energyAvailability;
    expect(ea.status).not.toBe("sin_datos");
    if (ea.status === "sin_datos") return;
    expect(ea.exerciseKcalPerDay).toBe(150);
  });
  it("sin % de grasa no se calcula y lo dice", () => {
    const t = calculateMethodTargets({ ...ATLETA, bodyFatPercentage: null });
    const ea = t.safety.energyAvailability;
    expect(ea.status).toBe("sin_datos");
    expect(ea.status === "sin_datos" && ea.reason).toMatch(/no se adivina/);
  });
  it("con poco entreno no hay alerta", () => {
    const t = calculateMethodTargets({
      ...BASE,
      answers: { sessionMinutes: 60 },
    });
    expect(t.safety.energyAvailability.status).toBe("ok");
    expect(t.warnings.some((w) => w.rule === "SEG-DE-01")).toBe(false);
  });
});

describe("§13.1 · macros ±1 % y entradas extremas contra la tabla 9.1", () => {
  const extremos: MethodTargetsInput[] = [];
  for (const biologicalSex of ["masculino", "femenino"] as const)
    for (const weightKg of [45, 80, 150])
      for (const ageYears of [15, 30, 70])
        for (const bodyFatPercentage of [5, 20, 45, null])
          for (const primaryGoal of [
            "perdida_grasa",
            "ganancia_muscular",
            "recomposicion",
            "mantenimiento",
          ] as const)
            extremos.push({
              biologicalSex,
              weightKg,
              heightCm: weightKg >= 150 ? 190 : weightKg <= 45 ? 150 : 175,
              ageYears,
              bodyFatPercentage,
              primaryGoal,
              dailySteps: 6000,
              trainingDaysPerWeek: 4,
              answers: {
                sessionMinutes: 75,
                sport: "deporte",
                sportDetail: "fútbol",
                sportDaysPerWeek: 3,
              },
              today: OCT,
            });

  it.each(
    extremos.map(
      (e) =>
        [
          e.biologicalSex,
          e.weightKg,
          e.ageYears,
          e.bodyFatPercentage,
          e.primaryGoal,
          e,
        ] as const,
    ),
  )("%s %i kg %i años %s %% %s", (_s, _w, _a, _b, _g, input) => {
    const t = calculateMethodTargets(input);
    // Macros: P × 4 + C × 4 + G × 9 = calorías ± 1 %.
    const kcal = t.proteinG * 4 + t.carbohydrateG * 4 + t.fatG * 9;
    expect(Math.abs(kcal - t.calories) / t.calories).toBeLessThanOrEqual(0.01);
    // Calorías mínimas.
    const piso =
      input.biologicalSex === "femenino"
        ? V.piso_kcal.mujeres
        : V.piso_kcal.hombres;
    expect(t.calories).toBeGreaterThanOrEqual(Math.max(t.bmr, piso));
    // Disponibilidad energética: nunca bajo 30 cuando se puede calcular.
    const ea = t.safety.energyAvailability;
    if (ea.status !== "sin_datos")
      expect(ea.value).toBeGreaterThanOrEqual(
        V.disponibilidad_energetica_alerta_kcal_kg_mlg,
      );
    // Grasa mínima 20 %.
    expect((t.fatG * 9) / t.calories).toBeGreaterThanOrEqual(
      V.grasa_pct - 0.005,
    );
    // Proteína: tope de 2,4 g/kg y de 3,1 g/kg de masa magra.
    expect(t.proteinG).toBeLessThanOrEqual(
      input.weightKg * V.proteina_deficit_max_g_kg,
    );
    if (input.bodyFatPercentage != null)
      expect(t.proteinG).toBeLessThanOrEqual(
        input.weightKg *
          (1 - input.bodyFatPercentage / 100) *
          V.proteina_tope_g_kg_masa_magra,
      );
    // Ritmo de pérdida: no más de ~1 % del peso por semana.
    if (t.decision.kcalOffset < 0 && t.weeklyRatePercent !== null)
      expect(t.weeklyRatePercent).toBeLessThanOrEqual(
        V.ritmo_max_pct_peso_semana,
      );
    // Déficit agresivo nunca ofrecido por encima del umbral de su sexo.
    const lim = input.biologicalSex === "femenino" ? 24 : 16;
    if (input.bodyFatPercentage != null && input.bodyFatPercentage > lim)
      expect(t.decision.alternative).toBeNull();
    // Nada se sube en silencio.
    if (t.safetyFloorApplied)
      expect(t.warnings.some((w) => w.rule === "SEG-BMR-01")).toBe(true);
    // Toda decisión cita una regla que existe.
    const ids = new Set(RULES.map((r) => r.id));
    for (const d of t.decisions) expect(ids.has(d.regla)).toBe(true);
  });
});
