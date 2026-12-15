import { describe, expect, it } from "vitest";
import { questionnaireSchema } from "./routine-generation";

describe("questionnaireSchema", () => {
  it("acepta de 2 a 5 días (especificación §5.1)", () => {
    const base = {
      goal: "hipertrofia",
      level: "intermedio",
      equipment: ["gimnasio"],
      emphasis: [],
    };
    const ok = (daysPerWeek: number) =>
      questionnaireSchema.safeParse({ ...base, daysPerWeek }).success;
    expect(ok(1)).toBe(false);
    expect(ok(2)).toBe(true);
    expect(ok(4)).toBe(true);
    expect(ok(5)).toBe(true);
    expect(ok(6)).toBe(false);
  });
});
