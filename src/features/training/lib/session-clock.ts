/**
 * El reloj de la sesión y la casilla de RIR de cada serie (ronda 4), puros
 * para poder probarlos. La pantalla (active-workout.tsx) solo los usa.
 */

/** Un descanso en marcha: termina en `endsAt` (ms). */
export type RestTimer = { endsAt: number };

/**
 * Lo que dura la sesión sin las pausas: las ya guardadas en el servidor
 * (`pausedSeconds`), las cerradas en este teléfono que el servidor aún no
 * devolvió (`sentMs`) y la que está en curso (`pauseSince`).
 */
export function sessionElapsedMs(p: {
  now: number;
  startedAt: number;
  pausedSeconds: number;
  sentMs?: number;
  pauseSince: number | null;
}): number {
  const ongoing = p.pauseSince !== null ? p.now - p.pauseSince : 0;
  const paused = p.pausedSeconds * 1000 + (p.sentMs ?? 0) + ongoing;
  return Math.max(0, p.now - p.startedAt - paused);
}

/** Lo que falta del descanso; en pausa queda congelado donde se pausó. */
export function restRemainingMs(
  rest: RestTimer | null,
  now: number,
  pauseSince: number | null,
): number {
  if (!rest) return 0;
  return Math.max(0, rest.endsAt - (pauseSince ?? now));
}

/**
 * Al reanudar: cuánto duró la pausa (lo que se descuenta de la sesión, en
 * segundos enteros) y el descanso corrido lo mismo, para que siga donde
 * quedó.
 */
export function resumeFromPause(p: {
  now: number;
  pauseSince: number;
  rest: RestTimer | null;
}): { extraMs: number; seconds: number; rest: RestTimer | null } {
  const extraMs = Math.max(0, p.now - p.pauseSince);
  return {
    extraMs,
    seconds: Math.round(extraMs / 1000),
    rest: p.rest ? { endsAt: p.rest.endsAt + extraMs } : null,
  };
}

/** Lo mínimo de un ejercicio de la rutina para su RIR objetivo. */
export type RirTargetSource = {
  rir: number | null;
  rirMin?: number | null;
  rirMax?: number | null;
};

/** El RIR que pide la rutina como número (en un rango, el alto). */
export function targetRir(ex: RirTargetSource): number | null {
  return ex.rir ?? ex.rirMax ?? ex.rirMin ?? null;
}

/** El RIR objetivo como se lee en la indicación («1–2» en un rango). */
export function rirTargetLabel(
  ex: RirTargetSource | null,
): string | number | null {
  if (!ex) return null;
  return ex.rirMin != null && ex.rirMax != null && ex.rirMin !== ex.rirMax
    ? `${ex.rirMin}–${ex.rirMax}`
    : (ex.rir ?? ex.rirMin ?? ex.rirMax ?? null);
}

/**
 * La casilla de RIR de una fila (el único control de RIR): una serie hecha
 * muestra lo anotado; una por hacer, el objetivo en gris (`hint`) hasta
 * que la persona elige otro valor en la serie actual.
 */
export function rirCell(p: {
  /** El RIR anotado si la serie ya se hizo (`undefined` si no). */
  done?: { rir: number | null };
  current: boolean;
  rirSet: boolean;
  target: string | number | null;
  draftRir: number;
}): { text: string | number; hint: boolean } {
  if (p.done) return { text: p.done.rir ?? "—", hint: false };
  const hint = !(p.current && p.rirSet);
  return {
    text: hint ? (p.target ?? p.draftRir) : p.draftRir,
    hint,
  };
}
