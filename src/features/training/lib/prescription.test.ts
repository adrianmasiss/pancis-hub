import { describe, expect, it } from "vitest";
import {
  isCompound,
  recommendPrescription,
  formatPrescription,
} from "@/features/training/lib/prescription";
import type { BiomechanicalExercise } from "@/features/training/lib/biomechanics";

const sentadilla: BiomechanicalExercise = {
  id: "1",
  name: "Sentadilla con barra",
  primaryMuscle: "cuadriceps",
  secondaryMuscles: ["gluteos"],
  movementPattern: "sentadilla",
  equipment: "barra",
  difficulty: "intermedio",
  joints: ["cadera", "rodilla", "tobillo"],
  resistanceProfile: "ascendente",
  hardestPoint: null,
  stability: 4,
  rangeOfMotion: 9,
  technicalDemand: 7,
  systemicFatigue: 9,
  progressionEase: 8,
  isUnilateral: false,
  commonErrors: [],
  techniqueCues: [],
  imageUrl: null,
  imageEndUrl: null,
};

const curl: BiomechanicalExercise = {
  ...sentadilla,
  id: "2",
  name: "Curl de biceps",
  primaryMuscle: "biceps",
  secondaryMuscles: [],
  movementPattern: "flexion de codo",
  joints: ["codo"],
  stability: 7,
  rangeOfMotion: 7,
  technicalDemand: 2,
  systemicFatigue: 2,
  progressionEase: 7,
};

describe("isCompound", () => {
  it("distingue compuesto de aislamiento por articulaciones y fatiga", () => {
    expect(isCompound(sentadilla)).toBe(true);
    expect(isCompound(curl)).toBe(false);
  });
});

describe("recommendPrescription · Método AMS", () => {
  const ctx = { goal: "hipertrofia", experience: "intermedio" } as const;

  it("2 series de 6–10 cerca del fallo", () => {
    const p = recommendPrescription(sentadilla, ctx);
    expect(p).toMatchObject({ sets: 2, repsMin: 6, repsMax: 10 });
    expect(p.rir).toBeGreaterThanOrEqual(0);
    expect(p.rir).toBeLessThanOrEqual(2);
  });

  it("descansa 3–5 min en compuestos y 2–3 min en aislados", () => {
    const compuesto = recommendPrescription(sentadilla, ctx).restSeconds;
    const aislado = recommendPrescription(curl, ctx).restSeconds;
    expect(compuesto).toBeGreaterThanOrEqual(180);
    expect(compuesto).toBeLessThanOrEqual(300);
    expect(aislado).toBeGreaterThanOrEqual(120);
    expect(aislado).toBeLessThanOrEqual(180);
  });

  it("el objetivo no cambia el esquema", () => {
    const base = recommendPrescription(sentadilla, ctx);
    for (const goal of ["fuerza", "recomposicion", "resistencia"] as const) {
      const p = recommendPrescription(sentadilla, { ...ctx, goal });
      expect([p.sets, p.repsMin, p.repsMax, p.rir, p.restSeconds]).toEqual([
        base.sets,
        base.repsMin,
        base.repsMax,
        base.rir,
        base.restSeconds,
      ]);
    }
  });

  it("brazos pesados: 5–10 reps", () => {
    expect(recommendPrescription(curl, ctx)).toMatchObject({
      repsMin: 5,
      repsMax: 10,
    });
  });

  it("avanzados en 5–8", () => {
    expect(
      recommendPrescription(sentadilla, { ...ctx, experience: "avanzado" }),
    ).toMatchObject({ repsMin: 5, repsMax: 8 });
  });

  it("un principiante se queda a 2 del fallo y se le explica", () => {
    const novato = recommendPrescription(curl, {
      ...ctx,
      experience: "principiante",
    });
    expect(novato.rir).toBe(2);
    expect(novato.reasons.some((r) => r.includes("técnica"))).toBe(true);
  });

  it("variante: 3 series si el músculo no llega a ~10 semanales", () => {
    expect(
      recommendPrescription(sentadilla, { ...ctx, weeklySetsForMuscle: 6 })
        .sets,
    ).toBe(3);
    expect(
      recommendPrescription(sentadilla, { ...ctx, weeklySetsForMuscle: 12 })
        .sets,
    ).toBe(2);
  });

  it("nunca baja de 2 min de descanso ni pasa de 2 RIR", () => {
    for (const experience of [
      "principiante",
      "intermedio",
      "avanzado",
    ] as const)
      for (const ejercicio of [sentadilla, curl]) {
        const p = recommendPrescription(ejercicio, { ...ctx, experience });
        expect(p.restSeconds).toBeGreaterThanOrEqual(120);
        expect(p.rir).toBeLessThanOrEqual(2);
      }
  });

  it("avisa que las series de un unilateral son por lado", () => {
    const zancadas = recommendPrescription(
      { ...sentadilla, isUnilateral: true },
      ctx,
    );
    expect(zancadas.reasons.some((r) => r.includes("POR LADO"))).toBe(true);
  });

  it("explica la doble progresión", () => {
    const result = recommendPrescription(sentadilla, ctx);
    expect(result.progression).toContain("Doble progresión");
    expect(result.progression).toContain("10");
  });
});

describe("formatPrescription", () => {
  it("resume el esquema en una linea", () => {
    const text = formatPrescription(
      recommendPrescription(sentadilla, {
        goal: "hipertrofia",
        experience: "intermedio",
      }),
    );
    expect(text).toMatch(/^\d x \d+-\d+ · RIR \d · \d+s$/);
  });
});
