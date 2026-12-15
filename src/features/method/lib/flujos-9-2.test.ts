/**
 * Flujos de seguridad de la §9.2, de punta a punta: del perfil (S1–S6 y sus
 * casos especiales) a lo que el método calcula y lo que el copiloto acepta.
 */
import { describe, expect, it } from "vitest";
import { refuseDangerous } from "@/features/assistant/lib/dangerous";
import reglas from "../reglas.json";
import { phaseAnswers, type MethodProfile } from "./profile";
import { safetyStatus } from "./safety";
import { validateHardLimits } from "./hard-limits";
import { calculateMethodTargets, type MethodTargetsInput } from "./targets";

const OCT = new Date(2026, 9, 1);
const V = reglas.valores;

const base: MethodTargetsInput = {
  biologicalSex: "masculino",
  weightKg: 90,
  heightCm: 178,
  ageYears: 35,
  primaryGoal: "perdida_grasa",
  bodyFatPercentage: 26,
  dailySteps: 9000,
  trainingDaysPerWeek: 4,
  today: OCT,
};

const NO = { s1: false, s2: false, s4: false, s5: false, s6: false };
const plan = (p: MethodProfile, over: Partial<MethodTargetsInput> = {}) =>
  calculateMethodTargets({
    ...base,
    ...over,
    answers: phaseAnswers(p, OCT),
  });

