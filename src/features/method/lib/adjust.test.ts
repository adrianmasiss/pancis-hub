import { describe, expect, it } from "vitest";
import reglas from "../reglas.json";
import {
  applyKcalDelta,
  growthBandPctWeek,
  growthLevel,
  loadsDownTwoWeeks,
  proposeChange,
  weeklyAdjustment,
  weeklyAverage,
  type ProposalContext,
  type WeeklyInput,
} from "./adjust";

const V = reglas.valores;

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

describe("paso 6: reglas de la §7.4 y transiciones de la §7.5", () => {
  const GROW: WeeklyInput = {
    ...BASE,
    phase: "crecimiento_limpio",
    weightKg: 72,
    bodyFatPct: 12,
    experience: "menos_6_meses",
    avgTwoWeeksAgo: 72,
  };

  it("niveles de crecimiento: principiante 0,25–0,5 %/sem; avanzado 0,25–0,5 %/mes", () => {
    expect(growthLevel("menos_6_meses")).toBe("principiante");
    expect(growthLevel("6_24_meses")).toBe("intermedio");
    expect(growthLevel("mas_5_anos")).toBe("avanzado");
    expect(growthBandPctWeek("principiante")).toEqual([0.25, 0.5]);
    const [lo, hi] = growthBandPctWeek("avanzado");
    expect(lo * (365.25 / 12 / 7)).toBeCloseTo(0.25);
    expect(hi * (365.25 / 12 / 7)).toBeCloseTo(0.5);
  });

  it("crecimiento: sube menos que la meta de su nivel → +100 kcal", () => {
    // 72 → 72,1 en 2 semanas = ~0,07 %/sem: bajo el 0,25 % del principiante.
    const a = weeklyAdjustment({ ...GROW, avgCurrent: 72.1 });
    expect(a).toMatchObject({
      action: "subir_kcal",
      rule: "AJ-CREC-NIVEL-01",
      kcalDelta: V.crecimiento_kcal_paso,
    });
  });

  it("crecimiento: sube más de lo planeado → −100 kcal; el mismo ritmo en un avanzado ya es mucho", () => {
    // 72 → 72,4 en 2 semanas = ~0,28 %/sem.
    const principiante = weeklyAdjustment({ ...GROW, avgCurrent: 72.4 });
    expect(principiante.action).toBe("ninguna");
    const avanzado = weeklyAdjustment({
      ...GROW,
      avgCurrent: 72.4,
      experience: "2_5_anos",
    });
    expect(avanzado).toMatchObject({
      action: "bajar_kcal",
      kcalDelta: -V.crecimiento_kcal_paso,
    });
  });

  it("crecimiento sin el promedio de hace 2 semanas: no decide", () => {
    expect(weeklyAdjustment({ ...GROW, avgTwoWeeksAgo: null }).action).toBe(
      "sin_datos",
    );
  });

  it("hambre alta 2+ semanas: más volumen de comida, sin tocar calorías", () => {
    const a = weeklyAdjustment({ ...BASE, hungerHighWeeks: 2 });
    expect(a).toMatchObject({ action: "revisar_hambre", rule: "AJ-HAMBRE-01" });
    expect(a.kcalDelta).toBeUndefined();
    // Una sola semana no alcanza.
    expect(weeklyAdjustment({ ...BASE, hungerHighWeeks: 1 }).action).toBe(
      "ninguna",
    );
  });

  it("hambre alta con otro ajuste: el ajuste manda y el consejo lo acompaña", () => {
    const a = weeklyAdjustment({
      ...BASE,
      avgCurrent: 65.1,
      hungerHighWeeks: 3,
    });
    expect(a.action).toBe("subir_kcal");
    expect(a.hunger).toContain("volumen de comida");
  });

  it("hambre alta y más de 12 semanas en déficit → pausa de dieta en mantenimiento", () => {
    const a = weeklyAdjustment({
      ...BASE,
      weekNumber: V.pausa_dieta_tras_semanas_deficit + 1,
      hungerHighWeeks: 2,
    });
    expect(a).toMatchObject({
      action: "transicion",
      rule: "AJ-PAUSA-01",
      transitionTo: "mantenimiento",
    });
  });

  it("fin de las 8 semanas del agresivo → reverse diet", () => {
    const a = weeklyAdjustment({
      ...BASE,
      aggressive: true,
      weekNumber: V.agresivo.semanas + 1,
    });
    expect(a).toMatchObject({
      rule: "AJ-TRANS-AGR-01",
      transitionTo: "reverse_diet",
    });
    expect(
      weeklyAdjustment({ ...BASE, aggressive: true, weekNumber: 8 }).rule,
    ).not.toBe("AJ-TRANS-AGR-01");
  });

  it("reverse diet que llegó al mantenimiento → mantenimiento, o crecimiento si quiere músculo y está definido", () => {
    const rev = {
      ...BASE,
      phase: "reverse_diet" as const,
      calories: 2600,
      maintenanceKcal: 2600,
    };
    expect(weeklyAdjustment(rev)).toMatchObject({
      rule: "AJ-TRANS-MANT-01",
      transitionTo: "mantenimiento",
    });
    expect(
      weeklyAdjustment({
        ...rev,
        bodyFatPct: 12,
        primaryGoal: "ganancia_muscular",
      }).transitionTo,
    ).toBe("crecimiento_limpio");
    expect(weeklyAdjustment({ ...rev, calories: 2400 }).rule).toBe("AJ-REV-01");
  });

  it("mujeres: la meta de grasa del déficit usa sus umbrales (+8)", () => {
    const woman = { ...BASE, sex: "femenino" as const, bodyFatPct: 19 };
    expect(weeklyAdjustment(woman).rule).toBe("AJ-TRANS-REV-01");
    expect(weeklyAdjustment({ ...BASE, bodyFatPct: 19 }).rule).not.toBe(
      "AJ-TRANS-REV-01",
    );
  });

  it("recomposición con fuerza arriba y cintura abajo: no se toca", () => {
    const a = weeklyAdjustment({
      ...BASE,
      phase: "recomposicion",
      avgCurrent: 66,
      avgPrevious: 66.05,
      strengthUp: true,
      waistChange: -1.5,
    });
    expect(a).toMatchObject({ action: "ninguna", rule: "AJ-RECOMP-01" });
  });

  it("el estrés alto sale como alarma", () => {
    expect(weeklyAdjustment({ ...BASE, stressHigh: true }).alarms).toEqual(
      expect.arrayContaining([expect.stringContaining("estrés")]),
    );
  });
});

