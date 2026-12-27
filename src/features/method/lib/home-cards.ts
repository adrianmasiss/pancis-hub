/**
 * Tarjetas del inicio, «cómo vas» (especificación §7.2, INICIO-TARJ-01).
 * Por reglas y en código: cada tarjeta dice el dato, qué significa y qué
 * hacer, con cifras que salen de los registros. Máximo
 * `tarjetas_inicio_max`, ordenadas por importancia. El modelo rápido solo
 * puede reescribir el texto (ver `cardsNumbersMatch`), nunca los números.
 *
 * Nunca alarma por un día malo: todo se mide por semanas o por sesiones
 * seguidas. Puro: recibe los datos y la fecha.
 */
import { weekBoundsISO } from "@/lib/dates";
import reglas from "../reglas.json";
import { growthBandPctWeek, growthLevel } from "./adjust";
import type { Experience } from "./profile";
import { WEEKDAYS, type Weekday } from "./profile";
import { epley, needsDeload, type ExerciseSession } from "./progression";
import { consecutivePairs, DEFAULT_WEEKDAYS } from "./routine";
import type { MethodPhase, RuleId } from "./targets";

const V = reglas.valores;
const DAY = 86_400_000;

export type CardSet = {
  exerciseId: string;
  name: string;
  muscle: string;
  kg: number;
  reps: number;
};

export type CardSession = {
  /** Fecha local AAAA-MM-DD. */
  date: string;
  planDayId: string | null;
  sets: CardSet[];
};

export type CardPlan = {
  /** Fecha local en que se activó (o creó) la rutina. */
  since: string;
  /**
   * Día de la semana (0 = lunes) de cada día del plan, en su orden. La
   * rutina no los guarda: salen de `planWeekdays`. Sin valor, los del motor.
   */
  weekdays?: number[];
  days: {
    id: string;
    name: string;
    exercises: { muscle: string; sets: number }[];
  }[];
};

export type CardsInput = {
  today: string;
  /** Sesiones terminadas de las últimas `tarjetas_ventana_semanas`. */
  sessions: CardSession[];
  plan: CardPlan | null;
  /** El día del plan que toca ahora (el orden de la rutina). */
  nextDayId: string | null;
  /** Del check-in: null sin objetivos activos. */
  weight: {
    phase: MethodPhase;
    weekNumber: number;
    weightKg: number;
    avgCurrent: number | null;
    avgPrevious: number | null;
    experience: Experience | null;
  } | null;
  /** «espalda» a partir del valor guardado. */
  muscleLabel: (m: string) => string;
  /** La pausa de dieta terminó (AJ-PAUSA-FIN-01): a qué fase se vuelve. */
  pauseEnded?: { resumeLabel: string; weeks?: number } | null;
};

export type CardId =
  | "rendimiento_baja"
  | "musculo"
  | "peso"
  | "rendimiento"
  | "constancia"
  | "bloque"
  | "pausa";

export type CoachCard = {
  id: CardId;
  rule: RuleId;
  tone: "bien" | "atencion" | "neutro";
  title: string;
  text: string;
  action?: { label: string; href: string };
};

const fmt = (n: number, d = 1) =>
  n.toLocaleString("es-ES", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });

