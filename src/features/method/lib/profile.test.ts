import { describe, expect, it } from "vitest";
import { parseMethodProfile, phaseAnswers } from "./profile";

describe("parseMethodProfile", () => {
  it("una respuesta rota vale lo mismo que no responder", () => {
    expect(parseMethodProfile({ sleepHours: "mucho" })).toEqual({});
    expect(parseMethodProfile(null)).toEqual({});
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
