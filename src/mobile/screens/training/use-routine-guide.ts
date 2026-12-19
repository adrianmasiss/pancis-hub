"use client";

import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import reglas from "@/features/method/reglas.json";
import type { RoutineGuide } from "@/features/method/lib/routine-guide";
import type { CatalogExercise } from "@/features/method/lib/routine-edit";
import { guideKit } from "@/features/training/routine-guide-actions";
import {
  compareDrafts,
  guideOfDraft,
  type DraftDay,
  type DraftExercise,
  type GuideComparison,
  type GuideCtx,
} from "@/features/training/lib/guide-draft";
import type { CatalogPick, ExerciseValues } from "./routine-edit-kit";

const V = reglas.valores;

/** Lo mínimo de una fila del editor para la guía. */
export type GuideRow = { id: string } & ExerciseValues & {
    rirMin?: number | null;
    rirMax?: number | null;
    restMin?: number | null;
    restMax?: number | null;
    notes?: string | null;
  };

export function toDraft(
  days: { name: string; rows: GuideRow[] }[],
): DraftDay[] {
  return days.map((d) => ({
    name: d.name.trim(),
    exercises: d.rows.map((r) => ({
      exerciseId: r.id,
      sets: r.sets,
      repsMin: r.repsMin,
      repsMax: r.repsMax,
      rir: r.rir,
      restSeconds: r.restSeconds,
      rirMin: r.rirMin ?? null,
      rirMax: r.rirMax ?? null,
      restMin: r.restMin ?? null,
      restMax: r.restMax ?? null,
      notes: r.notes ?? null,
    })),
  }));
}

/** Las series y reps base del método cuando el motor no tiene etiquetas. */
const BASE: ExerciseValues = {
  sets: V.series_por_ejercicio.base,
  repsMin: V.reps.compuesto[0]!,
  repsMax: V.reps.compuesto[1]!,
  rir: null,
  restSeconds: null,
};

/** Avisa que una opción se va a tocar: se piden sus datos por adelantado. */
export const GuidePrefetch = createContext<((id: string) => void) | null>(null);

type Kit = {
  contexts: Record<string, GuideCtx>;
  entries: Map<string, CatalogExercise>;
  prescriptions: Record<string, DraftExercise>;
  /** Ejercicios ya respondidos (aunque el motor no los tenga). */
  known: Record<string, true>;
};

const EMPTY: Kit = {
  contexts: {},
  entries: new Map(),
  prescriptions: {},
  known: {},
};

/**
 * La guía del borrador, calculada en el teléfono (ronda 4): el contexto de
 * la persona y la ficha de cada ejercicio se piden una vez (`guideKit`) y
 * desde ahí agregar, quitar o cambiar un ejercicio actualiza la guía en el
 * mismo cuadro, sin esperar al servidor. Antes cada cambio esperaba 400 ms y
 * un viaje al servidor.
 */
