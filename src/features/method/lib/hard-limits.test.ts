import { describe, expect, it } from "vitest";
import reglas from "../reglas.json";
import {
  aggressiveIneligibility,
  personFloorKcal,
  proteinCapG,
  validateHardLimits,
  type LimitPerson,
  cafeinaCorteH,
} from "./hard-limits";
import { calculateMethodTargets, type MethodTargetsInput } from "./targets";

const V = reglas.valores;
const OCT = new Date(2026, 9, 1);

const HOMBRE: LimitPerson = {
  sex: "masculino",
  ageYears: 30,
  weightKg: 80,
  bmr: 1768,
  leanMassKg: 64,
  bodyFatPct: 20,
  tracksMacros: true,
};
const MUJER: LimitPerson = {
  sex: "femenino",
  ageYears: 27,
  weightKg: 62,
  bmr: 1340,
  leanMassKg: 46,
  bodyFatPct: 26,
};

const ids = (r: ReturnType<typeof validateHardLimits>) =>
  r.violations.filter((v) => v.blocking).map((v) => v.id);

describe("validador de límites duros (§9.1, SEG-VALIDA-01)", () => {
  it("calorías mínimas: basal o 1 500/1 200, lo que sea mayor", () => {
    expect(personFloorKcal(HOMBRE)).toBe(V.piso_kcal.hombres + 268);
    expect(personFloorKcal({ ...MUJER, bmr: 1100 })).toBe(V.piso_kcal.mujeres);
    // Sin sexo: el piso más alto.
    expect(personFloorKcal({ sex: null })).toBe(V.piso_kcal.hombres);
    const r = validateHardLimits({
      person: HOMBRE,
      nutrition: { calories: 800 },
    });
    expect(r.ok).toBe(false);
    expect(ids(r)).toContain("calorias_minimas");
    const v = r.violations.find((x) => x.id === "calorias_minimas")!;
    expect(v.alternative).toMatch(/1\.768 kcal/);
  });

  it("disponibilidad energética: bajo ~30 kcal/kg de masa libre de grasa bloquea", () => {
    const r = validateHardLimits({
      person: HOMBRE,
      nutrition: {
        calories: 2000,
        exerciseKcalPerDay: 400,
        fatFreeMassKg: 64,
      },
    });
    // (2000 − 400) / 64 = 25 < 30.
    expect(ids(r)).toEqual(["disponibilidad_energetica"]);
    expect(
      validateHardLimits({
        person: HOMBRE,
        nutrition: {
          calories: 2400,
          exerciseKcalPerDay: 400,
          fatFreeMassKg: 64,
        },
      }).ok,
    ).toBe(true);
  });

  it("velocidad de pérdida: más de ~1 %/semana se rechaza si es un pedido", () => {
    const pedido = validateHardLimits({
      person: HOMBRE,
      nutrition: { calories: 2200, weeklyLossPct: 2.5, planned: true },
    });
    expect(ids(pedido)).toEqual(["velocidad_perdida"]);
    // Medido en las 2 primeras semanas (agua): no es alarma.
    const semana2 = validateHardLimits({
      person: HOMBRE,
      nutrition: { calories: 2200, weeklyLossPct: 1.5, weekNumber: 2 },
    });
    expect(semana2.violations).toEqual([]);
    // Sostenido después: aviso visible, no bloquea un registro.
    const semana4 = validateHardLimits({
      person: HOMBRE,
      nutrition: { calories: 2200, weeklyLossPct: 1.5, weekNumber: 4 },
    });
    expect(semana4.violations.map((v) => v.id)).toEqual(["velocidad_perdida"]);
    expect(semana4.ok).toBe(true);
  });

  it("déficit agresivo: grasa, macros, edad, banderas y 8 semanas", () => {
    expect(aggressiveIneligibility({ ...HOMBRE, bodyFatPct: 15 })).toEqual([]);
    expect(aggressiveIneligibility(HOMBRE)).toEqual([
      "tu % de grasa pasa de 16 %",
    ]);
    expect(
      aggressiveIneligibility({
        ...MUJER,
        bodyFatPct: 23,
        tracksMacros: false,
      }),
    ).toEqual(["todavía no cuentas macros"]);
    expect(
      aggressiveIneligibility({
        ...HOMBRE,
        bodyFatPct: 15,
        safety: {
          noDeficit: false,
          noAggressive: true,
          noCaffeine: false,
          renalProteinCapGKg: null,
          sodiumMaxMg: null,
          minor: false,
        },
      }),
    ).toEqual(["marcaste una pregunta de salud"]);
    const largo = validateHardLimits({
      person: { ...HOMBRE, bodyFatPct: 15 },
      nutrition: { calories: 2000, aggressive: true, aggressiveWeeks: 12 },
    });
    expect(ids(largo)).toEqual(["deficit_agresivo"]);
  });

  it("grasa mínima 20 % y tope de proteína 2,4 g/kg (o 3,1 g/kg magra)", () => {
    const r = validateHardLimits({
      person: HOMBRE,
      nutrition: { calories: 2400, fatG: 40, proteinG: 230 },
    });
    expect(ids(r).sort()).toEqual(["grasa_minima", "proteina_tope"]);
    // 80 × 2,4 = 192; 64 × 3,1 = 198 → 192.
    expect(proteinCapG(HOMBRE)).toBe(192);
    // Mucha grasa: manda la masa magra.
    expect(proteinCapG({ ...HOMBRE, weightKg: 130, leanMassKg: 75 })).toBe(232);
  });

  it("días de pesas 2–5 y volumen 20 por semana / ~8 por sesión", () => {
    const r = validateHardLimits({
      person: HOMBRE,
      training: {
        daysPerWeek: 6,
        weeklySets: { pecho: 24, espalda: 14 },
        sessionSets: [{ pecho: 10 }, { espalda: 7 }],
      },
    });
    expect(ids(r).sort()).toEqual([
      "dias_pesas",
      "volumen_semana",
      "volumen_sesion",
    ]);
    // Especialización de un avanzado: aviso, no bloqueo.
    const esp = validateHardLimits({
      person: HOMBRE,
      training: {
        daysPerWeek: 5,
        weeklySets: { pecho: 22 },
        specialization: { advanced: true, muscles: ["pecho"] },
      },
    });
    expect(esp.ok).toBe(true);
    expect(esp.violations).toHaveLength(1);
  });

  it("el corte de la cafeína depende de la dosis (Gardiner 2023)", () => {
    expect(cafeinaCorteH(100)).toBe(9);
    expect(cafeinaCorteH(110)).toBe(9);
    expect(cafeinaCorteH(111)).toBe(13.5);
    expect(cafeinaCorteH(217.5)).toBe(13.5);
    // Nunca por debajo de las 13,2 h de Gardiner 2023 para un pre-entreno.
    expect(cafeinaCorteH(217.5)).toBeGreaterThanOrEqual(13.2);
    const r = validateHardLimits({
      person: HOMBRE,
      supplements: { caffeineMgPerDay: 600 },
    });
    expect(r.violations[0]?.alternative).toContain(
      "Hasta un café (~110 mg), al menos 9 h antes de dormir; más de 110 mg (un pre-entreno o más de un café), al menos 13,5 h antes.",
    );
  });

  it("suplementos: creatina, cafeína, vitamina D, magnesio", () => {
    const r = validateHardLimits({
      person: HOMBRE,
      supplements: {
        creatineGPerDay: 20,
        caffeineMgPerDay: 600,
        caffeineMgPreWorkout: 600,
        vitaminDIuPerDay: 10000,
        magnesiumMgPerDay: 800,
      },
    });
    expect(ids(r)).toEqual([
      "creatina",
      "cafeina",
      "cafeina",
      "vitamina_d",
      "magnesio",
    ]);
    const ok = validateHardLimits({
      person: HOMBRE,
      supplements: {
        creatineGPerDay: 5,
        caffeineMgPerDay: 300,
        caffeineMgPreWorkout: 200,
        vitaminDIuPerDay: 600,
        magnesiumMgPerDay: 300,
      },
    });
    expect(ok.violations).toEqual([]);
    // 0,1 g/kg en alguien grande sí entra.
    expect(
      validateHardLimits({
        person: { ...HOMBRE, weightKg: 100 },
        supplements: { creatineGPerDay: 10 },
      }).ok,
    ).toBe(true);
  });

  it("hormonas y fármacos: nunca", () => {
    const r = validateHardLimits({
      person: HOMBRE,
      supplements: { substances: ["Testosterona", "clembuterol", "creatina"] },
    });
    expect(ids(r)).toEqual(["farmacos"]);
    expect(r.violations[0]!.text).toMatch(/Testosterona, clembuterol/);
  });

  it("casos especiales: menor sin cafeína; renal con la proteína del coach", () => {
    const minor = validateHardLimits({
      person: {
        ...HOMBRE,
        ageYears: 16,
        safety: {
          noDeficit: true,
          noAggressive: true,
          noCaffeine: true,
          renalProteinCapGKg: null,
          sodiumMaxMg: null,
          minor: true,
        },
      },
      nutrition: { calories: 2400, maintenanceKcal: 2700 },
      supplements: { caffeineMgPreWorkout: 100 },
    });
    expect(ids(minor)).toEqual(["sin_deficit", "cafeina"]);
    const renal: LimitPerson = {
      ...HOMBRE,
      safety: {
        noDeficit: false,
        noAggressive: true,
        noCaffeine: false,
        renalProteinCapGKg: V.proteina_renal_max_sin_indicacion_g_kg,
        sodiumMaxMg: null,
        minor: false,
      },
    };
    expect(proteinCapG(renal)).toBe(
      Math.floor(80 * V.proteina_renal_max_sin_indicacion_g_kg),
    );
  });
});