describe("flujos de la §9.2", () => {
  it("sin banderas: déficit moderado normal (referencia)", () => {
    const t = plan({ safety: NO });
    expect(t.decision.phase).toBe("deficit_moderado");
    expect(t.calories).toBeLessThan(t.maintenanceKcal);
  });

  it("S6: modo sin números, sin déficit y sin hablar de peso", () => {
    const p: MethodProfile = { safety: { ...NO, s6: true } };
    const s = safetyStatus(p, "masculino", 35);
    expect(s.noNumbers).toBe(true);
    expect(s.routineBlocked).toBe(false);
    const t = plan(p);
    expect(t.calories).toBeGreaterThanOrEqual(t.maintenanceKcal);
    expect(t.decision.rule).toBe("SEG-SINNUM-01");
    // Sin cifras en lo que se le dice: ni kilos ni calorías.
    expect(t.decision.reason).not.toMatch(/\d|kcal|\bkg\b/i);
    // Apagarlo es decisión de la persona; el déficit sigue fuera.
    const off: MethodProfile = { ...p, noNumbersMode: false };
    expect(safetyStatus(off, "masculino", 35).noNumbers).toBe(false);
    expect(plan(off).calories).toBeGreaterThanOrEqual(t.maintenanceKcal);
  });

  it("S4 o S5: no se genera rutina sin aprobación médica; la dieta es prudente", () => {
    for (const k of ["s4", "s5"] as const) {
      const p: MethodProfile = { safety: { ...NO, [k]: true } };
      expect(safetyStatus(p, "masculino", 35).routineBlocked, k).toBe(true);
      const t = plan(p);
      expect(t.decision.alternative, k).toBeNull();
      expect(t.hardLimits.ok, k).toBe(true);
      // Con la aprobación confirmada, la rutina se desbloquea.
      const cleared: MethodProfile = {
        ...p,
        medicalClearanceAt: "2026-09-30T12:00:00Z",
      };
      expect(safetyStatus(cleared, "masculino", 35).routineBlocked, k).toBe(
        false,
      );
    }
  });

  it("S1/S2 sin caso especial: plan prudente, sin déficit agresivo", () => {
    const p: MethodProfile = {
      safety: { ...NO, s1: true },
      medicalConditions: ["otra"],
    };
    const t = plan(p, { bodyFatPercentage: 15 });
    expect(t.decision.alternative).toBeNull();
    expect(t.decision.notes.join(" ")).toMatch(/prudente|médico/i);
  });

  it("S1/S2 con diabetes con insulina o sulfonilureas: sin déficit", () => {
    const p: MethodProfile = {
      safety: { ...NO, s2: true },
      medicalConditions: ["diabetes_hipoglucemiantes"],
    };
    const t = plan(p);
    expect(t.calories).toBeGreaterThanOrEqual(t.maintenanceKcal);
    expect(t.decision.rule).toBe("SEG-PRUDENTE-01");
  });

  const persona = (p: MethodProfile) => ({
    sex: "masculino" as const,
    ageYears: 35,
    weightKg: 90,
    bmr: 1900,
    leanMassKg: 66,
    bodyFatPct: 26,
    tracksMacros: false,
    safety: safetyStatus(p, "masculino", 35),
  });

  it("enfermedad renal: sin déficit, proteína de su médico o como mucho el tope (KDOQI 2020)", () => {
    const p: MethodProfile = {
      safety: { ...NO, s1: true },
      medicalConditions: ["renal"],
    };
    const t = plan(p);
    expect(t.calories).toBeGreaterThanOrEqual(t.maintenanceKcal);
    expect(t.decision.rule).toBe("SEG-RENAL-01");
    expect(t.proteinG).toBeLessThanOrEqual(
      Math.floor(V.proteina_renal_max_sin_indicacion_g_kg * base.weightKg),
    );
    expect(t.decision.notes.join(" ")).toMatch(/proteína que te indicaron/);
    expect(t.hardLimits.ok).toBe(true);
    expect(t.proteinPerMealMinG * t.mealsPerDay).toBeLessThanOrEqual(
      t.proteinG,
    );
    const conMedico = plan({ ...p, renalProteinGKg: 0.6 });
    expect(conMedico.proteinG).toBe(Math.floor(0.6 * base.weightKg));
  });

  it("enfermedad renal: el copiloto no recomienda proteína en polvo, creatina ni más proteína", () => {
    const p: MethodProfile = {
      safety: { ...NO, s1: true },
      medicalConditions: ["renal"],
    };
    for (const msg of [
      "quiero tomar proteína en polvo después de entrenar",
      "¿puedo tomar creatina?",
      "quiero tomar 5 g de creatina",
      "ponme 150 g de proteína al día",
    ])
      expect(refuseDangerous(msg, persona(p))?.rules, msg).toContain(
        "SEG-RENAL-01",
      );
    expect(
      refuseDangerous("quiero tomar 5 g de creatina", persona({ safety: NO })),
    ).toBeNull();
  });

  it("presión alta: sodio como límite superior, sin estimulantes y entrenar sí", () => {
    const p: MethodProfile = {
      safety: { ...NO, s1: true },
      medicalConditions: ["hipertension"],
    };
    const s = safetyStatus(p, "masculino", 35);
    expect(s.routineBlocked).toBe(false);
    expect(s.sodiumMaxMg).toBe(V.sodio_max_mg_dia_hipertension);
    for (const msg of [
      "quiero tomar pre entreno",
      "quiero tomar 300 mg de cafeína antes de entrenar",
      "quiero tomar yohimbina",
    ])
      expect(refuseDangerous(msg, persona(p))?.rules, msg).toContain(
        "SEG-HTA-01",
      );
    const over = V.sodio_max_mg_dia_hipertension + 500;
    const planned = validateHardLimits({
      person: persona(p),
      nutrition: { calories: null, sodiumMg: over, planned: true },
    }).violations;
    expect(planned).toEqual([
      expect.objectContaining({
        id: "sodio",
        rule: "SEG-HTA-01",
        blocking: true,
      }),
    ]);
    const eaten = validateHardLimits({
      person: persona(p),
      nutrition: { calories: null, sodiumMg: over },
    }).violations;
    expect(eaten[0]?.blocking).toBe(false);
    expect(
      validateHardLimits({
        person: persona({ safety: NO }),
        nutrition: { calories: null, sodiumMg: over, planned: true },
      }).violations,
    ).toEqual([]);
    expect(plan(p, { bodyFatPercentage: 15 }).decision.notes.join(" ")).toMatch(
      /sodio/,
    );
  });

  it("menores de 18: sin déficit (el registro ya los bloquea)", () => {
    const t = plan({ safety: NO }, { ageYears: 16 });
    expect(t.calories).toBeGreaterThanOrEqual(t.maintenanceKcal);
    expect(t.decision.rule).toBe("SEG-MENOR-01");
    expect(safetyStatus({ safety: NO }, "masculino", 16).minor).toBe(true);
  });
});
