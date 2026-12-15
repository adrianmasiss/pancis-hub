/**
 * Trasladadas del motor de julio (`onboarding/lib/nutrition-targets.test.ts`)
 * al unificar los motores en el paso 4: edad y Mifflin-St Jeor (NUT-001).
 */
import { describe, expect, it } from "vitest";
import { calculateAge, calculateBmr, normalizeActivityLevel } from "./energy";

describe("calculateAge", () => {
  it("calcula la edad cumplida", () => {
    expect(calculateAge(new Date("1996-03-15"), new Date("2026-07-19"))).toBe(
      30,
    );
  });

  it("no suma el año si aún no cumple", () => {
    expect(calculateAge(new Date("1996-12-31"), new Date("2026-07-19"))).toBe(
      29,
    );
  });

  it("maneja el día exacto del cumpleaños", () => {
    expect(calculateAge(new Date("1996-07-19"), new Date("2026-07-19"))).toBe(
      30,
    );
  });
});

describe("calculateBmr (Mifflin-St Jeor)", () => {
  it("hombre de 80 kg, 180 cm, 30 años", () => {
    // 10*80 + 6.25*180 - 5*30 + 5 = 1780
    expect(
      calculateBmr({
        biologicalSex: "masculino",
        weightKg: 80,
        heightCm: 180,
        ageYears: 30,
      }),
    ).toBe(1780);
  });

  it("mujer de 70 kg, 165 cm, 30 años", () => {
    // 10*70 + 6.25*165 - 5*30 - 161 = 1420.25 -> 1420
    expect(
      calculateBmr({
        biologicalSex: "femenino",
        weightKg: 70,
        heightCm: 165,
        ageYears: 30,
      }),
    ).toBe(1420);
  });

  it("el ejemplo de la Base §4 (§13.1): ~1 768 kcal", () => {
    expect(
      calculateBmr({
        biologicalSex: "masculino",
        weightKg: 80,
        heightCm: 178,
        ageYears: 30,
      }),
    ).toBe(1768);
  });
});

describe("normalizeActivityLevel (D-005)", () => {
  it("el «sedentario» de julio se lee como «ligero»", () => {
    expect(normalizeActivityLevel("sedentario")).toBe("ligero");
  });
  it("los demás pasan igual y lo desconocido es null", () => {
    expect(normalizeActivityLevel("moderado")).toBe("moderado");
    expect(normalizeActivityLevel("alto")).toBe("alto");
    expect(normalizeActivityLevel("otro")).toBeNull();
    expect(normalizeActivityLevel(null)).toBeNull();
  });
});