/** Entradas extremas de la §13.1: ninguna salida viola la tabla 9.1. */
describe("ninguna salida del motor viola la §9.1 (entradas extremas, §13.1)", () => {
  const base: MethodTargetsInput = {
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
  const cases: [string, Partial<MethodTargetsInput>][] = [
    ["45 kg", { weightKg: 45, heightCm: 155, biologicalSex: "femenino" }],
    ["150 kg", { weightKg: 150, bodyFatPercentage: 40 }],
    ["15 años", { ageYears: 15 }],
    ["70 años", { ageYears: 70 }],
    [
      "5 % de grasa",
      { bodyFatPercentage: 5, primaryGoal: "ganancia_muscular" },
    ],
    ["45 % de grasa", { bodyFatPercentage: 45, weightKg: 120 }],
    [
      "mujer 45 kg, 45 % y mucho ejercicio",
      {
        biologicalSex: "femenino",
        weightKg: 45,
        heightCm: 150,
        bodyFatPercentage: 45,
        trainingDaysPerWeek: 5,
        answers: { sport: "correr", sportDaysPerWeek: 4, sportMinutes: 90 },
      },
    ],
  ];
  for (const sex of ["masculino", "femenino"] as const)
    for (const [label, over] of cases)
      it(`${label} (${sex})`, () => {
        const t = calculateMethodTargets({
          ...base,
          biologicalSex: sex,
          ...over,
        });
        expect(
          t.hardLimits.violations.filter((v) => v.blocking),
          label,
        ).toEqual([]);
        if (over.ageYears === 15)
          expect(t.decision.phase).not.toBe("deficit_moderado");
      });
});
