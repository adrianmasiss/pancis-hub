import { describe, expect, it } from "vitest";
import reglas from "../reglas.json";

const V = reglas.valores;
import { clearanceAfter, missingSafety, safetyStatus } from "./safety";

const NO = { s1: false, s2: false, s3: false, s4: false, s5: false, s6: false };

describe("seguridad S1–S6 (§3.3, §9.2)", () => {
  it("S3 solo cuenta para mujeres", () => {
    expect(missingSafety({ ...NO, s3: undefined }, "masculino")).toEqual([]);
    expect(missingSafety({ ...NO, s3: undefined }, "femenino")).toEqual(["s3"]);
    expect(missingSafety(undefined, "masculino")).toEqual([
      "s1",
      "s2",
      "s4",
      "s5",
      "s6",
    ]);
  });

  it("todo «no»: sin bloqueos", () => {
    const s = safetyStatus({ safety: NO }, "femenino");
    expect(s).toMatchObject({
      complete: true,
      anyYes: false,
      routineBlocked: false,
      noDeficit: false,
    });
  });

  it("S4 o S5: sin rutina hasta confirmar la aprobación médica", () => {
    for (const k of ["s4", "s5"] as const) {
      const s = safetyStatus({ safety: { ...NO, [k]: true } }, "masculino");
      expect(s.routineBlocked).toBe(true);
      // La dieta no se bloquea: plan prudente, sin déficit agresivo.
      expect(s.noDeficit).toBe(false);
      expect(s.prudentPlan).toBe(true);
      expect(s.noAggressive).toBe(true);
      const ok = safetyStatus(
        { safety: { ...NO, [k]: true }, medicalClearanceAt: "2026-12-07" },
        "masculino",
      );
      expect(ok.routineBlocked).toBe(false);
    }
  });

  it("embarazo (S3): entrenar con aprobación médica y sin déficit", () => {
    const s = safetyStatus({ safety: { ...NO, s3: true } }, "femenino");
    expect(s.routineBlocked).toBe(true);
    expect(s.noDeficit).toBe(true);
  });

  it("S6: modo sin números y sin déficit, pero sí rutina", () => {
    const s = safetyStatus({ safety: { ...NO, s6: true } }, "masculino");
    expect(s).toMatchObject({
      noNumbers: true,
      noDeficit: true,
      routineBlocked: false,
    });
  });

  it("S1/S2: plan prudente; las casillas viejas siguen contando", () => {
    expect(
      safetyStatus({ safety: { ...NO, s1: true } }, null).prudentPlan,
    ).toBe(true);
    expect(
      safetyStatus({ medical: { condition: true } }, null).prudentPlan,
    ).toBe(true);
    expect(
      safetyStatus({ medical: { pregnant: true } }, null).routineBlocked,
    ).toBe(true);
  });

  it("S1/S2 sin caso especial: déficit permitido (moderado), sin el agresivo", () => {
    const s = safetyStatus(
      { safety: { ...NO, s2: true }, medicalConditions: ["otra"] },
      "masculino",
    );
    expect(s).toMatchObject({
      noDeficit: false,
      prudentPlan: true,
      noAggressive: true,
      conditionsMissing: false,
    });
    // Sin decir todavía cuál: se pregunta.
    expect(
      safetyStatus({ safety: { ...NO, s1: true } }, null).conditionsMissing,
    ).toBe(true);
  });

  it("casos especiales de S1/S2 (§9.2)", () => {
    const st = (
      c: ("diabetes_hipoglucemiantes" | "hipertension" | "renal")[],
    ) =>
      safetyStatus({ safety: { ...NO, s1: true }, medicalConditions: c }, null);
    expect(st(["diabetes_hipoglucemiantes"])).toMatchObject({
      noDeficit: true,
      noDeficitReason: "diabetes",
      prudentPlan: false,
    });
    expect(st(["hipertension"])).toMatchObject({
      noDeficit: false,
      noCaffeine: true,
      sodiumMaxMg: V.sodio_max_mg_dia_hipertension,
      routineBlocked: false,
    });
    expect(st(["renal"])).toMatchObject({
      noDeficit: true,
      noDeficitReason: "renal",
      renalProteinCapGKg: V.proteina_renal_max_sin_indicacion_g_kg,
      renalProteinMissing: true,
    });
    // La cifra de su médico manda.
    expect(
      safetyStatus(
        {
          safety: { ...NO, s1: true },
          medicalConditions: ["renal"],
          renalProteinGKg: 0.6,
        },
        null,
      ),
    ).toMatchObject({ renalProteinCapGKg: 0.6, renalProteinMissing: false });
    // Las casillas solo cuentan con S1 o S2.
    expect(
      safetyStatus({ safety: NO, medicalConditions: ["renal"] }, null)
        .renalProteinCapGKg,
    ).toBeNull();
  });

  it("S6: la persona puede apagar el modo sin números, el déficit sigue fuera", () => {
    const s = safetyStatus(
      { safety: { ...NO, s6: true }, noNumbersMode: false },
      null,
    );
    expect(s).toMatchObject({
      offerNoNumbers: true,
      noNumbers: false,
      noDeficit: true,
      noDeficitReason: "s6",
    });
  });

  it("menores de 18: sin déficit ni agresivo y sin cafeína (red bajo el bloqueo del registro)", () => {
    const s = safetyStatus({ safety: NO }, "masculino", 15);
    expect(s).toMatchObject({
      minor: true,
      noDeficit: true,
      noDeficitReason: "menor",
      noAggressive: true,
      noCaffeine: true,
    });
    expect(safetyStatus({ safety: NO }, "masculino", 18).minor).toBe(false);
  });

  it("marcar S3/S4/S5 de nuevo anula una aprobación anterior", () => {
    expect(
      clearanceAfter(NO, { ...NO, s4: true }, "2026-01-01"),
    ).toBeUndefined();
    expect(
      clearanceAfter({ ...NO, s4: true }, { ...NO, s4: true }, "2026-01-01"),
    ).toBe("2026-01-01");
    expect(clearanceAfter(NO, { ...NO, s1: true }, "2026-01-01")).toBe(
      "2026-01-01",
    );
  });
});
