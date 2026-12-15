/**
 * Progresión del Método AMS (especificación §5.6), pura: doble progresión,
 * estancamiento y fatiga general. Las metas por serie en la sesión (§7.1)
 * las muestra el paso 6 con esto mismo.
 */
import reglas from "../reglas.json";

const P = reglas.valores.progresion;

export type SetLog = { kg: number; reps: number; rir?: number | null };
/** Una sesión de un ejercicio: sus series en orden. */
export type ExerciseSession = SetLog[];

export type NextTarget = {
  kg: number;
  reps: number;
  action: "subir_peso" | "sumar_reps" | "empezar";
  text: string;
};

const fmtKg = (kg: number) =>
  Number.isInteger(kg) ? `${kg}` : kg.toFixed(1).replace(".", ",");

/**
 * Doble progresión (regla del coach): sumar reps dentro del rango; cuando
 * todas las series de la última sesión llegan al tope (sin pasarse del RIR
 * objetivo), subir el peso mínimo (`incremento_barra_kg` salvo otro) y volver
 * al piso del rango.
 */
export function nextTarget(
  history: readonly ExerciseSession[],
  range: { min: number; max: number },
  opts: { increment?: number; rirMax?: number } = {},
): NextTarget {
  const last = [...history].reverse().find((s) => s.length > 0);
  if (!last)
    return {
      kg: 0,
      reps: range.min,
      action: "empezar",
      text: `Elige un peso con el que llegues a ${range.min}–${range.max} repeticiones.`,
    };
  const kg = Math.max(...last.map((s) => s.kg));
  const top = last.filter((s) => s.kg === kg);
  const allAtTop = top.every(
    (s) =>
      s.reps >= range.max &&
      (opts.rirMax === undefined || s.rir == null || s.rir <= opts.rirMax),
  );
  if (allAtTop) {
    const next = kg + (opts.increment ?? P.incremento_barra_kg);
    return {
      kg: next,
      reps: range.min,
      action: "subir_peso",
      text: `Sube a ${fmtKg(next)} kg y vuelve a ${range.min}.`,
    };
  }
  const reps = Math.min(range.max, Math.min(...top.map((s) => s.reps)) + 1);
  return {
    kg,
    reps,
    action: "sumar_reps",
    text: `Hoy: ${fmtKg(kg)} kg × ${reps}.`,
  };
}

/** Estancamiento: el mismo peso y las mismas reps `estancamiento_sesiones` sesiones seguidas. */
export function isStalled(history: readonly ExerciseSession[]): boolean {
  const n = P.estancamiento_sesiones;
  const recent = history.filter((s) => s.length > 0).slice(-n);
  if (recent.length < n) return false;
  const sig = (s: ExerciseSession) =>
    s.map((x) => `${x.kg}x${x.reps}`).join(",");
  return recent.every((s) => sig(s) === sig(recent[0]!));
}

/**
 * Fatiga general: el rendimiento (peso × reps de la mejor serie) baja en
 * varios ejercicios `fatiga_sesiones` sesiones seguidas → semana de descarga
 * con `descarga_reduccion_series_pct` menos series.
 */
export function needsDeload(
  byExercise: readonly (readonly ExerciseSession[])[],
): { deload: boolean; setsFactor: number } {
  const n = P.fatiga_sesiones;
  const best = (s: ExerciseSession) =>
    Math.max(0, ...s.map((x) => x.kg * x.reps));
  const dropping = byExercise.filter((h) => {
    const recent = h.filter((s) => s.length > 0).slice(-(n + 1));
    if (recent.length < n + 1) return false;
    return recent.slice(1).every((s, i) => best(s) < best(recent[i]!));
  }).length;
  return {
    deload: dropping >= 2,
    setsFactor: 1 - P.descarga_reduccion_series_pct,
  };
}
