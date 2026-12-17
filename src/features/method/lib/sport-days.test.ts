/**
 * D-P9-06 · Deporte con días fijos: se suma en sus días con el ajuste de
 * «deporte extra» (§4.6, el 50–75 % del gasto estimado) y el factor deja de
 * contarlo. Sin días, todo sigue con el factor híbrido.
 */
import { describe, expect, it } from "vitest";
import reglas from "../reglas.json";
import {
  autoSportAdjustment,
  scheduledSport,
  sportWeekdayIndexes,
  weekdayOf,
} from "./sport-days";
import { applyDayAdjustment } from "./day-adjustments";
import { calculateMethodTargets } from "./targets";
import { phaseAnswers, type MethodProfile, type Weekday } from "./profile";
import { weeklyPlan } from "./routine";

const V = reglas.valores;
const MARZO = new Date("2027-03-10T12:00:00");

const futbol = {
  sport: "deporte" as const,
  sportDetail: "fútbol",
  sportMinutes: 90,
  sportWeekdays: ["mar", "sab"] as Weekday[],
};

describe("deporte con días fijos", () => {
  it("solo con días, un deporte que se puede estimar y minutos", () => {
    expect(scheduledSport(futbol)).toEqual({
      met: "futbol_casual",
      minutes: 90,
      weekdays: ["mar", "sab"],
    });
    expect(scheduledSport({ ...futbol, sportWeekdays: [] })).toBeNull();
    expect(scheduledSport({ ...futbol, sportDetail: "esgrima" })).toBeNull();
    expect(scheduledSport({ ...futbol, sport: "cardio" })).toBeNull();
    // Sin minutos del deporte, los de la sesión de pesas.
    expect(
      scheduledSport({ ...futbol, sportMinutes: undefined, sessionMinutes: 60 })
        ?.minutes,
    ).toBe(60);
    expect(scheduledSport({ ...futbol, sportMinutes: undefined })).toBeNull();
    expect(sportWeekdayIndexes(futbol)).toEqual([1, 5]);
  });

  it("el ajuste solo cae en los días del deporte", () => {
    expect(weekdayOf("2027-03-09")).toBe("mar");
    expect(weekdayOf("2027-03-14")).toBe("dom");
    expect(autoSportAdjustment(futbol, "2027-03-09")).toEqual({
      extraMet: "futbol_casual",
      extraMinutes: 90,
    });
    expect(autoSportAdjustment(futbol, "2027-03-10")).toBeNull();
  });
});

