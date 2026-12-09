import { describe, expect, it } from "vitest";
import { parseMethodProfile, phaseAnswers } from "./profile";

describe("parseMethodProfile", () => {
  it("una respuesta rota vale lo mismo que no responder", () => {
    // Siempre sale en el formato 2 (ver profile-upgrade.test.ts).
    expect(parseMethodProfile({ sleepHours: "mucho" })).toEqual({
      formatVersion: 2,
    });
    expect(parseMethodProfile(null)).toEqual({ formatVersion: 2 });
  });
});

describe("phaseAnswers", () => {
  const today = new Date("2026-11-25T12:00:00Z");

  it("«acabo de terminar un déficit» vale unas 8 semanas", () => {
    expect(
      phaseAnswers(
        { justFinishedDeficit: true, phaseAnsweredAt: "2026-11-01T00:00:00Z" },
        today,
      ).justFinishedDeficit,
    ).toBe(true);
    expect(
      phaseAnswers(
        { justFinishedDeficit: true, phaseAnsweredAt: "2026-08-01T00:00:00Z" },
        today,
      ).justFinishedDeficit,
    ).toBe(false);
  });

  it("saber contar macros no caduca", () => {
    expect(
      phaseAnswers(
        { tracksMacros: true, phaseAnsweredAt: "2025-01-01T00:00:00Z" },
        today,
      ).tracksMacros,
    ).toBe(true);
  });
});

describe("origen del % de grasa", () => {
  it("todo menos DEXA es estimación (cinta/Marina, bioimpedancia, otro, sin dato)", () => {
    for (const m of ["bia", "marina", "otro", undefined] as const)
      expect(phaseAnswers({ bodyFatMethod: m }).bodyFatIsEstimate).toBe(true);
    expect(phaseAnswers({ bodyFatMethod: "dexa" }).bodyFatIsEstimate).toBe(
      false,
    );
  });
});
