/**
 * Progresión del Método AMS (especificación §5.6 y §7.1), pura: doble
 * progresión, estancamiento, fatiga general, la meta de cada serie en la
 * sesión («hoy te toca»), el aviso del RIR y el resumen al terminar.
 * Todo número sale de `reglas.json`.
 */
import reglas from "../reglas.json";

const V = reglas.valores;
const P = V.progresion;
const DAY = 86_400_000;

export type SetLog = { kg: number; reps: number; rir?: number | null };
/** Una sesión de un ejercicio: sus series en orden. */
export type ExerciseSession = SetLog[];

export type NextTarget = {
  kg: number;
  reps: number;
  action: "subir_peso" | "sumar_reps" | "empezar";
  text: string;
};

export const fmtKg = (kg: number) =>
  Number.isInteger(kg) ? `${kg}` : kg.toFixed(1).replace(".", ",");

/** Epley: 1RM estimado de una serie. */
export const epley = (kg: number, reps: number) => kg * (1 + reps / 30);

/** El incremento mínimo de carga (§7.1: 2,5 kg en barra). */
export const MIN_INCREMENT = P.incremento_barra_kg;

/** Redondea hacia abajo al incremento: una carga que se puede armar. */
const floorTo = (kg: number, step: number) =>
  Math.round(Math.floor(kg / step + 1e-9) * step * 100) / 100;

/**
 * ¿La serie cuenta como «en el tope con el RIR objetivo»? Llegó al tope del
 * rango sin ir más cerca del fallo de lo pedido (RIR ≥ el piso del objetivo).
 * Sin RIR registrado, cuentan las reps.
 */
const atTop = (s: SetLog, max: number, rirMin?: number | null) =>
  s.reps >= max && (rirMin == null || s.rir == null || s.rir >= rirMin);

/**
 * Doble progresión (regla del coach): sumar reps dentro del rango; cuando
 * todas las series de la última sesión llegan al tope con el RIR objetivo,
 * subir el peso mínimo (`incremento_barra_kg` salvo otro) y volver al piso.
 */
