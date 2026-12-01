import { describe, expect, it } from "vitest";
import {
  injuryListFrom,
  missingRequired,
  QUESTION_SECTIONS,
  requiredProgress,
} from "./questionnaire";
import { methodProfileSchema } from "./profile";

describe("cuestionario del método", () => {
  it("cada pregunta apunta a un campo del perfil del método", () => {
    const keys = Object.keys(methodProfileSchema.shape);
    for (const s of QUESTION_SECTIONS)
      for (const q of s.questions) expect(keys).toContain(q.key);
  });

  it("vacío: faltan todas las obligatorias; completo: ninguna", () => {
    expect(missingRequired({}).length).toBeGreaterThan(8);
    const completo = {
      currentPhase: "deficit",
      macrosTracking: "no",
      sessionMinutes: 60,
      equipment: "gym_completo",
      sport: "ninguno",
      stepsCommitment: true,
      sleepHours: 6,
      stress: "alto",
      cooking: "meal_prep",
      eatingOut: "seguido",
      budget: "sin_limite",
    } as const;
    expect(missingRequired(completo)).toEqual([]);
    const { done, total } = requiredProgress(completo);
    expect(done).toBe(total);
  });

  it("«No» cuenta como respuesta", () => {
    expect(
      missingRequired({ stepsCommitment: false }).map((q) => q.key),
    ).not.toContain("stepsCommitment");
  });
});

describe("injuryListFrom", () => {
  it("saca las zonas de lo que escribió", () => {
    expect(injuryListFrom("me duele la rodilla y a veces el hombro")).toEqual([
      "rodilla",
      "hombro",
    ]);
    expect(injuryListFrom("Molestia lumbar")).toEqual(["espalda baja"]);
    expect(injuryListFrom("ninguna")).toEqual([]);
    expect(injuryListFrom("")).toEqual([]);
  });
});
