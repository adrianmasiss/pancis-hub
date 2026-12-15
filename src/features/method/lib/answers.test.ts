import { describe, expect, it } from "vitest";
import {
  answersFromRows,
  emphasisFrom,
  laggingFrom,
  restrictionsFrom,
  splitAnswers,
} from "./answers";
import { routineRequestFrom } from "./routine-request";

const ROW = {
  display_name: "Ana",
  birth_date: "1995-03-10",
  biological_sex: "femenino",
  height_cm: 165,
  primary_goal: "perdida_grasa",
  experience_level: "avanzado",
  training_days_per_week: 4,
  activity_level: "moderado",
  daily_steps: 9000,
  meals_per_day: 4,
  usual_training_time: "18:30:00",
  method_profile: { lagging: "pierna_gluteo", answeredAt: "2026-11-01" },
  onboarding_completed_at: "2026-11-01",
};

describe("respuestas desde lo guardado (precarga, §3.0)", () => {
  const a = answersFromRows(
    ROW,
    { weight_kg: 62, body_fat_percentage: 26, source: "inbody", waist_cm: 70 },
    [
      { preference_type: "restriccion", value: "Sin cerdo" },
      { preference_type: "restriccion", value: "no como res" },
      { preference_type: "alergia", value: "maní" },
      { preference_type: "alimento_no_deseado", value: "hígado" },
    ],
  );

  it("columnas → formato de la especificación", () => {
    expect(a.goal).toBe("perder_grasa");
    expect(a.experience).toBe("2_5_anos"); // el tramo más prudente de «avanzado»
    expect(a.job).toBe("de_pie");
    expect(a.schedule).toEqual({ train: "18:30" });
    expect(a.trainingDaysPerWeek).toBe(4);
    expect(a.priorities).toEqual(["pierna", "gluteo"]);
  });

  it("medición y restricciones", () => {
    expect(a.weightKg).toBe(62);
    expect(a.bodyFatPct).toBe(26);
    expect(a.bodyFatSource).toBe("inbody");
    expect(a.restrictions).toEqual(["sin_cerdo"]);
    expect(a.otherRestrictions).toBe("no como res");
    expect(a.allergies).toBe("maní");
  });

  it("registrado sin restricciones = «Como de todo» (respondida)", () => {
    expect(restrictionsFrom([]).restrictions).toEqual([]);
    expect(answersFromRows(ROW, null, []).restrictions).toEqual([]);
    expect(
      answersFromRows({ ...ROW, onboarding_completed_at: null }, null, [])
        .restrictions,
    ).toBeUndefined();
  });

  it("al guardar, cada dato vuelve a su lugar", () => {
    const { columns, method } = splitAnswers(a);
    expect(columns).toMatchObject({
      display_name: "Ana",
      height_cm: 165,
      primary_goal: "perdida_grasa",
      activity_level: "moderado",
      usual_training_time: "18:30",
      meals_per_day: 4,
    });
    expect(method).not.toHaveProperty("weightKg");
    expect(method).not.toHaveProperty("restrictions");
    expect(method.goal).toBe("perder_grasa");
  });
});

describe("prioridades → generador de hoy", () => {
  it("grupo rezagado y énfasis", () => {
    expect(laggingFrom(["brazos", "pecho"])).toBe("brazos");
    expect(laggingFrom(["espalda"])).toBe("torso_v");
    expect(laggingFrom(["gluteo"])).toBe("pierna_gluteo");
    expect(laggingFrom([])).toBe("ninguno");
    expect(emphasisFrom(["brazos", "pierna"])).toEqual([
      "biceps",
      "triceps",
      "cuadriceps",
      "isquios",
    ]);
  });

  it("5 días se piden como 5 (§5.1); sin señales de alarma no hay aviso", () => {
    const { request, notice } = routineRequestFrom(
      {
        trainingDaysPerWeek: 5,
        experience: "mas_5_anos",
        injuryZones: ["hombro"],
        injuryMovements: "press militar",
        priorities: ["hombros"],
      },
      [{ items: ["mancuernas", "bandas_elasticas"] }],
      [],
    );
    expect(request.daysPerWeek).toBe(5);
    expect(notice).toBeNull();
    expect(request.level).toBe("avanzado");
    expect(request.equipment).toEqual(["mancuernas", "bandas"]);
    expect(request.limitations).toBe(
      "Molestias en: hombro. Le molesta: press militar.",
    );
  });
  it("5 días con poco sueño o sin experiencia: se sugiere 4 antes de confirmar", () => {
    const tired = routineRequestFrom(
      { trainingDaysPerWeek: 5, experience: "2_5_anos", sleepHours: 5 },
      [],
      [],
    );
    expect(tired.request.daysPerWeek).toBe(5);
    expect(tired.notice).toMatch(/4 días/);
    const novice = routineRequestFrom(
      { trainingDaysPerWeek: 5, experience: "menos_6_meses" },
      [],
      [],
    );
    expect(novice.notice).toMatch(/meses de experiencia/);
  });
});