export function useRoutineGuide(days: DraftDay[]) {
  // Lo que ya llegó: en estado para la guía y en una copia para los
  // manejadores (que corren después de `ensure`, fuera del render).
  const [kit, setKit] = useState<Kit>(EMPTY);
  const latest = useRef<Kit>(EMPTY);
  // Lo ya pedido (o en camino): no se vuelve a pedir.
  const asked = useRef({ ids: new Set<string>(), counts: new Set<number>() });
  const inflight = useRef(new Map<string, Promise<void>>());
  const [failed, setFailed] = useState(false);

  const ensure = useCallback(
    (ids: string[], counts: number[] = []): Promise<void> => {
      const newIds = [...new Set(ids)].filter((i) => !asked.current.ids.has(i));
      const newCounts = [...new Set(counts)].filter(
        (c) => !asked.current.counts.has(c),
      );
      const waiting = ids
        .map((i) => inflight.current.get(i))
        .filter((p): p is Promise<void> => Boolean(p));
      if (newIds.length === 0 && newCounts.length === 0)
        return Promise.all(waiting).then(() => undefined);
      newIds.forEach((i) => asked.current.ids.add(i));
      newCounts.forEach((c) => asked.current.counts.add(c));
      const request = guideKit({ ids: newIds, dayCounts: newCounts }).then(
        (r) => {
          newIds.forEach((i) => inflight.current.delete(i));
          if ("error" in r) {
            // Se puede volver a intentar en el siguiente cambio.
            newIds.forEach((i) => asked.current.ids.delete(i));
            newCounts.forEach((c) => asked.current.counts.delete(c));
            setFailed(true);
            return;
          }
          const prev = latest.current;
          const next: Kit = {
            contexts: { ...prev.contexts, ...r.contexts },
            entries: new Map(prev.entries),
            prescriptions: { ...prev.prescriptions, ...r.prescriptions },
            known: { ...prev.known },
          };
          for (const e of r.entries) next.entries.set(e.id, e);
          for (const i of newIds) next.known[i] = true;
          latest.current = next;
          setKit(next);
          setFailed(false);
        },
      );
      newIds.forEach((i) => inflight.current.set(i, request));
      return Promise.all([request, ...waiting]).then(() => undefined);
    },
    [],
  );

  const key = JSON.stringify(days);
  const [minDays, maxDays] = V.dias_pesas_rango as [number, number];

  useEffect(() => {
    // Todos los números de días del método de una vez: cambiar los días
    // tampoco espera.
    const counts = Array.from(
      { length: maxDays - minDays + 1 },
      (_, i) => minDays + i,
    );
    const parsed = JSON.parse(key) as DraftDay[];
    void ensure(
      parsed.flatMap((d) => d.exercises.map((e) => e.exerciseId)),
      [...counts, Math.max(1, parsed.length)],
    );
  }, [key, ensure, minDays, maxDays]);

  const guide = useMemo<RoutineGuide | null>(() => {
    const parsed = JSON.parse(key) as DraftDay[];
    const ctx = kit.contexts[String(Math.max(1, parsed.length))];
    const ready =
      ctx &&
      parsed.every((d) => d.exercises.every((e) => kit.known[e.exerciseId]));
    return ready ? guideOfDraft(parsed, kit.entries, ctx) : null;
  }, [key, kit]);

  /** El antes y el después de un cambio (pide lo que falte, una vez). */
  const compare = useCallback(
    async (
      before: DraftDay[],
      after: DraftDay[],
    ): Promise<GuideComparison | { error: string }> => {
      const all = [...before, ...after].flatMap((d) =>
        d.exercises.map((e) => e.exerciseId),
      );
      const count = Math.max(1, after.length);
      await ensure(all, [count]);
      const ctx = latest.current.contexts[String(count)];
      if (!ctx) return { error: "No pudimos comparar. Intenta de nuevo." };
      return compareDrafts(before, after, latest.current.entries, ctx);
    },
    [ensure],
  );

  /** Las series, reps, RIR y descanso del método, si ya llegaron. */
  const prescription = useCallback(
    (id: string): (ExerciseValues & Partial<DraftExercise>) | null =>
      latest.current.prescriptions[id] ??
      (latest.current.known[id] ? BASE : null),
    [],
  );

  const prefetch = useCallback((id: string) => void ensure([id]), [ensure]);

  return {
    guide,
    loading: guide === null && !failed,
    compare,
    prescription,
    ensure,
    prefetch,
  };
}

/** Grupos que van bajos o sin cubrir: se marcan al elegir otro músculo. */
export function warnGroupsOf(guide: RoutineGuide | null): string[] {
  return (guide?.groups ?? [])
    .filter((g) => g.status === "sin" || g.status === "bajo")
    .map((g) => g.group);
}

/**
 * Series, reps, RIR, descanso y «por qué» del método para un ejercicio
 * elegido a mano: al instante si ya se pidió; si no, las base del método
 * (RUT-VOL-01) y se corrigen cuando llegan.
 */
export function valuesFor(
  pick: CatalogPick,
  prescription: (
    id: string,
  ) => (ExerciseValues & Partial<DraftExercise>) | null,
): { values: ExerciseValues & Partial<DraftExercise>; exact: boolean } {
  const v = prescription(pick.id);
  return v ? { values: v, exact: true } : { values: BASE, exact: false };
}