export function nextTarget(
  history: readonly ExerciseSession[],
  range: { min: number; max: number },
  opts: { increment?: number; rirMin?: number | null } = {},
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
  if (top.every((s) => atTop(s, range.max, opts.rirMin))) {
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
 * con `descarga_reduccion_series_pct` menos series. `dropping` dice en
 * cuáles (por posición).
 */
export function needsDeload(
  byExercise: readonly (readonly ExerciseSession[])[],
): { deload: boolean; setsFactor: number; dropping: number[] } {
  const n = P.fatiga_sesiones;
  const best = (s: ExerciseSession) =>
    Math.max(0, ...s.map((x) => x.kg * x.reps));
  const dropping = byExercise.flatMap((h, i) => {
    const recent = h.filter((s) => s.length > 0).slice(-(n + 1));
    if (recent.length < n + 1) return [];
    return recent.slice(1).every((s, j) => best(s) < best(recent[j]!))
      ? [i]
      : [];
  });
  return {
    deload: dropping.length >= 2,
    setsFactor: 1 - P.descarga_reduccion_series_pct,
    dropping,
  };
}

/* ── Meta por serie en la sesión (§7.1, SES-META-01) ───────────────────── */

/** Una sesión pasada de un ejercicio, con su fecha local (AAAA-MM-DD). */
export type DatedExerciseSession = { date: string; sets: SetLog[] };

export type Prescription = {
  repsMin: number;
  repsMax: number;
  rirMin?: number | null;
  rirMax?: number | null;
  /** Series planeadas; sin plan, las de la última vez. */
  sets?: number | null;
};

export type GoalReason =
  "subir_peso" | "sumar_reps" | "mantener" | "bajar" | "regreso" | "prueba";

/** Meta de una serie. `kg` null = sin carga externa o a elegir (prueba). */
export type SetGoal = { kg: number | null; reps: number };

export type ExerciseGoal = {
  reason: GoalReason;
  rule: "SES-META-01";
  sets: SetGoal[];
  /** «Hoy te toca 92,5 kg × 6 porque la última vez hiciste 90 × 8.» */
  text: string;
  /** La última vez, para mostrarla junto a la meta. */
  last: { date: string; sets: SetLog[] } | null;
};

const repsText = (sets: SetLog[]) => {
  const reps = sets.map((s) => s.reps);
  return reps.every((r) => r === reps[0])
    ? `${reps[0]}${sets.length > 1 ? ` en las ${sets.length} series` : ""}`
    : reps.join(", ");
};

/** «90 × 8 en las 2 series» o «90 × 8, 7». Sin carga: «8 reps». */
const lastText = (sets: SetLog[]) => {
  const kg = Math.max(...sets.map((s) => s.kg));
  const top = sets.filter((s) => s.kg === kg);
  return kg > 0 ? `${fmtKg(kg)} × ${repsText(top)}` : `${repsText(top)} reps`;
};

const daysBetween = (from: string, to: string) =>
  Math.round(
    (Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / DAY,
  );

/**
 * La carga para retomar tras una pausa: el tope de `regreso_carga_pct` de la
 * anterior, redondeado hacia abajo a algo que se pueda armar. Si en el rango
 * no cabe ninguna carga armable (pesos chicos), queda un escalón por debajo:
 * lo prudente.
 */
export function returnLoad(kg: number, step = MIN_INCREMENT): number {
  const hi = (P.regreso_carga_pct as [number, number])[1];
  return floorTo(kg * hi, step);
}

/**
 * La meta de cada serie de hoy (§7.1), con la doble progresión de
 * `nextTarget` y las situaciones de la tabla: primera vez, regreso tras
 * `regreso_tras_semanas` semanas, bajo el piso (y bajar
 * `no_llega_bajar_carga_pct` tras `no_llega_bajar_tras_sesiones` sesiones),
 * dentro del rango (+1 rep en una serie) y en el tope (subir el peso).
 *
 * `history` son las sesiones pasadas del ejercicio en cualquier orden; las
 * de `today` se ignoran (son las de esta sesión).
 */
export function exerciseGoal(
  history: readonly DatedExerciseSession[],
  p: Prescription,
  today: string,
  opts: { increment?: number } = {},
): ExerciseGoal {
  const step = opts.increment ?? MIN_INCREMENT;
  const past = history
    .filter((s) => s.date < today && s.sets.some((x) => x.reps > 0))
    .map((s) => ({ ...s, sets: s.sets.filter((x) => x.reps > 0) }))
    .sort((a, b) => a.date.localeCompare(b.date));
  const last = past.at(-1) ?? null;
  const count = Math.max(1, p.sets ?? last?.sets.length ?? 1);
  const all = (kg: number | null, reps: number): SetGoal[] =>
    Array.from({ length: count }, () => ({ kg, reps }));
  const rirBase = V.rir.base as [number, number];
  const reserve = p.rirMax ?? rirBase[1];

  if (!last)
    return {
      reason: "prueba",
      rule: "SES-META-01",
      sets: all(null, p.repsMin),
      text: `Primera vez: haz una serie de prueba de ${p.repsMin} reps dejando ${reserve} en reserva; con eso ajustas el peso.`,
      last: null,
    };

  const kg = Math.max(...last.sets.map((s) => s.kg));
  const loaded = kg > 0;
  const top = last.sets.filter((s) => s.kg === kg);
  const before = `la última vez hiciste ${lastText(last.sets)}`;

  // Regreso tras una pausa larga: la meta baja.
  if (daysBetween(last.date, today) >= P.regreso_tras_semanas * 7) {
    const reps = Math.max(
      p.repsMin,
      Math.min(p.repsMax, Math.min(...top.map((s) => s.reps))),
    );
    const back = loaded ? returnLoad(kg, step) : null;
    return {
      reason: "regreso",
      rule: "SES-META-01",
      sets: all(back, reps),
      text: loaded
        ? `Retomas después de una pausa: hoy ${fmtKg(back!)} kg × ${reps} (antes ${fmtKg(kg)} kg) y en las próximas sesiones vuelves a tu carga.`
        : `Retomas después de una pausa: hoy ${reps} reps dejando ${reserve} en reserva.`,
      last,
    };
  }

  const next = nextTarget(
    [top],
    { min: p.repsMin, max: p.repsMax },
    { increment: step, rirMin: p.rirMin },
  );

  if (next.action === "subir_peso") {
    if (!loaded)
      return {
        reason: "subir_peso",
        rule: "SES-META-01",
        sets: all(null, p.repsMax),
        text: `Llegaste al tope (${before}): hoy suma algo de carga o una variante más difícil y vuelve a ${p.repsMin}.`,
        last,
      };
    return {
      reason: "subir_peso",
      rule: "SES-META-01",
      sets: all(next.kg, p.repsMin),
      text: `Hoy te toca ${fmtKg(next.kg)} kg × ${p.repsMin} porque ${before}.`,
      last,
    };
  }

  const minReps = Math.min(...top.map((s) => s.reps));
  if (minReps < p.repsMin) {
    // ¿También la sesión anterior, con la misma carga, quedó bajo el piso?
    const streak = past.slice(-P.no_llega_bajar_tras_sesiones).every((s) => {
      const k = Math.max(...s.sets.map((x) => x.kg));
      return (
        k === kg &&
        Math.min(...s.sets.filter((x) => x.kg === k).map((x) => x.reps)) <
          p.repsMin
      );
    });
    if (loaded && past.length >= P.no_llega_bajar_tras_sesiones && streak) {
      const lower = floorTo(kg * (1 - P.no_llega_bajar_carga_pct), step);
      return {
        reason: "bajar",
        rule: "SES-META-01",
        sets: all(lower, p.repsMin),
        text: `Hoy baja a ${fmtKg(lower)} kg × ${p.repsMin}: ${P.no_llega_bajar_tras_sesiones} sesiones seguidas sin llegar a ${p.repsMin} con ${fmtKg(kg)} kg.`,
        last,
      };
    }
    const lower = loaded
      ? floorTo(kg * (1 - P.no_llega_bajar_carga_pct), step)
      : null;
    return {
      reason: "mantener",
      rule: "SES-META-01",
      sets: all(loaded ? kg : null, p.repsMin),
      text: loaded
        ? `Mantén ${fmtKg(kg)} kg y busca llegar a ${p.repsMin} (${before}). Si hoy tampoco sale, la próxima bajamos a ${fmtKg(lower!)}.`
        : `Busca llegar a ${p.repsMin} reps (${before}).`,
      last,
    };
  }

  // Dentro del rango: mismo peso y +1 rep en la primera serie que no llegó.
  const repsAt = (i: number) =>
    Math.max(
      p.repsMin,
      Math.min(p.repsMax, (last.sets[i] ?? last.sets.at(-1)!).reps),
    );
  const sets = Array.from({ length: count }, (_, i) => ({
    kg: loaded ? kg : null,
    reps: repsAt(i),
  }));
  const target = sets.findIndex((s) => s.reps < p.repsMax);
  const i = target >= 0 ? target : 0;
  const was = sets[i]!.reps;
  sets[i] = { ...sets[i]!, reps: Math.min(p.repsMax, was + 1) };
  const which = i === 0 ? "la primera serie" : `la serie ${i + 1}`;
  return {
    reason: "sumar_reps",
    rule: "SES-META-01",
    sets,
    text: loaded
      ? `Hoy te toca ${fmtKg(kg)} kg × ${sets[i]!.reps} en ${which} porque ${before}: mismo peso, una rep más.`
      : `Hoy busca ${sets[i]!.reps} reps en ${which} porque ${before}.`,
    last,
  };
}

/* ── RIR con un toque (SES-RIR-01) ─────────────────────────────────────── */

/** Los botones del RIR: 0, 1, 2, 3, 4+ (el último guarda `rir_toque_max`). */
export const RIR_TAPS = Array.from({ length: V.rir_toque_max + 1 }, (_, i) => ({
  value: i,
  label: i === V.rir_toque_max ? `${i}+` : `${i}`,
}));

/** ¿Le sobró tanto que conviene subir el peso en la siguiente serie? */
export function suggestRaise(
  rir: number | null | undefined,
  rirMax: number | null | undefined,
): boolean {
  if (rir == null) return false;
  const max = rirMax ?? (V.rir.base as [number, number])[1];
  return rir >= max + V.rir_sobre_objetivo_sugerir_subir;
}

/* ── Resumen al terminar (SES-RESUMEN-01) ──────────────────────────────── */

export type SummaryExercise = {
  exerciseId: string;
  name: string;
  /** Las series efectivas de hoy. */
  today: SetLog[];
  /** Sesiones anteriores del ejercicio (sin la de hoy). */
  history: readonly DatedExerciseSession[];
  goal: ExerciseGoal | null;
  /** La prescripción, para decir la meta de la próxima vez. */
  prescription: Prescription | null;
  /** Fecha local de la sesión (AAAA-MM-DD). */
  date: string;
};

export type SessionSummaryNotes = {
  records: { exerciseId: string; text: string }[];
  up: { exerciseId: string; text: string }[];
  keep: { exerciseId: string; text: string }[];
};

/**
 * Récords (peso × reps o 1RM estimado por encima de todo lo anterior), lo
 * que subió frente a la vez anterior y lo que conviene mantener (no llegó a
 * la meta o se quedó bajo el piso del rango).
 */
export function sessionSummaryNotes(
  exercises: readonly SummaryExercise[],
): SessionSummaryNotes {
  const out: SessionSummaryNotes = { records: [], up: [], keep: [] };
  for (const e of exercises) {
    const sets = e.today.filter((s) => s.reps > 0);
    if (!sets.length) continue;
    const past = e.history.flatMap((s) => s.sets).filter((s) => s.reps > 0);
    const bestToday = sets.reduce((a, b) =>
      epley(b.kg, b.reps) > epley(a.kg, a.reps) ? b : a,
    );
    const topKg = Math.max(...sets.map((s) => s.kg));

    if (past.length && topKg > 0) {
      const pastKg = Math.max(...past.map((s) => s.kg));
      const pastE1rm = Math.max(...past.map((s) => epley(s.kg, s.reps)));
      const atTopKg = sets.filter((s) => s.kg === topKg);
      const repsAtTop = Math.max(...atTopKg.map((s) => s.reps));
      const pastRepsAtKg = Math.max(
        0,
        ...past.filter((s) => s.kg === topKg).map((s) => s.reps),
      );
      if (topKg > pastKg)
        out.records.push({
          exerciseId: e.exerciseId,
          text: `${e.name}: nuevo récord de peso, ${fmtKg(topKg)} kg × ${repsAtTop}.`,
        });
      else if (topKg === pastKg && repsAtTop > pastRepsAtKg)
        out.records.push({
          exerciseId: e.exerciseId,
          text: `${e.name}: récord con ${fmtKg(topKg)} kg, ${repsAtTop} reps.`,
        });
      else if (epley(bestToday.kg, bestToday.reps) > pastE1rm)
        out.records.push({
          exerciseId: e.exerciseId,
          text: `${e.name}: tu mejor 1RM estimado, ~${fmtKg(Math.round(epley(bestToday.kg, bestToday.reps) * 2) / 2)} kg.`,
        });
    }

    const prev = [...e.history]
      .sort((a, b) => a.date.localeCompare(b.date))
      .at(-1);
    if (prev) {
      const prevKg = Math.max(...prev.sets.map((s) => s.kg));
      const reps = (xs: SetLog[], k: number) =>
        xs.filter((s) => s.kg === k).reduce((t, s) => t + s.reps, 0);
      if (topKg > prevKg)
        out.up.push({
          exerciseId: e.exerciseId,
          text: `${e.name}: +${fmtKg(Math.round((topKg - prevKg) * 100) / 100)} kg frente a la vez anterior.`,
        });
      else if (topKg === prevKg && reps(sets, topKg) > reps(prev.sets, prevKg))
        out.up.push({
          exerciseId: e.exerciseId,
          text: `${e.name}: +${reps(sets, topKg) - reps(prev.sets, prevKg)} ${reps(sets, topKg) - reps(prev.sets, prevKg) === 1 ? "rep" : "reps"} con el mismo peso.`,
        });
    }

    const missed =
      e.goal &&
      e.goal.reason !== "prueba" &&
      e.goal.sets.some((g, i) => {
        const s = sets[i];
        return !s || s.reps < g.reps || (g.kg !== null && s.kg < g.kg);
      });
    const p = e.prescription;
    const belowFloor =
      p !== null && Math.min(...sets.map((s) => s.reps)) < p.repsMin;
    if (p && (belowFloor || missed)) {
      // La meta de la próxima vez, con lo de hoy ya contado.
      const tomorrow = new Date(Date.parse(`${e.date}T12:00:00Z`) + DAY)
        .toISOString()
        .slice(0, 10);
      const next = exerciseGoal(
        [...e.history, { date: e.date, sets }],
        p,
        tomorrow,
      ).sets[0]!;
      const target =
        next.kg !== null && next.kg > 0
          ? `${fmtKg(next.kg)} kg × ${next.reps}`
          : `${next.reps} reps`;
      out.keep.push({
        exerciseId: e.exerciseId,
        text: belowFloor
          ? `${e.name}: quedaste bajo ${p.repsMin} reps; la próxima, ${target}.`
          : `${e.name}: no salió la meta de hoy; la próxima, ${target}.`,
      });
    }
  }
  return out;
}
