import { describe, expect, it } from "vitest";
import type { ProfileAnswers } from "./answers";
import {
  completeness,
  describe as describeAnswer,
  injuryListFrom,
  injuryListFromZones,
  missingFor,
  missingRequired,
  STEPS,
  stepsToWalk,
  summaryFor,
} from "./questionnaire";
import { methodProfileSchema } from "./profile";

const COLUMN_KEYS = [
  "displayName",
  "birthDate",
  "biologicalSex",
  "heightCm",
  "weightKg",
  "bodyFatPct",
  "dailySteps",
  "mealsPerDay",
  "trainingDaysPerWeek",
  "restrictions",
  "otherRestrictions",
  "allergies",
  "waistCm",
  "neckCm",
  "inventory",
  "s1",
  "s2",
  "s3",
  "s4",
  "s5",
  "s6",
];

const SAFE = {
  s1: false,
  s2: false,
  s3: false,
  s4: false,
  s5: false,
  s6: false,
};

/** Alguien que ya respondió todo lo obligatorio de rutina y dieta. */
const COMPLETO: ProfileAnswers = {
  biologicalSex: "masculino",
  safety: SAFE,
  goal: "recomposicion",
  pace: "sostenible",
  experience: "6_24_meses",
  trainingDaysPerWeek: 4,
  trainingDays: ["lun", "mar", "jue", "vie"],
  sessionMinutes: 60,
  location: "gimnasio",
  injuryZones: [],
  priorities: ["espalda"],
  sport: "ninguno",
  stepsCommitment: true,
  mealsPerDay: 4,
  schedule: { wake: "06:00", train: "18:00", sleep: "22:30" },
};
const GYM = { inventoryLocations: ["gimnasio" as const] };

describe("catálogo de preguntas (§3)", () => {
  it("cada pregunta escribe un campo del perfil o de las columnas", () => {
    const keys = [...Object.keys(methodProfileSchema.shape), ...COLUMN_KEYS];
    for (const steps of Object.values(STEPS))
      for (const s of steps)
        for (const q of s.questions) expect(keys).toContain(q.key);
  });

  it("el registro pide los datos de la tabla 3.0 y S1–S6", () => {
    const ns = STEPS.registro.flatMap((s) => s.questions.map((q) => q.n));
    for (const n of [
      "1",
      "2",
      "3",
      "4",
      "5",
      "16",
      "17",
      "S1",
      "S2",
      "S3",
      "S4",
      "S5",
      "S6",
    ])
      expect(ns).toContain(n);
  });

  it("la rutina pide 6, 8–15 y la dieta 6, 7 y 18", () => {
    const rutina = STEPS.rutina.flatMap((s) => s.questions.map((q) => q.n));
    for (const n of [
      "6",
      "8",
      "9",
      "10",
      "11",
      "12",
      "13",
      "14",
      "15",
      "20",
      "21",
      "22",
      "23",
    ])
      expect(rutina).toContain(n);
    const dieta = STEPS.dieta.flatMap((s) => s.questions.map((q) => q.n));
    for (const n of ["6", "7", "18", "19", "24", "25", "26", "27", "28"])
      expect(dieta).toContain(n);
  });

  it("S6 se pregunta con cuidado, sin la palabra «trastorno»", () => {
    const s6 = STEPS.registro
      .flatMap((s) => s.questions)
      .find((q) => q.n === "S6")!;
    expect(s6.label).toMatch(/relación difícil con la comida/);
    expect(s6.label).not.toMatch(/trastorno/i);
  });
});

describe("qué falta y qué se pregunta", () => {
  it("vacío: falta casi todo; completo: nada", () => {
    expect(missingFor("rutina", {}).length).toBeGreaterThan(8);
    expect(missingFor("rutina", COMPLETO, GYM)).toEqual([]);
    expect(missingFor("dieta", COMPLETO)).toEqual([]);
    expect(missingRequired(COMPLETO, GYM)).toEqual([]);
  });

  it("«No» y «Ninguna» cuentan como respuesta", () => {
    const a = { ...COMPLETO, stepsCommitment: false, injuryZones: [] };
    expect(missingFor("dieta", a).map((q) => q.key)).not.toContain(
      "stepsCommitment",
    );
    expect(missingFor("rutina", a, GYM).map((q) => q.key)).not.toContain(
      "injuryZones",
    );
  });

  it("S3 solo se pregunta a mujeres", () => {
    const sinS3 = { ...COMPLETO, safety: { ...SAFE, s3: undefined } };
    expect(missingFor("rutina", sinS3, GYM)).toEqual([]);
    const mujer = { ...sinS3, biologicalSex: "femenino" as const };
    expect(missingFor("rutina", mujer, GYM).map((q) => q.key)).toEqual(["s3"]);
  });

  it("adaptativas: sin deporte no pregunta días ni intensidad", () => {
    expect(missingFor("rutina", COMPLETO, GYM)).toEqual([]);
    const conDeporte = { ...COMPLETO, sport: "deporte" as const };
    expect(missingFor("rutina", conDeporte, GYM).map((q) => q.key)).toEqual([
      "sportDaysPerWeek",
      "sportIntensity",
    ]);
  });

  it("ritmo rápido exige macros, sueño y estrés (requisitos del agresivo)", () => {
    const rapido = { ...COMPLETO, pace: "rapido" as const };
    expect(missingFor("dieta", rapido).map((q) => q.key)).toEqual([
      "macrosTracking",
      "sleepHours",
      "stress",
    ]);
  });

  it("sin inventario guardado, el equipo falta", () => {
    expect(missingFor("rutina", COMPLETO).map((q) => q.key)).toEqual([
      "inventory",
    ]);
    const ambos = { ...COMPLETO, location: "ambos" as const };
    expect(missingFor("rutina", ambos, GYM).map((q) => q.key)).toEqual([
      "inventory",
    ]);
  });

  it("hasta 2 prioridades", () => {
    const q = STEPS.rutina
      .flatMap((s) => s.questions)
      .find((x) => x.key === "priorities")!;
    expect(q.input.type === "multi" && q.input.max).toBe(2);
  });
});

