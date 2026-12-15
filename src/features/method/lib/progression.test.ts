import { describe, expect, it } from "vitest";
import reglas from "../reglas.json";
import { isStalled, needsDeload, nextTarget } from "./progression";

const P = reglas.valores.progresion;
const s = (kg: number, ...reps: number[]) => reps.map((r) => ({ kg, reps: r }));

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
    expect(needsDeload([falling, falling]).deload).toBe(true);
    expect(needsDeload([falling]).deload).toBe(false);
  });
});
