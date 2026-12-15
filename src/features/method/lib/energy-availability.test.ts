/**
 * SEG-DE-01. Las pruebas útiles de `onboarding/lib/energy-availability.test.ts`
 * (motor de julio) trasladadas al módulo del método, más las decisiones 5 y 6
 * del 2026-12-07 (masa libre de grasa y MET del Compendio 2024).
 */
import { describe, expect, it } from "vitest";
import reglas from "../reglas.json";
import {
  EA_ALERT,
  calculateEnergyAvailability,
  classifyEnergyAvailability,
  estimateExercise,
  exerciseKcalPerDay,
  fatFreeMass,
  minimumCaloriesForEnergyAvailability,
  watchKcalCounted,
} from "./energy-availability";

const V = reglas.valores;

describe("umbral", () => {
  it("sale de reglas.json (30), y el 45 «óptimo» sin fuente ya no existe", () => {
    expect(EA_ALERT).toBe(V.disponibilidad_energetica_alerta_kcal_kg_mlg);
    expect(EA_ALERT).toBe(30);
  });
  it("menos de 30 es baja; 30 o más, adecuada", () => {
    expect(classifyEnergyAvailability(29.9)).toBe("baja");
    expect(classifyEnergyAvailability(30)).toBe("adecuada");
  });
});

describe("calculateEnergyAvailability", () => {
  /** El caso del claim NUT-008, que el piso viejo (basal × 1,1) dejaba pasar. */
  it("reproduce el caso que el piso anterior dejaba pasar", () => {
    const r = calculateEnergyAvailability({
      caloriesTarget: 1485,
      exerciseKcalPerDay: 400,
      fatFreeMassKg: 45,
    })!;
    expect(r.value).toBeCloseTo(24.1, 1);
    expect(r.status).toBe("baja");
    // 30 × 45 + 400 = 1750 → faltan 265
    expect(r.missingKcal).toBe(265);
  });

  it("las mismas calorías cruzan el umbral según cuánto se entrene", () => {
    const base = { caloriesTarget: 2000, fatFreeMassKg: 50 };
    expect(
      calculateEnergyAvailability({ ...base, exerciseKcalPerDay: 100 })!.status,
    ).toBe("adecuada");
    expect(
      calculateEnergyAvailability({ ...base, exerciseKcalPerDay: 550 })!.status,
    ).toBe("baja");
  });

  it("null sin masa libre de grasa o con entradas inválidas", () => {
    const ok = {
      caloriesTarget: 2000,
      exerciseKcalPerDay: 300,
      fatFreeMassKg: 50,
    };
    expect(calculateEnergyAvailability({ ...ok, fatFreeMassKg: 0 })).toBeNull();
    expect(
      calculateEnergyAvailability({ ...ok, caloriesTarget: 0 }),
    ).toBeNull();
    expect(
      calculateEnergyAvailability({ ...ok, exerciseKcalPerDay: -1 }),
    ).toBeNull();
  });

  it("el piso correcto sí descuenta el ejercicio", () => {
    expect(minimumCaloriesForEnergyAvailability(45, 0)).toBe(1350);
    expect(minimumCaloriesForEnergyAvailability(45, 400)).toBe(1750);
    expect(minimumCaloriesForEnergyAvailability(0, 400)).toBeNull();
  });
});

describe("masa libre de grasa (decisión 5)", () => {
  it("sin % de grasa no se calcula: nunca se infiere solo del peso", () => {
    expect(fatFreeMass({ weightKg: 70, bodyFatPct: null })).toBeNull();
  });
  it("con un % medido (DEXA) se usa tal cual y se marca aproximada", () => {
    const m = fatFreeMass({ weightKg: 80, bodyFatPct: 20 })!;
    expect(m.kg).toBe(64);
    expect(m.approximate).toBe(true);
  });
  it("con un % estimado se restan los puntos de reglas.json (más masa magra)", () => {
    const m = fatFreeMass({
      weightKg: 80,
      bodyFatPct: 20,
      bodyFatIsEstimate: true,
    })!;
    expect(m.bodyFatUsedPct).toBe(
      20 - V.masa_magra_estimada_resta_puntos_grasa,
    );
    expect(m.kg).toBe(67.2);
  });
});

describe("gasto del ejercicio (decisión 6, Compendio 2024)", () => {
  it("kcal = MET × kg × h, promediado por día", () => {
    // 3,5 × 80 × 1 h × 4 / 7 = 160
    expect(
      exerciseKcalPerDay(
        [{ met: "pesas_8_15_reps", minutesPerSession: 60, sessionsPerWeek: 4 }],
        80,
      ),
    ).toBe(160);
  });
  it("del reloj cuenta el 50–75 %", () => {
    expect(watchKcalCounted(400)).toEqual({ min: 200, max: 300 });
  });
  it("el pádel usa el MET del tenis y lo dice", () => {
    const e = estimateExercise({
      weightKg: 70,
      trainingDaysPerWeek: 3,
      sessionMinutes: 60,
      sport: "deporte",
      sportDetail: "Pádel",
      sportDaysPerWeek: 2,
    });
    expect(e.activities.map((a) => a.met)).toEqual([
      "pesas_8_15_reps",
      "padel",
    ]);
    expect(e.notes.join(" ")).toMatch(/tenis/);
  });
  it("con la duración del deporte usa esos minutos, no los de las pesas", () => {
    const e = estimateExercise({
      weightKg: 70,
      trainingDaysPerWeek: 3,
      sessionMinutes: 60,
      sport: "deporte",
      sportDetail: "fútbol",
      sportDaysPerWeek: 2,
      sportMinutes: 90,
    });
    expect(e.activities[1]).toEqual({
      met: "futbol_casual",
      minutesPerSession: 90,
      sessionsPerWeek: 2,
    });
    // (3,5×70×1×3 + 7×70×1,5×2) ÷ 7 = 315
    expect(e.kcalPerDay).toBe(315);
    expect(e.notes.join(" ")).toMatch(/90 min/);
  });
  it("el gasto del reloj reemplaza la estimación y cuenta el extremo alto del 50–75 %", () => {
    const e = estimateExercise({
      weightKg: 70,
      trainingDaysPerWeek: 3,
      sessionMinutes: 60,
      watchKcalPerDay: 600,
    });
    expect(e.kcalPerDay).toBe(450);
    expect(e.activities).toEqual([]);
    expect(e.notes.join(" ")).toMatch(/300–450/);
  });
  it("un deporte que no se reconoce queda sin estimar, dicho", () => {
    const e = estimateExercise({
      weightKg: 70,
      trainingDaysPerWeek: 3,
      sessionMinutes: 60,
      sport: "deporte",
      sportDetail: "esgrima",
      sportDaysPerWeek: 2,
    });
    expect(e.activities).toHaveLength(1);
    expect(e.notes.join(" ")).toMatch(/No pudimos estimar/);
  });
});
