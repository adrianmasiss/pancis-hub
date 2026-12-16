import { describe, expect, it } from "vitest";
import type { PlanSnapshot } from "@/features/training/lib/plan-versions";
import reglas from "../reglas.json";
import {
  applyRoutineOps,
  evaluateRoutineEdit,
  type CatalogExercise,
} from "./routine-edit";

const V = reglas.valores;

const ex = (
  id: string,
  name: string,
  group: string,
  kind = "compuesto",
): CatalogExercise => ({
  id,
  name,
  family: `${group}_familia`,
  kind,
  primaryGroup: group,
  groups: { [group]: 1 },
  equipment: ["barra"],
  jointLoad: {},
  profile: null,
});

const CATALOG = new Map(
  [
    ex("press", "Press de banca", "pecho"),
    ex("inclinado", "Press inclinado con mancuernas", "pecho"),
    ex("aperturas", "Aperturas en polea", "pecho", "aislado"),
    ex("remo", "Remo con barra", "espalda"),
    ex("jalon", "Jalón al pecho", "espalda"),
    ex("sentadilla", "Sentadilla", "cuádriceps"),
    ex("curl", "Curl femoral", "isquiotibiales", "aislado"),
  ].map((e) => [e.id, e]),
);

const item = (id: string, position: number, sets = 2) => ({
  exerciseId: id,
  exerciseName: CATALOG.get(id)!.name,
  position,
  sets,
  repsMin: 6,
  repsMax: 10,
  rir: null,
  rpe: null,
  tempo: null,
  restSeconds: null,
  rirMin: 0,
  rirMax: 2,
  restMin: 180,
  restMax: 300,
  notes: null,
});

const RUTINA: PlanSnapshot = {
  name: "Full body",
  objective: null,
  days: [0, 1, 2].map((d) => ({
    name: `Día ${d + 1}`,
    dayIndex: d,
    exercises: [
      item("press", 0),
      item("remo", 1),
      item("sentadilla", 2),
      item("curl", 3),
    ],
  })),
};

describe("cambios a la rutina desde el chat (§8)", () => {
  it("el porqué guardado en las notas cuenta para RUT-PORQUE-01", () => {
    const withWhy: PlanSnapshot = {
      ...RUTINA,
      days: RUTINA.days.map((d) => ({
        ...d,
        exercises: d.exercises.map((e) => ({
          ...e,
          notes: "Base del método.",
        })),
      })),
    };
    const r = evaluateRoutineEdit({
      before: withWhy,
      ops: [],
      catalog: CATALOG,
    });
    expect(r.checks.find((c) => c.id === "RUT-PORQUE-01")?.ok).toBe(true);
  });

  it("más de 3 series en un ejercicio: aviso del método (RUT-VOL-01), no bloquea", () => {
    const max = V.series_por_ejercicio.max;
    const r = evaluateRoutineEdit({
      before: RUTINA,
      ops: [{ op: "series", dia: 0, ejercicio: "press", series: max + 2 }],
      catalog: CATALOG,
    });
    expect(r.methodNotes).toHaveLength(1);
    expect(r.methodNotes[0]!.text).toMatch(/Press de banca/);
    expect(r.level).toBe("fuera");
    // Con el máximo del método, sin aviso.
    const ok = evaluateRoutineEdit({
      before: RUTINA,
      ops: [{ op: "series", dia: 0, ejercicio: "press", series: max }],
      catalog: CATALOG,
    });
    expect(ok.methodNotes).toEqual([]);
  });

  it("cambiar series: antes y después, con el volumen por grupo", () => {
    const r = evaluateRoutineEdit({
      before: RUTINA,
      ops: [{ op: "series", dia: 0, ejercicio: "press", series: 3 }],
      catalog: CATALOG,
    });
    expect(r.errors).toEqual([]);
    expect(r.diff.changedExercises).toEqual([
      expect.objectContaining({
        exerciseName: "Press de banca",
        from: expect.stringContaining("2"),
        to: expect.stringContaining("3"),
      }),
    ]);
    expect(r.volume).toEqual([{ group: "pecho", before: 6, after: 7 }]);
    expect(r.level).not.toBe("guardarrail");
    // La foto original no se toca.
    expect(RUTINA.days[0]!.exercises[0]!.sets).toBe(2);
  });

  it("reemplazar un ejercicio conserva series y reps", () => {
    const { after } = applyRoutineOps(
      RUTINA,
      [{ op: "reemplazar", dia: 1, ejercicio: "remo", por: "jalon" }],
      CATALOG,
    );
    const e = after.days[1]!.exercises[1]!;
    expect(e).toMatchObject({ exerciseId: "jalon", sets: 2, repsMin: 6 });
  });

  it("agregar y quitar, con errores claros", () => {
    const r = applyRoutineOps(
      RUTINA,
      [
        { op: "agregar", dia: 2, ejercicio: "aperturas", series: 2 },
        { op: "quitar", dia: 2, ejercicio: "curl" },
        { op: "agregar", dia: 2, ejercicio: "inventado", series: 2 },
        { op: "quitar", dia: 9, ejercicio: "press" },
      ],
      CATALOG,
    );
    expect(r.after.days[2]!.exercises.map((e) => e.exerciseId)).toEqual([
      "press",
      "remo",
      "sentadilla",
      "aperturas",
    ]);
    expect(r.errors).toEqual([
      "Ese ejercicio no está en el catálogo.",
      "No existe el día 10.",
    ]);
  });

  it("pasar el tope de series por sesión es un límite duro (§9.1)", () => {
    const r = evaluateRoutineEdit({
      before: RUTINA,
      ops: [
        {
          op: "series",
          dia: 0,
          ejercicio: "press",
          series: V.series_por_sesion_max + 1,
        },
      ],
      catalog: CATALOG,
    });
    expect(r.level).toBe("guardarrail");
    expect(r.violations.map((v) => v.rule)).toContain("RUT-VOLMAX-01");
  });

  it("más días de los del método: límite duro", () => {
    const extra = {
      ...RUTINA,
      days: [0, 1, 2, 3, 4, 5].map((d) => ({
        ...RUTINA.days[0]!,
        name: `Día ${d + 1}`,
        dayIndex: d,
      })),
    };
    const r = evaluateRoutineEdit({
      before: RUTINA,
      ops: [{ op: "reemplazar_rutina", rutina: extra }],
      catalog: CATALOG,
    });
    expect(r.daysAfter).toBe(6);
    expect(r.violations.map((v) => v.rule)).toContain("RUT-DIAS-01");
    expect(r.level).toBe("guardarrail");
  });

  it("quitar un día: el antes y el después muestran ese día", () => {
    const r = evaluateRoutineEdit({
      before: RUTINA,
      ops: [{ op: "quitar_dia", dia: 0 }],
      catalog: CATALOG,
    });
    expect(r.after.days.map((d) => d.dayIndex)).toEqual([1, 2]);
    expect(r.diff.removedDays).toHaveLength(1);
    expect(r.diff.changedExercises).toEqual([]);
    expect(r.daysAfter).toBe(2);
  });
});