describe("«¿algo cambió?» (§3.0)", () => {
  it("si no falta nada, no recorre pasos: va directo al resumen", () => {
    expect(stepsToWalk("rutina", COMPLETO, GYM)).toEqual([]);
  });

  it("solo recorre los pasos con algo que falta", () => {
    const a = {
      ...COMPLETO,
      trainingDays: undefined,
      safety: { ...SAFE, s4: undefined, s5: undefined },
      confirmedAt: { rutina: "2026-12-01" },
    };
    expect(stepsToWalk("rutina", a, GYM).map((s) => s.id)).toEqual([
      "salud",
      "dias",
    ]);
  });

  it("la primera vez también ofrece los opcionales", () => {
    const ids = stepsToWalk("rutina", {}, {}).map((s) => s.id);
    expect(ids).toContain("afinar");
    expect(ids[0]).toBe("salud");
  });

  it("valida los días: al menos tantos como sesiones", () => {
    const pocos = {
      ...COMPLETO,
      trainingDays: ["lun" as const],
      confirmedAt: { rutina: "2026-12-01" },
    };
    expect(stepsToWalk("rutina", pocos, GYM).map((s) => s.id)).toEqual([
      "dias",
    ]);
  });

  it("bloquea a menores de la edad mínima", () => {
    const today = new Date();
    const y = today.getFullYear() - 16;
    const menor = { birthDate: `${y}-01-01` };
    const step = stepsToWalk("registro", menor).find((s) => s.id === "tu")!;
    const q = step.questions.find((x) => x.key === "birthDate")!;
    expect(q.validate!(menor)).toMatch(/18 años/);
  });
});

describe("Esto entendí de ti", () => {
  it("resume cada paso en palabras, y la seguridad sin detalles", () => {
    const rows = summaryFor("rutina", COMPLETO, {
      ...GYM,
      inventorySummary: "Gimnasio: Gimnasio completo (60 aparatos)",
    });
    const byId = Object.fromEntries(
      rows.map((r) => [r.stepId, r.lines.join(" · ")]),
    );
    expect(byId.salud).toBe("Todo en orden");
    expect(byId.dias).toBe("4 · lun, mar, jue, vie");
    expect(byId.lesiones).toBe("Ninguna");
    expect(byId.prioridades).toBe("Espalda");
    expect(byId.equipo).toContain("Gimnasio completo");
    // Lo opcional sin responder no ocupa una fila.
    expect(byId.afinar).toBeUndefined();
    const conS6 = summaryFor("rutina", {
      ...COMPLETO,
      safety: { ...SAFE, s6: true },
    });
    expect(conS6[0]!.lines[0]).toMatch(/prudente/);
    expect(conS6[0]!.lines[0]).not.toMatch(/comida/);
  });

  it("el % de grasa dice si es de un InBody o si no lo sabe", () => {
    const q = STEPS.registro
      .flatMap((s) => s.questions)
      .find((x) => x.key === "bodyFatPct")!;
    expect(
      describeAnswer(q, { bodyFatPct: 18.5, bodyFatSource: "inbody" }),
    ).toBe("18,5 % (InBody)");
    expect(describeAnswer(q, { bodyFatUnknown: true })).toMatch(/No lo sé/);
  });
});

describe("perfil completo (§6.4)", () => {
  it("cuenta solo las opcionales y respeta las que aplican", () => {
    const vacio = completeness({});
    expect(vacio.done).toBe(0);
    expect(vacio.pct).toBe(0);
    const mujer = completeness({ biologicalSex: "femenino" });
    expect(mujer.total).toBe(vacio.total + 1); // ciclo menstrual
    const algo = completeness({ trainingStyle: "mixto", alcoholPerWeek: 0 });
    expect(algo.done).toBe(2);
  });
});

describe("lesiones", () => {
  it("saca las zonas de lo que escribió", () => {
    expect(injuryListFrom("me duele la rodilla y a veces el hombro")).toEqual([
      "rodilla",
      "hombro",
    ]);
    expect(injuryListFrom("Molestia lumbar")).toEqual(["espalda baja"]);
    expect(injuryListFrom("ninguna")).toEqual([]);
    expect(injuryListFrom("")).toEqual([]);
  });

  it("zonas de la pregunta 13 → la lista de los filtros de hoy", () => {
    expect(
      injuryListFromZones({
        injuryZones: ["espalda_baja", "muneca", "otra"],
        injuryMovements: "me duele el codo al hacer curl",
      }),
    ).toEqual(["espalda baja", "muñeca", "codo"]);
  });
});
