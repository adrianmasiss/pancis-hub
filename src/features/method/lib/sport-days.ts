/**
 * Deporte con días fijos (pregunta 15, D-P9-06). Si la persona dice qué días
 * juega y su deporte tiene un MET del Compendio, el deporte se suma en esos
 * días con el ajuste de «deporte extra» (§4.6: el 50–75 % del gasto
 * estimado) y el factor de actividad deja de contarlo (sin factor híbrido).
 * Sin días, o con un deporte que no se puede estimar, todo sigue como antes:
 * factor híbrido y sin ajuste automático.
 *
 * Puro.
 */
import { sportMet, type MetKey } from "./energy-availability";
import { WEEKDAYS, type Weekday } from "./profile";

export type SportProfile = {
  sport?: "ninguno" | "cardio" | "deporte" | "correr";
  sportDetail?: string;
  sportWeekdays?: readonly Weekday[];
  sportMinutes?: number;
  sessionMinutes?: number;
};

export type ScheduledSport = {
  met: MetKey;
  minutes: number;
  weekdays: Weekday[];
};

/** El deporte con días fijos, o `null` si no lo hay o no se puede estimar. */
export function scheduledSport(p: SportProfile): ScheduledSport | null {
  if (p.sport !== "deporte" && p.sport !== "correr") return null;
  if (!p.sportWeekdays?.length) return null;
  const met = sportMet(p.sport, p.sportDetail);
  // Sin minutos del deporte, los de la sesión de pesas (como el gasto, §4.2).
  const minutes = p.sportMinutes ?? p.sessionMinutes;
  if (!met || !minutes) return null;
  return { met, minutes, weekdays: [...p.sportWeekdays] };
}

/** Día de la semana de una fecha `YYYY-MM-DD` (sin depender de la zona). */
export function weekdayOf(date: string): Weekday {
  const d = new Date(`${date}T12:00:00Z`).getUTCDay(); // 0 = domingo
  return WEEKDAYS[(d + 6) % 7]!.id;
}

/** Índices 0 = lunes … 6 = domingo de los días del deporte. */
export function sportWeekdayIndexes(p: SportProfile): number[] {
  const s = scheduledSport(p);
  return s
    ? s.weekdays
        .map((w) => WEEKDAYS.findIndex((d) => d.id === w))
        .filter((i) => i >= 0)
    : [];
}

/** El «deporte extra» que se aplica solo ese día, si es día de deporte. */
export function autoSportAdjustment(
  p: SportProfile,
  date: string,
): { extraMet: MetKey; extraMinutes: number } | null {
  const s = scheduledSport(p);
  if (!s || !s.weekdays.includes(weekdayOf(date))) return null;
  return { extraMet: s.met, extraMinutes: s.minutes };
}
