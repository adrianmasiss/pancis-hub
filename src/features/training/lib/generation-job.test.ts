import { describe, expect, it } from "vitest";
import {
  DEFAULT_ESTIMATE_MS,
  estimateMs,
  progressFor,
  remainingLabel,
} from "./generation-job";

describe("tiempo estimado de la rutina", () => {
  it("sin historial usa el valor por defecto", () => {
    expect(estimateMs([])).toBe(DEFAULT_ESTIMATE_MS);
  });
  it("mediana de lo que tardó antes, acotada", () => {
    expect(estimateMs([60_000, 90_000, 200_000])).toBe(90_000);
    expect(estimateMs([10_000])).toBe(40_000);
  });
});

describe("avance de la barra", () => {
  it("crece con el tiempo y nunca llega a 100 %", () => {
    const a = progressFor("generando", 10_000, 75_000);
    const b = progressFor("generando", 40_000, 75_000);
    const c = progressFor("generando", 600_000, 75_000);
    expect(b).toBeGreaterThan(a);
    expect(c).toBeLessThan(0.97);
  });
  it("una etapa posterior siempre va más adelante", () => {
    expect(progressFor("guardando", 0, 75_000)).toBeGreaterThan(
      progressFor("revisando", 60_000, 75_000),
    );
  });
});

describe("tiempo restante", () => {
  it.each([
    [0, 75_000, "≈ 1,5 min"],
    [40_000, 75_000, "≈ 40 s"],
    [74_000, 75_000, "Casi lista"],
  ])("%i ms de %i → %s", (elapsed, est, label) => {
    expect(remainingLabel(elapsed, est)).toBe(label);
  });
  it("si se pasó del estimado y falta, no dice «Casi lista»", () => {
    expect(remainingLabel(90_000, 75_000, 0.54)).toBe("Un poco más");
    expect(remainingLabel(90_000, 75_000, 0.9)).toBe("Casi lista");
  });
});