const daysBetween = (from: string, to: string) =>
  Math.round(
    (Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / DAY,
  );

const list = (xs: string[]) =>
  xs.length <= 1
    ? (xs[0] ?? "")
    : `${xs.slice(0, -1).join(", ")} y ${xs.at(-1)}`;

/** Por ejercicio, sus sesiones en orden con las series de cada una. */
function byExercise(sessions: CardSession[]) {
  const out = new Map<
    string,
    { name: string; sessions: { date: string; sets: CardSet[] }[] }
  >();
  for (const s of [...sessions].sort((a, b) => a.date.localeCompare(b.date)))
    for (const set of s.sets) {
      if (set.reps <= 0) continue;
      const e = out.get(set.exerciseId) ?? { name: set.name, sessions: [] };
      const last = e.sessions.at(-1);
      if (last?.date === s.date) last.sets.push(set);
      else e.sessions.push({ date: s.date, sets: [set] });
      out.set(set.exerciseId, e);
    }
  return out;
}

const bestE1rm = (sets: CardSet[]) =>
  Math.max(0, ...sets.filter((s) => s.kg > 0).map((s) => epley(s.kg, s.reps)));

/** Rendimiento bajando: 2+ ejercicios que bajan 2 sesiones seguidas. */
function dropCard(i: CardsInput): CoachCard | null {
  const ex = [...byExercise(i.sessions).values()];
  const histories: ExerciseSession[][] = ex.map((e) =>
    e.sessions.map((s) => s.sets.map((x) => ({ kg: x.kg, reps: x.reps }))),
  );
  const { deload, dropping } = needsDeload(histories);
  if (!deload) return null;
  const names = dropping.map((k) => ex[k]!.name);
  return {
    id: "rendimiento_baja",
    rule: "INICIO-TARJ-01",
    tone: "atencion",
    title: `Bajaste en ${names.length} ejercicios`,
    text: `${list(names.slice(0, 3))} rindieron menos ${V.progresion.fatiga_sesiones} sesiones seguidas. Revisemos sueño y calorías antes de tocar la rutina.`,
    action: { label: "Ver mi check-in", href: "/progreso" },
  };
}

/** Tendencia del 1RM estimado en la ventana (solo si sube). */
function strengthCard(i: CardsInput): CoachCard | null {
  const changes = [...byExercise(i.sessions).values()].flatMap((e) => {
    const first = e.sessions[0];
    const last = e.sessions.at(-1);
    if (
      !first ||
      !last ||
      daysBetween(first.date, last.date) < V.tarjetas_dias_minimos.fuerza
    )
      return [];
    const a = bestE1rm(first.sets);
    const b = bestE1rm(last.sets);
    return a > 0 && b > 0 ? [{ name: e.name, pct: ((b - a) / a) * 100 }] : [];
  });
  if (changes.length < 2) return null;
  const avg = changes.reduce((t, c) => t + c.pct, 0) / changes.length;
  const pct = Math.round(avg);
  if (pct <= 0) return null;
  const best = [...changes]
    .filter((c) => c.pct > 0)
    .sort((a, b) => b.pct - a.pct)
    .slice(0, 2)
    .map((c) => c.name);
  return {
    id: "rendimiento",
    rule: "INICIO-TARJ-01",
    tone: "bien",
    title: `Tu fuerza subió ${pct} %`,
    text: `En las últimas ${V.tarjetas_ventana_semanas} semanas tu 1RM estimado subió ${pct} % de promedio en ${changes.length} ejercicios, sobre todo en ${list(best)}. Vas bien: sigue sumando reps antes de subir el peso.`,
  };
}

/**
 * En qué días de la semana cae cada día del plan (0 = lunes). La rutina no
 * guarda el día de la semana, así que se reparte igual que el motor
 * (`routine-engine.ts`, `schedule`): los días que eligió la persona
 * (pregunta 10) con menos días seguidos o, si no eligió, los de por defecto.
 * Null si no hay forma razonable de saberlo (más de 5 días sin elección).
 */
export function planWeekdays(
  n: number,
  trainingDays: readonly Weekday[] | undefined,
): number[] | null {
  if (n < 1) return null;
  const own = [...new Set(trainingDays ?? [])]
    .map((d) => WEEKDAYS.findIndex((w) => w.id === d))
    .filter((i) => i >= 0)
    .sort((a, b) => a - b);
  if (own.length >= n) {
    let best: number[] | null = null;
    const pick = (from: number, acc: number[]) => {
      if (acc.length === n) {
        if (
          !best ||
          consecutivePairs(acc).length < consecutivePairs(best).length
        )
          best = [...acc];
        return;
      }
      for (let k = from; k < own.length; k++) pick(k + 1, [...acc, own[k]!]);
    };
    pick(0, []);
    return best;
  }
  return DEFAULT_WEEKDAYS[n] ?? null;
}

/** Un músculo con menos del 70 % de sus series de la semana. */
function neglectedCard(i: CardsInput): CoachCard | null {
  const plan = i.plan;
  if (
    !plan ||
    daysBetween(plan.since, i.today) <
      V.tarjetas_dias_minimos.musculo_descuidado
  )
    return null;
  // La semana de lunes a hoy: lo que tocaba a esta altura son las series
  // de los días de la rutina planeados hasta hoy (no la meta repartida igual
  // entre 7 días, que avisaba antes de que tocara entrenar ese músculo).
  const bounds = weekBoundsISO(i.today);
  const elapsed = daysBetween(bounds.start, i.today) + 1;
  const weekdays =
    plan.weekdays?.length === plan.days.length
      ? plan.weekdays
      : planWeekdays(plan.days.length, undefined);
  const week = i.sessions.filter(
    (s) => s.date >= bounds.start && s.date <= i.today,
  );
  if (!week.length) return null;
  const planned = new Map<string, number>();
  const dueSoFar = new Map<string, number>();
  for (const [k, d] of plan.days.entries())
    for (const e of d.exercises)
      if (e.muscle) {
        planned.set(e.muscle, (planned.get(e.muscle) ?? 0) + e.sets);
        if (weekdays ? weekdays[k]! < elapsed : false)
          dueSoFar.set(e.muscle, (dueSoFar.get(e.muscle) ?? 0) + e.sets);
      }
  const done = new Map<string, number>();
  for (const s of week)
    for (const set of s.sets)
      if (set.reps > 0) done.set(set.muscle, (done.get(set.muscle) ?? 0) + 1);
  const worst = [...planned.entries()]
    .filter(([, n]) => n > 0)
    .map(([m, n]) => ({
      m,
      n,
      // Sin días de la semana conocidos, la parte proporcional.
      due: weekdays ? (dueSoFar.get(m) ?? 0) : Math.round((n * elapsed) / 7),
      d: done.get(m) ?? 0,
    }))
    .filter((x) => x.due >= 1 && x.d / x.due < V.musculo_descuidado_pct)
    .sort((a, b) => a.d / a.due - b.d / b.due || b.n - a.n)[0];
  if (!worst) return null;
  // El próximo día de la rutina (en su orden) que trabaja ese músculo.
  const start = Math.max(
    0,
    plan.days.findIndex((d) => d.id === i.nextDayId),
  );
  const order = [...plan.days.slice(start), ...plan.days.slice(0, start)];
  const next = order.find((d) => d.exercises.some((e) => e.muscle === worst.m));
  const label = i.muscleLabel(worst.m);
  return {
    id: "musculo",
    rule: "INICIO-TARJ-01",
    tone: "atencion",
    title:
      worst.d === 0
        ? `Esta semana no entrenaste ${label}`
        : `Faltan series de ${label} esta semana`,
    text: `${
      elapsed < 7
        ? `Hasta hoy tu rutina tenía ${worst.due} series de ${label} y llevas ${worst.d}; tu meta semanal es ${worst.n}.`
        : `Esta semana llevas ${worst.d} de ${worst.n} series de ${label}.`
    }${next ? ` Tu próximo día con ${label} es «${next.name}»: empieza por esos ejercicios.` : ""}`,
    action: { label: "Ver la rutina", href: "/entrenamiento" },
  };
}

/** Sesiones hechas / planeadas en la ventana (desde que existe la rutina). */
function consistencyCard(i: CardsInput): CoachCard | null {
  const plan = i.plan;
  if (!plan || !plan.days.length) return null;
  const weeks = Math.min(
    V.tarjetas_ventana_semanas,
    Math.floor(daysBetween(plan.since, i.today) / 7),
  );
  if (weeks < 1) return null;
  const ids = new Set(plan.days.map((d) => d.id));
  const done = i.sessions.filter(
    (s) =>
      s.planDayId &&
      ids.has(s.planDayId) &&
      daysBetween(s.date, i.today) < weeks * 7,
  ).length;
  const planned = plan.days.length * weeks;
  const span =
    weeks === 1 ? "la última semana" : `las últimas ${weeks} semanas`;
  return {
    id: "constancia",
    rule: "INICIO-TARJ-01",
    tone: done >= planned ? "bien" : "neutro",
    title: `${Math.min(done, planned)} de ${planned} sesiones`,
    text:
      done >= planned
        ? `Hiciste todas las sesiones de ${span}. Esa constancia es la que da resultados.`
        : `Llevas ${done} de ${planned} sesiones de ${span}. Cada sesión cuenta: la próxima es la que más suma.`,
  };
}

/** Tendencia de 7 días del peso frente al ritmo de la fase. */
function weightCard(i: CardsInput): CoachCard | null {
  const w = i.weight;
  if (
    !w ||
    w.weekNumber <= 1 ||
    w.avgCurrent === null ||
    w.avgPrevious === null
  )
    return null;
  const change = w.avgCurrent - w.avgPrevious; // + = sube
  let band: [number, number];
  let losing: boolean;
  if (w.phase === "deficit_moderado") {
    band = [V.ritmo_min_pct_peso_semana, V.ritmo_max_pct_peso_semana];
    losing = true;
  } else if (w.phase === "crecimiento_limpio") {
    band = growthBandPctWeek(growthLevel(w.experience));
    losing = false;
  } else return null;
  const [lo, hi] = band.map((p) => (p / 100) * w.weightKg) as [number, number];
  const rate = losing ? -change : change;
  const verb = losing
    ? change <= 0
      ? `Bajas ${fmt(Math.abs(change), 2)} kg por semana`
      : `Subiste ${fmt(change, 2)} kg esta semana`
    : change >= 0
      ? `Subes ${fmt(change, 2)} kg por semana`
      : `Bajaste ${fmt(Math.abs(change), 2)} kg esta semana`;
  const goal = `la meta es ${fmt(lo, 2)}–${fmt(hi, 2)} kg por semana`;
  const inRange = rate >= lo && rate <= hi;
  // En déficit, algo más lento que la meta pero sobre el mínimo del
  // check-in (§7.4, ~0,25 % por semana): no es alarma.
  const adjustMin = (V.ajustes.ritmo_min_pct_semana / 100) * w.weightKg;
  if (losing && !inRange && rate >= adjustMin && rate < lo)
    return {
      id: "peso",
      rule: "INICIO-TARJ-01",
      tone: "neutro",
      title: "Tu peso baja algo lento",
      text: `${verb}; ${goal}. El check-in solo propone cambios por debajo de ${fmt(adjustMin, 2)} kg por semana: sigue con el plan.`,
    };
  return {
    id: "peso",
    rule: "INICIO-TARJ-01",
    tone: inRange ? "bien" : "atencion",
    title: inRange ? "Tu peso va en rango" : "Tu peso va fuera del ritmo",
    text: inRange
      ? `${verb}; ${goal}. Vas en rango: sigue igual.`
      : `${verb}; ${goal}. Una semana sola puede ser agua: el check-in mira la tendencia y te dice si toca ajustar.`,
    action: inRange
      ? undefined
      : { label: "Ver mi check-in", href: "/progreso" },
  };
}

/** Terminó la pausa de dieta (AJ-PAUSA-FIN-01): aviso para retomar el plan. */
function pauseCard(i: CardsInput): CoachCard | null {
  if (!i.pauseEnded) return null;
  return {
    id: "pausa",
    rule: "AJ-PAUSA-FIN-01",
    tone: "atencion",
    title: "Terminó tu pausa de dieta",
    text: `Cumpliste las ${i.pauseEnded.weeks ?? V.pausa_dieta_semanas} semanas en mantenimiento. En tu check-in está la propuesta para volver a ${i.pauseEnded.resumeLabel}, con las calorías de antes y de después: decides tú.`,
    action: { label: "Ver mi check-in", href: "/progreso" },
  };
}

/**
 * Fin de un bloque de 8–12 semanas con la misma rutina (§7.5, BLOQUE-01):
 * reporte corto y propuesta de rotar ejercicios. La rotación se hace desde la
 * rutina, con su propia confirmación.
 */
function blockCard(i: CardsInput): CoachCard | null {
  if (!i.plan) return null;
  const [from] = V.bloque_semanas as [number, number];
  const weeks = Math.floor(daysBetween(i.plan.since, i.today) / 7);
  if (weeks < from) return null;
  const strength = strengthCard(i);
  const [r0, r1] = V.rotacion_ejercicios_por_sesion as [number, number];
  return {
    id: "bloque",
    rule: "BLOQUE-01",
    tone: "neutro",
    title: `Terminaste un bloque de ${weeks} semanas`,
    text: `${strength ? `${strength.title} en las últimas ${V.tarjetas_ventana_semanas} semanas. ` : ""}Es buen momento para rotar ${r0}–${r1} ejercicios por sesión (los que progresan se quedan) o ajustar el volumen.`,
    action: { label: "Revisar la rutina", href: "/entrenamiento" },
  };
}

/**
 * Las tarjetas que tocan hoy, de la más a la menos importante: problemas
 * primero (rendimiento bajando, músculo atrasado, peso fuera de ritmo) y
 * después lo que va bien (fuerza, peso en rango, constancia).
 */
export function homeCards(i: CardsInput): CoachCard[] {
  const weight = weightCard(i);
  const ordered = [
    pauseCard(i),
    dropCard(i),
    neglectedCard(i),
    weight?.tone === "atencion" ? weight : null,
    blockCard(i),
    strengthCard(i),
    weight?.tone === "bien" || weight?.tone === "neutro" ? weight : null,
    consistencyCard(i),
  ].filter((c): c is CoachCard => c !== null);
  return ordered.slice(0, V.tarjetas_inicio_max);
}

/* ── Redacción del modelo: solo el texto, nunca los números ───────────── */

/** Los números de un texto, normalizados («0,40» y «0.4» son el mismo). */
export function numbersIn(text: string): string[] {
  return (text.match(/\d+(?:[.,]\d+)?/g) ?? []).map((n) =>
    String(Number(n.replace(",", "."))),
  );
}

/**
 * ¿El texto reescrito usa solo números que ya estaban en la tarjeta? Si el
 * modelo inventa o cambia una cifra, se descarta y queda el texto del código.
 */
export function cardsNumbersMatch(
  original: Pick<CoachCard, "title" | "text">,
  rewritten: { title: string; text: string },
): boolean {
  const allowed = new Set(numbersIn(`${original.title} ${original.text}`));
  return numbersIn(`${rewritten.title} ${rewritten.text}`).every((n) =>
    allowed.has(n),
  );
}

/** Una clave estable de las tarjetas: si cambia un dato, se redacta de nuevo. */
export function cardsKey(cards: CoachCard[]): string {
  let h = 5381;
  for (const ch of cards.map((c) => `${c.id}|${c.title}|${c.text}`).join("§"))
    h = ((h << 5) + h + ch.charCodeAt(0)) | 0;
  return (h >>> 0).toString(36);
}
