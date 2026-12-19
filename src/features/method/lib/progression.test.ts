import { describe, expect, it } from "vitest";
import reglas from "../reglas.json";
import {
  DEFAULT_LOAD_STEPS,
  exerciseGoal,
  isStalled,
  loadKindOf,
  loadStepFor,
  needsDeload,
  nextTarget,
  RIR_TAPS,
  returnLoad,
  sessionSummaryNotes,
  suggestRaise,
  type DatedExerciseSession,
  fmtKg,
} from "./progression";

const V = reglas.valores;
const P = V.progresion;
const IC = V.incrementos_carga;
const s = (kg: number, ...reps: number[]) => reps.map((r) => ({ kg, reps: r }));
const day = (date: string, kg: number, ...reps: number[]) => ({
  date,
  sets: s(kg, ...reps),
});

describe("doble progresión (§5.6)", () => {
  const range = { min: 6, max: 10 };
  it("90×6 → suma reps hasta el tope", () => {
    expect(nextTarget([s(90, 6, 6, 6)], range)).toMatchObject({
      kg: 90,
      reps: 7,
      action: "sumar_reps",
    });
    expect(nextTarget([s(90, 8, 8, 7)], range)).toMatchObject({
      kg: 90,
      reps: 8,
    });
  });
  it("todas las series en el tope → sube el peso mínimo y vuelve al piso", () => {
    expect(nextTarget([s(90, 10, 10, 10)], range)).toMatchObject({
      kg: 90 + IC.barra_kg,
      reps: 6,
      action: "subir_peso",
    });
  });
  it("en el tope pero más cerca del fallo que el objetivo → no sube todavía", () => {
    const fallo = [
      { kg: 90, reps: 10, rir: 0 },
      { kg: 90, reps: 10, rir: 0 },
    ];
    expect(nextTarget([fallo], range, { rirMin: 1 }).action).toBe("sumar_reps");
    const conReserva = fallo.map((x) => ({ ...x, rir: 2 }));
    expect(nextTarget([conReserva], range, { rirMin: 1 }).action).toBe(
      "subir_peso",
    );
  });
  it("sin historial: elegir un peso para el rango", () => {
    expect(nextTarget([], range).action).toBe("empezar");
  });
  it("estancamiento: lo mismo varias sesiones seguidas", () => {
    const same = Array.from({ length: P.estancamiento_sesiones }, () =>
      s(60, 8, 8),
    );
    expect(isStalled(same)).toBe(true);
    expect(isStalled([...same.slice(1), s(60, 9, 8)])).toBe(false);
  });
  it("fatiga general: el rendimiento baja en varios ejercicios → descarga", () => {
    const falling = Array.from({ length: P.fatiga_sesiones + 1 }, (_, i) =>
      s(100 - i * 5, 8),
    );
    expect(needsDeload([falling, falling])).toMatchObject({
      deload: true,
      dropping: [0, 1],
    });
    expect(needsDeload([falling]).deload).toBe(false);
  });
});

