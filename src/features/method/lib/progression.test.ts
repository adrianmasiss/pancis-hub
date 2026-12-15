import { describe, expect, it } from "vitest";
import reglas from "../reglas.json";
import {
  exerciseGoal,
  isStalled,
  needsDeload,
  nextTarget,
  RIR_TAPS,
  returnLoad,
  sessionSummaryNotes,
  suggestRaise,
  type DatedExerciseSession,
} from "./progression";

const V = reglas.valores;
const P = V.progresion;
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
      kg: 90 + P.incremento_barra_kg,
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

  it("la carga de regreso nunca pasa del 90 %, se puede armar y no baja más de un escalón del 85 %", () => {
    for (const kg of [20, 32.5, 47.5, 60, 100, 142.5]) {
      const r = returnLoad(kg);
      expect(r).toBeGreaterThan(
        kg * P.regreso_carga_pct[0]! - P.incremento_barra_kg,
      );
      expect(r).toBeLessThanOrEqual(kg * P.regreso_carga_pct[1]! + 1e-9);
      expect((r / P.incremento_barra_kg) % 1).toBeCloseTo(0);
    }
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