describe("propuesta con el antes y el después (§7.3)", () => {
  const CTX: ProposalContext = {
    targets: { calories: 2000, carbohydrateG: 200, fatG: 44 },
    maintenanceKcal: 2500,
    floorKcal: 1500,
    energy: null,
    stepsGoal: 10000,
  };

  it("bajar calorías: antes y después de los carbohidratos", () => {
    const a = weeklyAdjustment({
      ...BASE,
      avgCurrent: 66,
      extraStepsActive: true,
    });
    const p = proposeChange(a, CTX);
    expect(p).toMatchObject({
      kind: "kcal",
      before: CTX.targets,
      after: { calories: 1850, carbohydrateG: 163, fatG: 44 },
    });
    expect(p && "blocked" in p && p.blocked).toBeFalsy();
  });

  it("nunca bajo el piso: la propuesta llega bloqueada con su regla", () => {
    const a = weeklyAdjustment({
      ...BASE,
      avgCurrent: 66,
      extraStepsActive: true,
    });
    const p = proposeChange(a, { ...CTX, floorKcal: 1900 });
    expect(p?.kind === "kcal" && p.blocked?.rule).toBe("SEG-BMR-01");
  });

  it("nunca bajo la disponibilidad energética de alerta", () => {
    const a = weeklyAdjustment({
      ...BASE,
      avgCurrent: 66,
      extraStepsActive: true,
    });
    // (1850 − 500) / 50 = 27 < 30.
    const p = proposeChange(a, {
      ...CTX,
      energy: { exerciseKcalPerDay: 500, fatFreeMassKg: 50 },
    });
    expect(p?.kind === "kcal" && p.blocked?.rule).toBe("SEG-DE-01");
  });

  it("pasos: antes y después de la meta", () => {
    const a = weeklyAdjustment({ ...BASE, avgCurrent: 66 });
    expect(proposeChange(a, CTX)).toEqual({
      kind: "pasos",
      rule: "AJ-LENTO-PASOS-01",
      before: 10000,
      after: 10000 + V.ajustes.pasos_extra,
    });
  });

  it("pausa de dieta: sube hasta el mantenimiento", () => {
    const a = weeklyAdjustment({
      ...BASE,
      weekNumber: 20,
      hungerHighWeeks: 2,
    });
    const p = proposeChange(a, CTX);
    expect(p).toMatchObject({
      kind: "kcal",
      kcalDelta: 500,
      transitionTo: "mantenimiento",
      after: { calories: 2500 },
    });
  });

  it("sin cambio que proponer: null", () => {
    expect(proposeChange(weeklyAdjustment(BASE), CTX)).toBeNull();
  });
});