describe("meta por serie en la sesión (§7.1, SES-META-01)", () => {
  const p = { repsMin: 6, repsMax: 10, rirMin: 1, rirMax: 2, sets: 2 };

  it("§13.1: 90×6, 90×8, 90×10, 90×10 → subir a 92,5 kg y volver a 6", () => {
    const history: DatedExerciseSession[] = [
      day("2026-11-24", 90, 6),
      day("2026-11-27", 90, 8),
      day("2026-12-01", 90, 10),
      day("2026-12-04", 90, 10),
    ];
    const g = exerciseGoal(history, { ...p, sets: 1 }, "2026-12-08");
    expect(g.reason).toBe("subir_peso");
    expect(g.sets).toEqual([{ kg: 92.5, reps: 6 }]);
    expect(g.text).toBe(
      "Hoy te toca 92,5 kg × 6 porque la última vez hiciste 90 × 10.",
    );
  });

  it("el ejemplo del pedido: rango 6–8, la última vez 90 × 8 en las 2 series", () => {
    const g = exerciseGoal(
      [day("2026-12-10", 90, 8, 8)],
      { ...p, repsMax: 8 },
      "2026-12-14",
    );
    expect(g.sets).toEqual([
      { kg: 92.5, reps: 6 },
      { kg: 92.5, reps: 6 },
    ]);
    expect(g.text).toContain("Hoy te toca 92,5 kg × 6");
    expect(g.text).toContain("90 × 8 en las 2 series");
  });

  it("dentro del rango: mismo peso y +1 rep en la primera serie que no llegó", () => {
    const g = exerciseGoal([day("2026-12-10", 90, 8, 7)], p, "2026-12-14");
    expect(g.reason).toBe("sumar_reps");
    expect(g.sets).toEqual([
      { kg: 90, reps: 9 },
      { kg: 90, reps: 7 },
    ]);
    expect(g.text).toContain("90 kg × 9 en la primera serie");
  });

  it("bajo el piso una vez: mantener; dos sesiones seguidas: bajar ~5 %", () => {
    const una = exerciseGoal([day("2026-12-10", 90, 5, 5)], p, "2026-12-14");
    expect(una.reason).toBe("mantener");
    expect(una.sets[0]).toEqual({ kg: 90, reps: 6 });
    expect(una.text).toContain("la próxima bajamos a 85");

    const dos = exerciseGoal(
      [day("2026-12-07", 90, 5, 4), day("2026-12-10", 90, 5, 5)],
      p,
      "2026-12-14",
    );
    expect(dos.reason).toBe("bajar");
    // 90 × (1 − 0,05) = 85,5 → 85 (lo que se puede armar, hacia abajo).
    expect(dos.sets[0]).toEqual({ kg: 85, reps: 6 });
  });

  it("§13.1: regreso tras 2+ semanas sin ese ejercicio → la meta baja a 85–90 %", () => {
    const history = [day("2026-11-20", 90, 8, 8)];
    const g = exerciseGoal(history, p, "2026-12-14");
    expect(g.reason).toBe("regreso");
    const kg = g.sets[0]!.kg!;
    const [lo, hi] = P.regreso_carga_pct;
    expect(kg).toBeGreaterThanOrEqual(90 * lo!);
    expect(kg).toBeLessThanOrEqual(90 * hi!);
    expect(kg).toBe(80);
    // Justo antes del umbral, la progresión normal.
    const cerca = exerciseGoal(
      history,
      p,
      new Date(
        Date.parse("2026-11-20T12:00:00Z") +
          (P.regreso_tras_semanas * 7 - 1) * 86_400_000,
      )
        .toISOString()
        .slice(0, 10),
    );
    expect(cerca.reason).toBe("sumar_reps");
  });

  it("la carga de regreso es el escalón más cercano al 90 %, nunca bajo el 85 %", () => {
    const [lo, hi] = P.regreso_carga_pct as [number, number];
    for (const [kg, step] of [
      [20, 2.5],
      [32.5, 2.5],
      [47.5, 2.5],
      [60, 2.5],
      [100, 2.5],
      [142.5, 2.5],
      [24, 2],
      [40, 2.5],
    ] as const) {
      const r = returnLoad(kg, step);
      if (r === null) continue;
      expect(r).toBeGreaterThanOrEqual(kg * lo - 1e-9);
      expect(r).toBeLessThan(kg);
      // Se arma bajando escalones desde la carga de antes.
      expect(((kg - r) / step) % 1).toBeCloseTo(0);
      // Ningún otro escalón del rango queda más cerca del 90 %.
      for (let x = kg - step; x >= kg * lo - 1e-9; x -= step)
        expect(Math.abs(r - kg * hi)).toBeLessThanOrEqual(
          Math.abs(x - kg * hi) + 1e-9,
        );
    }
    expect(returnLoad(100)).toBe(90);
    expect(returnLoad(60)).toBe(55); // 54 → 55 (91,7 %), no 52,5 (87,5 %)
    // 10 kg: 7,5 sería el 75 %. No hay escalón entre 8,5 y 10.
    expect(returnLoad(10)).toBeNull();
  });

  it("regreso sin escalón posible (dominadas con 10 kg): mismo peso, 2 reps menos; nunca 7,5 kg", () => {
    const dom = { repsMin: 6, repsMax: 10, rirMin: 1, rirMax: 2, sets: 3 };
    const g = exerciseGoal([day("2026-11-21", 10, 8, 8, 8)], dom, "2026-12-15");
    expect(g.reason).toBe("regreso");
    expect(g.sets).toEqual([
      { kg: 10, reps: 6 },
      { kg: 10, reps: 6 },
      { kg: 10, reps: 6 },
    ]);
    expect(g.sets.every((x) => x.kg !== 7.5)).toBe(true);
    expect(g.text).toContain("hoy 10 kg × 6, 2 reps menos que antes");

    // Si 2 reps menos quedaría bajo el piso: una serie menos.
    const bajo = exerciseGoal(
      [day("2026-11-21", 10, 7, 7, 7)],
      dom,
      "2026-12-15",
    );
    expect(bajo.sets).toEqual([
      { kg: 10, reps: 7 },
      { kg: 10, reps: 7 },
    ]);
    expect(bajo.text).toContain("en 2 series, una menos que antes");
  });

  it("primera vez: serie de prueba en el piso del rango, sin peso inventado", () => {
    const g = exerciseGoal(
      [],
      { repsMin: 8, repsMax: 12, rirMax: 2 },
      "2026-12-14",
    );
    expect(g.reason).toBe("prueba");
    expect(g.sets).toEqual([{ kg: null, reps: 8 }]);
    expect(g.text).toContain("serie de prueba de 8 reps dejando 2 en reserva");
  });

  it("lo registrado hoy no cuenta como «la última vez»", () => {
    const g = exerciseGoal(
      [day("2026-12-10", 90, 8, 8), day("2026-12-14", 95, 3)],
      p,
      "2026-12-14",
    );
    expect(g.last?.date).toBe("2026-12-10");
  });

  it("sin carga externa: progresa por repeticiones", () => {
    const g = exerciseGoal([day("2026-12-10", 0, 8, 8)], p, "2026-12-14");
    expect(g.sets[0]).toEqual({ kg: null, reps: 9 });
  });
});

