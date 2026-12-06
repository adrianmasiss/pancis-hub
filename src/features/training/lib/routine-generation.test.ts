import { describe, expect, it } from "vitest";
import {
  pickMethodTemplate,
  pickCandidates,
  questionnaireSchema,
  validateGenerated,
  type GeneratedRoutine,
} from "./routine-generation";

const c = (
  id: string,
  primaryMuscle: string,
  equipment: string | null,
  difficulty: string | null = null,
) => ({
  id,
  name: id,
  primaryMuscle,
  secondaryMuscles: [],
  equipment,
  difficulty,
});

describe("questionnaireSchema", () => {
  it("sólo acepta de 2 a 4 días, como el método", () => {
    const base = {
      goal: "hipertrofia",
      level: "intermedio",
      equipment: ["gimnasio"],
      emphasis: [],
    };
    expect(
      questionnaireSchema.safeParse({ ...base, daysPerWeek: 1 }).success,
    ).toBe(false);
    expect(
      questionnaireSchema.safeParse({ ...base, daysPerWeek: 5 }).success,
    ).toBe(false);
    expect(
      questionnaireSchema.safeParse({ ...base, daysPerWeek: 2 }).success,
    ).toBe(true);
    expect(
      questionnaireSchema.safeParse({ ...base, daysPerWeek: 4 }).success,
    ).toBe(true);
  });
});

describe("pickCandidates", () => {
  it("respeta el equipo, deja el peso corporal y quita lo avanzado al principiante", () => {
    const picked = pickCandidates(
      [
        c("press-barra", "pecho", "barra"),
        c("press-manc", "pecho", "mancuernas"),
        c("flexiones", "pecho", "peso corporal"),
        c("muscle-up", "espalda", "peso corporal", "avanzado"),
      ],
      { equipment: ["mancuernas"], level: "principiante" },
    );
    expect(picked.map((x) => x.id)).toEqual(["press-manc", "flexiones"]);
  });
});

describe("validateGenerated", () => {
  const refs = new Map([
    ["e1", "id-1"],
    ["e2", "id-2"],
    ["e3", "id-3"],
  ]);
  const day = (exercises: GeneratedRoutine["days"][number]["exercises"]) => ({
    focus: "Pierna",
    exercises,
  });
  const ex = (
    ref: string,
    over: Partial<GeneratedRoutine["days"][number]["exercises"][number]> = {},
  ) => ({
    ref,
    sets: 3,
    repsMin: 8,
    repsMax: 12,
    rir: 2,
    restSeconds: 120,
    notes: null,
    ...over,
  });

  it("descarta ids inventados y repetidos, y recorta a los límites del método", () => {
    const out = validateGenerated(
      {
        name: "Prueba",
        notes: "",
        days: [
          day([
            ex("e1", { sets: 12, restSeconds: 20 }),
            ex("e1"),
            ex("inventado"),
            ex("e2", { repsMin: 12, repsMax: 6 }),
            ex("e3", { rir: 7 }),
          ]),
        ],
      },
      refs,
      1,
    );
    expect(out?.days[0]?.exercises.map((e) => e.exerciseId)).toEqual([
      "id-1",
      "id-2",
      "id-3",
    ]);
    // 2–4 series y descansos de al menos 90 s (Base científica §4).
    expect(out?.days[0]?.exercises[0]).toMatchObject({
      sets: 4,
      restSeconds: 90,
    });
    // 5–20 reps (5–30 valen cerca del fallo); el mínimo nunca pasa al máximo.
    const reps = out?.days[0]?.exercises[1];
    expect(reps!.repsMin!).toBeLessThanOrEqual(reps!.repsMax!);
    expect(reps!.repsMax!).toBeLessThanOrEqual(20);
    // 0–3 RIR.
    expect(out?.days[0]?.exercises[2]?.rir).toBe(3);
  });

  it("rechaza si no salen los días pedidos", () => {
    const out = validateGenerated(
      { name: "x", notes: "", days: [day([ex("e1"), ex("e2"), ex("e3")])] },
      refs,
      3,
    );
    expect(out).toBeNull();
  });
});

describe("pickMethodTemplate", () => {
  const base = {
    daysPerWeek: 4,
    level: "intermedio",
    equipment: ["gimnasio"],
    sessionMinutes: 60,
    sport: "ninguno",
    lagging: "ninguno",
  } as const;
  const pick = (over: Partial<Parameters<typeof pickMethodTemplate>[0]>) =>
    pickMethodTemplate({
      ...base,
      ...over,
      equipment: [...(over.equipment ?? base.equipment)],
    }).id;

  it("sigue la regla de elección del documento", () => {
    expect(pick({})).toBe("R2");
    expect(pick({ daysPerWeek: 3 })).toBe("R1");
    expect(pick({ daysPerWeek: 3, level: "principiante" })).toBe("R9");
    expect(pick({ daysPerWeek: 3, sessionMinutes: 45 })).toBe("R7");
    expect(pick({ daysPerWeek: 3, equipment: ["mancuernas"] })).toBe("R15");
    expect(pick({ daysPerWeek: 3, sport: "deporte" })).toBe("R6");
    expect(pick({ daysPerWeek: 2 })).toBe("R16");
    expect(pick({ daysPerWeek: 2, sport: "correr" })).toBe("R17");
  });

  it("un grupo rezagado con 4 días va a su rutina de énfasis", () => {
    expect(pick({ lagging: "brazos" })).toBe("R3");
    expect(pick({ lagging: "torso_v" })).toBe("R4");
    expect(pick({ lagging: "pierna_gluteo" })).toBe("R5");
  });
});