describe("decisiones del dueño (2026-12-15)", () => {
  const CTX: ProposalContext = {
    targets: { calories: 2000, carbohydrateG: 200, fatG: 44 },
    maintenanceKcal: 2300,
    floorKcal: 1500,
    energy: null,
    stepsGoal: 10000,
  };
  it("ritmo mínimo del déficit en % del peso: 0,25 % por semana", () => {
    expect(V.ajustes.ritmo_min_pct_semana).toBe(0.25);
    // 60 kg: el mínimo es 0,15 kg. Bajar 0,2 kg ya no es «lento».
    const ok = weeklyAdjustment({
      ...BASE,
      weightKg: 60,
      avgPrevious: 60,
      avgCurrent: 59.8,
    });
    expect(ok.action).toBe("ninguna");
    // 100 kg: el mínimo es 0,25 kg. Bajar 0,2 kg es lento → primero pasos.
    const slow = weeklyAdjustment({
      ...BASE,
      weightKg: 100,
      avgPrevious: 100,
      avgCurrent: 99.8,
    });
    expect(slow.rule).toBe("AJ-LENTO-PASOS-01");
    expect(slow.message).toContain(
      "Vas más lento de 0,25 kg por semana (0,25 % de tu peso)",
    );
  });

  it("pausa de dieta: 2 semanas en mantenimiento y aviso para retomar", () => {
    expect(V.pausa_dieta_semanas).toBe(2);
    const pausa = {
      ...BASE,
      phase: "mantenimiento" as const,
      avgCurrent: 66,
      dietBreak: {
        weeksIn: 1,
        resumePhase: "deficit_moderado" as const,
        resumeKcal: 1850,
      },
    };
    const during = weeklyAdjustment(pausa);
    expect(during).toMatchObject({ action: "ninguna", rule: "AJ-PAUSA-01" });
    expect(during.title).toBe("Pausa de dieta: semana 2 de 2");

    const end = weeklyAdjustment({
      ...pausa,
      dietBreak: { ...pausa.dietBreak, weeksIn: 2 },
    });
    expect(end).toMatchObject({
      action: "transicion",
      rule: "AJ-PAUSA-FIN-01",
      transitionTo: "deficit_moderado",
    });
    // Con el antes y el después: de mantenimiento a las calorías de antes.
    const p = proposeChange(end, {
      ...CTX,
      targets: { calories: 2300, carbohydrateG: 250, fatG: 70 },
    });
    expect(p).toMatchObject({
      kind: "kcal",
      kcalDelta: -450,
      transitionTo: "deficit_moderado",
      after: { calories: 1850 },
    });
    // Respeta el piso también al retomar.
    const blocked = proposeChange(end, {
      ...CTX,
      targets: { calories: 2300, carbohydrateG: 250, fatG: 70 },
      floorKcal: 1900,
    });
    expect(blocked?.kind === "kcal" && blocked.blocked?.rule).toBe(
      "SEG-BMR-01",
    );
  });

  it("al proponer la pausa, dice cuánto dura", () => {
    const a = weeklyAdjustment({
      ...BASE,
      weekNumber: V.pausa_dieta_tras_semanas_deficit + 1,
      hungerHighWeeks: V.hambre_alta_semanas,
    });
    expect(a.rule).toBe("AJ-PAUSA-01");
    expect(a.message).toContain("Una pausa de 2 semanas en mantenimiento");
  });
});