describe("RIR con un toque (SES-RIR-01)", () => {
  it("botones 0…4+", () => {
    expect(RIR_TAPS.map((t) => t.label)).toEqual(["0", "1", "2", "3", "4+"]);
  });
  it("sugiere subir solo si sobró bastante más que el objetivo", () => {
    expect(suggestRaise(4, 2)).toBe(true);
    expect(suggestRaise(3, 2)).toBe(false);
    expect(suggestRaise(null, 2)).toBe(false);
  });
});

describe("resumen de la sesión (SES-RESUMEN-01)", () => {
  it("récords, lo que subió y lo que conviene mantener", () => {
    const notes = sessionSummaryNotes([
      {
        exerciseId: "press",
        name: "Press banca",
        today: s(92.5, 6, 6),
        history: [day("2026-12-10", 90, 8, 8)],
        goal: null,
        prescription: { repsMin: 6, repsMax: 8, sets: 2 },
        date: "2026-12-14",
      },
      {
        exerciseId: "remo",
        name: "Remo",
        today: s(60, 9, 8),
        history: [day("2026-12-10", 60, 8, 8)],
        goal: null,
        prescription: { repsMin: 6, repsMax: 10, sets: 2 },
        date: "2026-12-14",
      },
      {
        exerciseId: "sentadilla",
        name: "Sentadilla",
        today: s(100, 5, 4),
        history: [day("2026-12-10", 100, 6, 6)],
        goal: exerciseGoal(
          [day("2026-12-10", 100, 6, 6)],
          { repsMin: 6, repsMax: 8, sets: 2 },
          "2026-12-14",
        ),
        prescription: { repsMin: 6, repsMax: 8, sets: 2 },
        date: "2026-12-14",
      },
    ]);
    expect(notes.records.map((r) => r.exerciseId)).toEqual(["press", "remo"]);
    expect(notes.up.map((r) => r.text)).toEqual([
      "Press banca: +2,5 kg frente a la vez anterior.",
      "Remo: +1 rep con el mismo peso.",
    ]);
    // Bajo el piso por primera vez con 100 kg: la próxima, mismo peso.
    expect(notes.keep).toEqual([
      {
        exerciseId: "sentadilla",
        text: "Sentadilla: quedaste bajo 6 reps; la próxima, 100 kg × 6.",
      },
    ]);
  });
});

