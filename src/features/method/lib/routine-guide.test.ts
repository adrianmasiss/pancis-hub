import { describe, expect, it } from "vitest";
import reglas from "../reglas.json";
import type { RoutineDayInput, RoutineExercise } from "./routine";
import { compareGuides, routineGuide, statusOf } from "./routine-guide";

const V = reglas.valores;

const ex = (
  name: string,
  groups: Record<string, number>,
  sets = 2,
  kind = "compuesto",
): RoutineExercise => ({
  name,
  fn: null,
  sets,
  family: `${name}_familia`,
  kind,
  primaryGroup: Object.keys(groups)[0]!,
  groups,
  equipment: [],
  jointLoad: {},
});

const TARGETS = {
  pecho: { target: 10, max: 14, priority: false },
  espalda: { target: 10, max: 14, priority: false },
};

const day = (name: string, exercises: RoutineExercise[]): RoutineDayInput => ({
  name,
  exercises,
});

describe("statusOf", () => {
  it("separa sin, bajo, ok, alto y tope con la meta y el tope del método", () => {
    expect(statusOf(0, 10, 14, false)).toBe("sin");
    expect(statusOf(0, null, null, true)).toBe("sin");
    expect(statusOf(0, null, null, false)).toBe("ok");
    expect(statusOf(6, 10, 14, false)).toBe("bajo");
    expect(statusOf(12, 10, 14, false)).toBe("ok");
    expect(statusOf(15, 10, 14, false)).toBe("alto");
    expect(statusOf(V.series_semanales_max_prudente + 1, 10, 30, false)).toBe(
      "tope",
    );
  });
});

describe("routineGuide", () => {
  const semana = [
    day("Día 1", [
      ex("Press", { pecho: 1, triceps: 0.5 }, 3),
      ex("Remo", { espalda: 1, biceps: 0.5 }, 3),
    ]),
    day("Día 2", [
      ex("Press inclinado", { pecho: 1 }, 3),
      ex("Jalón", { espalda: 1 }, 2),
    ]),
  ];

  it("cuenta las series por músculo con fracción y las compara con la meta", () => {
    const g = routineGuide(semana, { targets: TARGETS, maxMinutes: 60 });
    const pecho = g.groups.find((x) => x.group === "pecho")!;
    expect(pecho.sets).toBe(6);
    expect(pecho.status).toBe("bajo");
    expect(pecho.days).toBe(2);
    const triceps = g.groups.find((x) => x.group === "triceps")!;
    expect(triceps.sets).toBe(1.5);
    expect(g.totalSets).toBe(11);
  });

  it("marca sin cubrir lo que la semana pide y no tiene ninguna serie", () => {
    const g = routineGuide(semana, { targets: TARGETS, maxMinutes: 60 });
    expect(g.uncovered).toEqual(
      expect.arrayContaining(["pantorrilla", "abdomen"]),
    );
    expect(g.uncovered).not.toContain("pecho");
  });

  it("estima los minutos con la regla de la §5.2", () => {
    const g = routineGuide(semana, { targets: TARGETS, maxMinutes: 60 });
    expect(g.minutes[0]).toBe(Math.round(6 * V.minutos_por_serie.compuesto));
  });

  it("corre la lista 5.7 y nombra el énfasis", () => {
    const g = routineGuide(
      [
        day("A", [ex("Press", { pecho: 1 }, 8), ex("Remo", { espalda: 1 }, 2)]),
        day("B", [ex("Fondos", { pecho: 1 }, 8), ex("Jalón", { espalda: 1 })]),
      ],
      { targets: TARGETS, maxMinutes: 60 },
    );
    expect(g.checks.map((c) => c.id)).toContain("RUT-VOLSEM-01");
    expect(g.emphasis.more).toContain("pecho");
    expect(g.emphasis.less).toContain("espalda");
  });

  it("sin días no revisa nada", () => {
    const g = routineGuide([], { targets: TARGETS, maxMinutes: 60 });
    expect(g.checks).toEqual([]);
    expect(g.totalSets).toBe(0);
  });
});

