"use client";

import { useEffect, useState } from "react";
import reglas from "@/features/method/reglas.json";
import type { RoutineGuide } from "@/features/method/lib/routine-guide";
import {
  guideDraft,
  methodPrescriptions,
} from "@/features/training/routine-guide-actions";
import type {
  DraftDay,
  DraftExercise,
} from "@/features/training/routine-guide";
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

/**
 * La guía del borrador, pedida 400 ms después del último cambio. Solo se
 * muestra la del borrador vigente (una respuesta vieja no pisa la nueva).
 */
export function useRoutineGuide(days: DraftDay[]): {
  guide: RoutineGuide | null;
  loading: boolean;
} {
  const key = JSON.stringify(days);
  const [state, setState] = useState<{ key: string; guide: RoutineGuide }>();

  useEffect(() => {
    // Al cambiar el borrador, la limpieza apaga la respuesta vieja.
    let alive = true;
    const id = window.setTimeout(() => {
      void guideDraft({ days: JSON.parse(key) }).then((r) => {
        if (alive && !("error" in r)) setState({ key, guide: r.guide });
      });
    }, 400);
    return () => {
      alive = false;
      window.clearTimeout(id);
    };
  }, [key]);

  return {
    guide: state?.guide ?? null,
    loading: state?.key !== key,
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
 * elegido a mano. Si el ejercicio no tiene etiquetas del motor, las series
 * base y las reps de compuesto del método (RUT-VOL-01).
 */
export async function prescriptionOf(
  pick: CatalogPick,
): Promise<ExerciseValues & Partial<DraftExercise>> {
  const r = await methodPrescriptions({ exerciseIds: [pick.id] });
  const v = "error" in r ? undefined : r.values[pick.id];
  if (v) return v;
  return {
    sets: V.series_por_ejercicio.base,
    repsMin: V.reps.compuesto[0]!,
    repsMax: V.reps.compuesto[1]!,
    rir: null,
    restSeconds: null,
  };
}
