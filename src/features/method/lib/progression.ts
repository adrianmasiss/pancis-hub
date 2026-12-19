/**
 * Progresión del Método AMS (especificación §5.6 y §7.1), pura: doble
 * progresión, estancamiento, fatiga general, la meta de cada serie en la
 * sesión («hoy te toca»), el aviso del RIR y el resumen al terminar.
 * Todo número sale de `reglas.json`.
 */
import reglas from "../reglas.json";

const V = reglas.valores;
const P = V.progresion;
const IC = V.incrementos_carga;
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

/**
 * Kilos con coma y hasta dos decimales, sin ceros de más: 1,25 (un disco por
 * lado), 2,5 y 60. Antes se redondeaba a un decimal y 1,25 salía «1,3».
 */
export const fmtKg = (kg: number) =>
  String(Math.round(kg * 100) / 100).replace(".", ",");

/** Epley: 1RM estimado de una serie. */
export const epley = (kg: number, reps: number) => kg * (1 + reps / 30);

/**
 * El escalón de carga por tipo de equipo (§7.1: «2,5 kg en barra, siguiente
 * mancuerna o placa»). Son parámetros de producto que la persona puede
 * cambiar (`method_profile.loadSteps`), no evidencia.
 */
export type LoadKind = "barra" | "mancuernas" | "maquina";
export type LoadSteps = Record<LoadKind, number>;

export const DEFAULT_LOAD_STEPS: LoadSteps = {
  barra: IC.barra_kg,
  mancuernas: IC.mancuernas_kg,
  maquina: IC.maquina_kg,
};

/** Las opciones que se ofrecen para cada escalón. */
export const LOAD_STEP_OPTIONS = IC.opciones_kg as Record<LoadKind, number[]>;

/** El incremento por defecto (barra), para cuando no se sabe el equipo. */
export const MIN_INCREMENT = IC.barra_kg;

/**
 * El tipo de escalón según el equipo del catálogo: mancuernas y kettlebell
 * van por pares; polea y máquina por la pila; lo demás (barra, discos o
 * lastre en peso corporal) por placas de barra.
 */
export function loadKindOf(equipment: string | null | undefined): LoadKind {
  const e = (equipment ?? "").toLowerCase();
  if (e.includes("mancuerna") || e.includes("kettlebell")) return "mancuernas";
  if (e.includes("maquina") || e.includes("máquina") || e.includes("polea"))
    return "maquina";
  return "barra";
}

export function loadStepFor(
  equipment: string | null | undefined,
  steps: Partial<LoadSteps> | null | undefined,
): number {
  const kind = loadKindOf(equipment);
  return steps?.[kind] ?? DEFAULT_LOAD_STEPS[kind];
}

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
 * subir un escalón (`incrementos_carga`, el de barra salvo otro) y volver al
 * piso.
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
    const next = kg + (opts.increment ?? MIN_INCREMENT);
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
 * La carga para retomar tras una pausa: de las que se arman bajando
 * escalones desde la anterior, la más cercana al tope de `regreso_carga_pct`
 * (90 %) sin bajar del piso (85 %); en un empate, la más baja. Null si
 * ningún escalón cae en ese rango (cargas chicas): entonces se mantiene el
 * peso y se baja volumen (`regreso_sin_escalon`).
 */
export function returnLoad(kg: number, step = MIN_INCREMENT): number | null {
  const [lo, hi] = P.regreso_carga_pct as [number, number];
  const options: number[] = [];
  for (let n = 1; kg - n * step >= kg * lo - 1e-9; n++)
    options.push(Math.round((kg - n * step) * 100) / 100);
  if (!options.length) return null;
  const target = kg * hi;
  return options.reduce((best, x) =>
    Math.abs(x - target) < Math.abs(best - target) - 1e-9 ||
    (Math.abs(Math.abs(x - target) - Math.abs(best - target)) < 1e-9 &&
      x < best)
      ? x
      : best,
  );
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
    if (!loaded)
      return {
        reason: "regreso",
        rule: "SES-META-01",
        sets: all(null, reps),
        text: `Retomas después de una pausa: hoy ${reps} reps dejando ${reserve} en reserva.`,
        last,
      };
    const back = returnLoad(kg, step);
    if (back !== null)
      return {
        reason: "regreso",
        rule: "SES-META-01",
        sets: all(back, reps),
        text: `Retomas después de una pausa: hoy ${fmtKg(back)} kg × ${reps} (antes ${fmtKg(kg)} kg) y en las próximas sesiones vuelves a tu carga.`,
        last,
      };
    // Ningún escalón entre el 85 % y la carga de antes: mismo peso, menos
    // volumen (2 reps menos o, si quedaría bajo el piso, una serie menos).
    const R = V.regreso_sin_escalon;
    const fewer = reps - R.bajar_reps;
    if (fewer >= p.repsMin)
      return {
        reason: "regreso",
        rule: "SES-META-01",
        sets: all(kg, fewer),
        text: `Retomas después de una pausa: hoy ${fmtKg(kg)} kg × ${fewer}, ${R.bajar_reps} reps menos que antes (un escalón menos bajaría demasiado la carga), y en las próximas sesiones vuelves a tus reps.`,
        last,
      };
    const n = Math.max(1, count - R.bajar_series);
    return {
      reason: "regreso",
      rule: "SES-META-01",
      sets: Array.from({ length: n }, () => ({ kg, reps })),
      text: `Retomas después de una pausa: hoy ${fmtKg(kg)} kg × ${reps} en ${n === 1 ? "1 serie" : `${n} series`}, ${R.bajar_series === 1 ? "una" : R.bajar_series} menos que antes (un escalón menos bajaría demasiado la carga), y en las próximas sesiones vuelves a tus series.`,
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
    // Carga chica: el escalón es un salto grande; primero se suman reps
    // sobre el tope (hasta `carga_chica_reps_extra`) y después se sube.
    if (step / kg > IC.carga_chica_salto_pct) {
      const ceiling = p.repsMax + IC.carga_chica_reps_extra;
      if (!top.every((s) => atTop(s, ceiling, p.rirMin))) {
        const sets = Array.from({ length: count }, (_, i) => ({
          kg,
          reps: Math.max(
            p.repsMin,
            Math.min(ceiling, (last.sets[i] ?? last.sets.at(-1)!).reps),
          ),
        }));
        const k = Math.max(
          0,
          sets.findIndex((x) => x.reps < ceiling),
        );
        sets[k] = { kg, reps: Math.min(ceiling, sets[k]!.reps + 1) };
        const which = k === 0 ? "la primera serie" : `la serie ${k + 1}`;
        return {
          reason: "sumar_reps",
          rule: "SES-META-01",
          sets,
          text: `Hoy te toca ${fmtKg(kg)} kg × ${sets[k]!.reps} en ${which} porque ${before}: subir ${fmtKg(step)} kg sería un salto del ${Math.round((step / kg) * 100)} %, así que primero sumas reps (hasta ${ceiling}).`,
          last,
        };
      }
    }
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
  /** El escalón de carga del ejercicio (por su equipo). */
  increment?: number;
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
        { increment: e.increment },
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