describe("factor y total semanal (opción 1 de D-P9-06)", () => {
  const base = {
    formatVersion: 2,
    safety: {
      s1: false,
      s2: false,
      s3: false,
      s4: false,
      s5: false,
      s6: false,
    },
    injuryZones: [],
    stepsCommitment: true,
    sleepHours: 7.5,
    stress: "medio",
    goal: "ganar_musculo",
    experience: "2_5_anos",
    priorities: [],
    location: "gimnasio",
    bodyFatMethod: "dexa",
    sportDaysPerWeek: 2,
  } as unknown as MethodProfile;

  const CASOS = [
    {
      weightKg: 72,
      heightCm: 175,
      age: 25,
      sex: "masculino",
      days: 5,
      weekdays: ["mar", "sab"],
      minutes: 90,
      detail: "fútbol",
    },
    {
      weightKg: 80,
      heightCm: 178,
      age: 30,
      sex: "masculino",
      days: 4,
      weekdays: ["mar", "jue", "sab"],
      minutes: 60,
      detail: "fútbol",
    },
    {
      weightKg: 62,
      heightCm: 165,
      age: 28,
      sex: "femenino",
      days: 3,
      weekdays: ["mar", "jue", "dom"],
      minutes: 60,
      detail: "correr",
    },
    {
      weightKg: 72,
      heightCm: 175,
      age: 25,
      sex: "masculino",
      days: 4,
      weekdays: ["sab"],
      minutes: 90,
      detail: "fútbol",
    },
  ] as const;

  const targetsFor = (c: (typeof CASOS)[number], profile: MethodProfile) =>
    calculateMethodTargets({
      biologicalSex: c.sex,
      weightKg: c.weightKg,
      heightCm: c.heightCm,
      ageYears: c.age,
      activityLevel: "moderado",
      dailySteps: 8000,
      trainingDaysPerWeek: c.days,
      primaryGoal: "ganancia_muscular",
      bodyFatPercentage: 15,
      answers: phaseAnswers(profile, MARZO),
      today: MARZO,
    });

  // Una semana de marzo de 2027: lunes 8 a domingo 14.
  const WEEK = ["08", "09", "10", "11", "12", "13", "14"].map(
    (d) => `2027-03-${d}`,
  );

  it.each(
    CASOS.map((c) => [`${c.detail} ${c.weekdays.join(",")}`, c] as const),
  )(
    "%s: sin días se queda el híbrido; con días, el factor sin deporte y la semana entre el 50 % y el 100 % del deporte",
    (_, c) => {
      const sport = {
        sport: "deporte" as const,
        sportDetail: c.detail,
        sportMinutes: c.minutes,
      };
      const hybrid = targetsFor(c, { ...base, ...sport });
      const none = targetsFor(c, { ...base, sport: "ninguno" });
      const profile = {
        ...base,
        ...sport,
        sportWeekdays: [...c.weekdays],
      } as MethodProfile;
      const withDays = targetsFor(c, profile);

      // Sin días: el factor híbrido de siempre.
      expect(hybrid.activityFactor).toBe(V.factor_actividad.hibrido);
      // Con días: el factor de sus pasos y pesas, como si no hiciera deporte.
      expect(withDays.activityFactor).toBe(none.activityFactor);
      expect(withDays.calories).toBe(none.calories);
      expect(withDays.factorReason).toMatch(/se suma en sus días/);

      // La semana real con el ajuste automático de cada día.
      let week = 0;
      let gross = 0;
      for (const date of WEEK) {
        const auto = autoSportAdjustment(
          { ...profile, sessionMinutes: undefined },
          date,
        );
        const day = applyDayAdjustment(
          {
            calories: withDays.calories,
            proteinG: withDays.proteinG,
            carbohydrateG: withDays.carbohydrateG,
            fatG: withDays.fatG,
          },
          auto,
          c.weightKg,
        );
        week += day.targets.calories;
        gross += day.extra?.estimatedKcal ?? 0;
        // La proteína nunca cambia por el deporte.
        expect(day.targets.proteinG).toBe(withDays.proteinG);
      }
      expect(gross).toBeGreaterThan(0);
      const plain = 7 * withDays.calories;
      // Ni sin el deporte ni contado dos veces: entre el 50 % y el 100 %.
      expect(week).toBeGreaterThanOrEqual(plain + 0.5 * gross - 1);
      expect(week).toBeLessThanOrEqual(plain + gross);
      expect(week).toBeLessThan(7 * hybrid.calories + gross * 0.5);
    },
  );
});

describe("la semana pone el deporte en sus días", () => {
  it("martes y sábado, con el aviso de que se suma en «Hoy»", () => {
    const plan = weeklyPlan({
      dayNames: ["Torso A", "Pierna A", "Torso B", "Pierna B"],
      phase: "mantenimiento",
      sport: "deporte",
      sportDays: 2,
      weekdays: [0, 2, 3, 4],
      sportWeekdays: [1, 5],
    });
    const sportOn = plan.days
      .map((d, i) => (d.cardio.some((c) => c.kind === "deporte") ? i : -1))
      .filter((i) => i >= 0);
    expect(sportOn).toEqual([1, 5]);
    expect(plan.notes.join(" ")).toMatch(/se suma a las calorías de sus días/);
  });
});
