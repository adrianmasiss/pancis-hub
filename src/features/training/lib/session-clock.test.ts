import { describe, expect, it } from "vitest";
import {
  restRemainingMs,
  resumeFromPause,
  rirCell,
  rirTargetLabel,
  sessionElapsedMs,
  targetRir,
} from "./session-clock";

const MIN = 60_000;

describe("pausa de la sesión", () => {
  it("el tiempo en pausa no cuenta en la duración", () => {
    // 30 min desde el inicio, 5 ya guardados en el servidor.
    expect(
      sessionElapsedMs({
        now: 30 * MIN,
        startedAt: 0,
        pausedSeconds: 5 * 60,
        pauseSince: null,
      }),
    ).toBe(25 * MIN);
  });

  it("mientras está en pausa el reloj de la sesión no avanza", () => {
    const at = (now: number) =>
      sessionElapsedMs({
        now,
        startedAt: 0,
        pausedSeconds: 0,
        pauseSince: 10 * MIN,
      });
    expect(at(10 * MIN)).toBe(10 * MIN);
    expect(at(17 * MIN)).toBe(10 * MIN);
  });

  it("cuenta la pausa recién cerrada que el servidor aún no devolvió", () => {
    expect(
      sessionElapsedMs({
        now: 20 * MIN,
        startedAt: 0,
        pausedSeconds: 0,
        sentMs: 4 * MIN,
        pauseSince: null,
      }),
    ).toBe(16 * MIN);
  });

  it("el descanso queda congelado en pausa", () => {
    const rest = { endsAt: 90_000 };
    // Pausado a los 30 s: faltan 60 s y siguen faltando 60 s después.
    expect(restRemainingMs(rest, 30_000, 30_000)).toBe(60_000);
    expect(restRemainingMs(rest, 300_000, 30_000)).toBe(60_000);
    expect(restRemainingMs(rest, 30_000, null)).toBe(60_000);
    expect(restRemainingMs(rest, 120_000, null)).toBe(0);
    expect(restRemainingMs(null, 0, null)).toBe(0);
  });

  it("al reanudar, descuenta la pausa y corre el descanso lo mismo", () => {
    const r = resumeFromPause({
      now: 150_400,
      pauseSince: 30_000,
      rest: { endsAt: 90_000 },
    });
    expect(r.extraMs).toBe(120_400);
    expect(r.seconds).toBe(120);
    expect(r.rest).toEqual({ endsAt: 210_400 });
    // Tras reanudar faltan los mismos 60 s que al pausar.
    expect(restRemainingMs(r.rest, 150_400, null)).toBe(60_000);
  });

  it("sin descanso en marcha, reanudar no inventa uno", () => {
    expect(
      resumeFromPause({ now: 5000, pauseSince: 1000, rest: null }).rest,
    ).toBeNull();
  });
});

describe("RIR en la fila de cada serie", () => {
  it("el objetivo sale de la rutina; en un rango, el alto", () => {
    expect(targetRir({ rir: 2 })).toBe(2);
    expect(targetRir({ rir: null, rirMin: 1, rirMax: 3 })).toBe(3);
    expect(targetRir({ rir: null })).toBeNull();
    expect(rirTargetLabel({ rir: null, rirMin: 1, rirMax: 2 })).toBe("1–2");
    expect(rirTargetLabel({ rir: 2, rirMin: 2, rirMax: 2 })).toBe(2);
    expect(rirTargetLabel(null)).toBeNull();
  });

  it("una serie por hacer muestra el objetivo en gris", () => {
    expect(
      rirCell({ current: false, rirSet: false, target: 2, draftRir: 3 }),
    ).toEqual({ text: 2, hint: true });
    // La actual, mientras no se elija otro valor, también.
    expect(
      rirCell({ current: true, rirSet: false, target: "1–2", draftRir: 2 }),
    ).toEqual({ text: "1–2", hint: true });
  });

  it("al elegir el RIR en la serie actual deja de ser sugerencia", () => {
    expect(
      rirCell({ current: true, rirSet: true, target: 2, draftRir: 0 }),
    ).toEqual({ text: 0, hint: false });
  });

  it("elegirlo en la actual no cambia el gris de las siguientes", () => {
    expect(
      rirCell({ current: false, rirSet: true, target: 2, draftRir: 0 }),
    ).toEqual({ text: 2, hint: true });
  });

  it("una serie hecha muestra lo anotado", () => {
    expect(
      rirCell({
        done: { rir: 1 },
        current: false,
        rirSet: false,
        target: 2,
        draftRir: 2,
      }),
    ).toEqual({ text: 1, hint: false });
    expect(
      rirCell({
        done: { rir: null },
        current: false,
        rirSet: false,
        target: 2,
        draftRir: 2,
      }),
    ).toEqual({ text: "—", hint: false });
  });

  it("sin objetivo en la rutina, la sugerencia es el valor propuesto", () => {
    expect(
      rirCell({ current: false, rirSet: false, target: null, draftRir: 2 }),
    ).toEqual({ text: 2, hint: true });
  });
});
