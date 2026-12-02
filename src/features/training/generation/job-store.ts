"use client";

import { useSyncExternalStore } from "react";
import type { RoutineJobView } from "@/features/training/generate-actions";

/**
 * La generación de rutina en curso, compartida entre la pantalla de avance,
 * la píldora flotante y el vigilante global. `t0` es el inicio en el reloj
 * de ESTE dispositivo (servidor menos lo transcurrido), para no depender de
 * que los relojes coincidan. `viewing`: la pantalla de avance está abierta y
 * ella misma muestra el resultado (el vigilante no avisa encima).
 */
type State = {
  job: RoutineJobView | null;
  t0: number;
  viewing: number;
  /** Ya se preguntó al servidor al menos una vez. */
  loaded: boolean;
};

let state: State = { job: null, t0: 0, viewing: 0, loaded: false };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function setRoutineJob(job: RoutineJobView | null) {
  const sameRun = job && state.job?.id === job.id;
  state = {
    ...state,
    job,
    loaded: true,
    t0: job ? (sameRun ? state.t0 : Date.now() - job.elapsedMs) : 0,
  };
  emit();
}

/** La pantalla de avance se registra mientras está montada. */
export function holdRoutineView(): () => void {
  state = { ...state, viewing: state.viewing + 1 };
  emit();
  return () => {
    state = { ...state, viewing: Math.max(0, state.viewing - 1) };
    emit();
  };
}

export function getRoutineState(): State {
  return state;
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useRoutineJob(): State {
  return useSyncExternalStore(subscribe, getRoutineState, () => SERVER);
}
const SERVER: State = { job: null, t0: 0, viewing: 0, loaded: false };

/** Para que la pantalla y la píldora pidan un refresco sin esperar al ciclo. */
let pokeFn: (() => void) | null = null;
export function setRoutinePoke(fn: (() => void) | null) {
  pokeFn = fn;
}
export function pokeRoutineJob() {
  pokeFn?.();
}