describe("compareGuides", () => {
  const base = [
    day("Día 1", [
      ex("Remo", { espalda: 1 }, 3),
      ex("Crunch", { abdomen: 1 }, 2, "aislado"),
    ]),
    day("Día 2", [
      ex("Jalón", { espalda: 1 }, 3),
      ex("Crunch inverso", { abdomen: 1 }, 2, "aislado"),
    ]),
  ];

  it("muestra el antes y el después al cambiar abdomen por espalda", () => {
    const after = structuredClone(base);
    after[0]!.exercises[1] = ex("Remo con mancuerna", { espalda: 1 }, 2);
    after[1]!.exercises[1] = ex("Pullover", { espalda: 1 }, 2, "aislado");
    const r = compareGuides(
      routineGuide(base, { targets: TARGETS, maxMinutes: 60 }),
      routineGuide(after, { targets: TARGETS, maxMinutes: 60 }),
    );
    const espalda = r.changes.find((c) => c.group === "espalda")!;
    expect([espalda.before, espalda.after]).toEqual([6, 10]);
    const abdomen = r.changes.find((c) => c.group === "abdomen")!;
    expect(abdomen.after).toBe(0);
    expect(r.warnings.join(" ")).toMatch(/Abdomen se queda sin series/);
  });

  it("avisa cuando un músculo queda 1 vez por semana", () => {
    const after = structuredClone(base);
    after[1]!.exercises[0] = ex("Sentadilla", { cuadriceps: 1 }, 3);
    const r = compareGuides(
      routineGuide(base, { targets: TARGETS, maxMinutes: 60 }),
      routineGuide(after, { targets: TARGETS, maxMinutes: 60 }),
    );
    expect(r.warnings.join(" ")).toMatch(/Espalda queda solo 1 vez/);
  });

  it("avisa el tope prudente", () => {
    const after = structuredClone(base);
    after[0]!.exercises[0] = ex("Remo", { espalda: 1 }, 20);
    const r = compareGuides(
      routineGuide(base, { targets: TARGETS, maxMinutes: 60 }),
      routineGuide(after, { targets: TARGETS, maxMinutes: 60 }),
    );
    expect(r.warnings.join(" ")).toMatch(/pasa el tope prudente/);
  });

  it("no avisa lo que ya estaba igual", () => {
    const r = compareGuides(
      routineGuide(base, { targets: TARGETS, maxMinutes: 60 }),
      routineGuide(base, { targets: TARGETS, maxMinutes: 60 }),
    );
    expect(r.changes).toEqual([]);
    expect(r.warnings).toEqual([]);
  });

  it("no avisa «bajo» cuando el cambio sube las series (es avanzar)", () => {
    const empty = [day("Día 1", []), day("Día 2", [])];
    const after = [
      day("Día 1", [ex("Press", { pecho: 1 }, 2)]),
      day("Día 2", []),
    ];
    const r = compareGuides(
      routineGuide(empty, { targets: TARGETS, maxMinutes: 60 }),
      routineGuide(after, { targets: TARGETS, maxMinutes: 60 }),
    );
    expect(r.changes.find((c) => c.group === "pecho")?.status).toBe("bajo");
    expect(r.warnings.join(" ")).not.toMatch(/Pecho queda bajo/);
  });

  it("sí avisa «bajo» cuando el cambio baja un músculo de su rango", () => {
    const before = [
      day("Día 1", [ex("Press", { pecho: 1 }, 6)]),
      day("Día 2", [ex("Fondos", { pecho: 1 }, 6)]),
    ];
    const after = [
      day("Día 1", [ex("Press", { pecho: 1 }, 6)]),
      day("Día 2", [ex("Remo", { espalda: 1 }, 6)]),
    ];
    const r = compareGuides(
      routineGuide(before, { targets: TARGETS, maxMinutes: 60 }),
      routineGuide(after, { targets: TARGETS, maxMinutes: 60 }),
    );
    expect(r.warnings.join(" ")).toMatch(/Pecho queda bajo: 6 series de 10/);
  });
});