describe("escalones de carga por equipo (parámetros de producto)", () => {
  it("barra 2,5 kg, mancuernas 2 kg y máquinas 2,5 kg por defecto", () => {
    expect(DEFAULT_LOAD_STEPS).toEqual({
      barra: 2.5,
      mancuernas: 2,
      maquina: 2.5,
    });
    expect(reglas.registro.incrementos_carga.tipo).toBe("producto");
    expect(loadKindOf("mancuernas")).toBe("mancuernas");
    expect(loadKindOf("kettlebell")).toBe("mancuernas");
    expect(loadKindOf("polea")).toBe("maquina");
    expect(loadKindOf("maquina")).toBe("maquina");
    expect(loadKindOf("barra")).toBe("barra");
    expect(loadKindOf("peso corporal")).toBe("barra");
    // La persona puede bajar las mancuernas a 1 kg.
    expect(loadStepFor("mancuernas", { mancuernas: 1 })).toBe(1);
    expect(loadStepFor("mancuernas", null)).toBe(2);
  });

  it("sube con el escalón del equipo", () => {
    const p = { repsMin: 8, repsMax: 12, sets: 2 };
    const g = exerciseGoal([day("2026-12-12", 30, 12, 12)], p, "2026-12-15", {
      increment: loadStepFor("polea", null),
    });
    expect(g.sets[0]).toEqual({ kg: 32.5, reps: 8 });
  });

  it("carga chica: primero suma reps sobre el tope y después sube", () => {
    const p = { repsMin: 8, repsMax: 10, sets: 2 };
    const step = loadStepFor("mancuernas", null); // 2 kg sobre 10 kg = 20 %
    const g = exerciseGoal([day("2026-12-12", 10, 10, 10)], p, "2026-12-15", {
      increment: step,
    });
    expect(g.reason).toBe("sumar_reps");
    expect(g.sets).toEqual([
      { kg: 10, reps: 11 },
      { kg: 10, reps: 10 },
    ]);
    expect(g.text).toContain("sería un salto del 20 %");
    const tope = 10 + IC.carga_chica_reps_extra;
    const listo = exerciseGoal(
      [day("2026-12-12", 10, tope, tope)],
      p,
      "2026-12-15",
      { increment: step },
    );
    expect(listo.reason).toBe("subir_peso");
    expect(listo.sets[0]).toEqual({ kg: 12, reps: 8 });
    // Con carga grande, el escalón normal: 90 kg sube sin reps extra.
    expect(
      exerciseGoal([day("2026-12-12", 90, 10, 10)], p, "2026-12-15").reason,
    ).toBe("subir_peso");
  });
});

describe("fmtKg", () => {
  it("un disco por lado es 1,25 kg, sin redondear a 1,3", () => {
    expect(fmtKg(1.25)).toBe("1,25");
    expect(fmtKg(61.25)).toBe("61,25");
  });
  it("sin ceros de más", () => {
    expect(fmtKg(2.5)).toBe("2,5");
    expect(fmtKg(60)).toBe("60");
    expect(fmtKg(0.1 + 0.2)).toBe("0,3");
  });
});
