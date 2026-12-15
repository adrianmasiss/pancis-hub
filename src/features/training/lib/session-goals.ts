/**
 * Puente entre la sesión en pantalla y la progresión del método
 * (`method/lib/progression.ts`): arma la prescripción de cada ejercicio del
 * plan, su meta de hoy (§7.1) y el resumen al terminar. Lo usan la vista de
 * computadora y la del teléfono, para que las dos digan lo mismo.
 */
import {
  exerciseGoal,
  loadStepFor,
  sessionSummaryNotes,
  type DatedExerciseSession,
  type ExerciseGoal,
  type LoadSteps,
  type Prescription,
  type SessionSummaryNotes,
} from "@/features/method/lib/progression";
import type { PlanExerciseView } from "../queries";

/** La prescripción del plan; null si el ejercicio no tiene reps (va por tiempo). */
export function prescriptionOf(e: PlanExerciseView): Prescription | null {
  const min = e.repsMin ?? e.repsMax;
  const max = e.repsMax ?? e.repsMin;
  if (min == null || max == null) return null;
  return {
    repsMin: Math.min(min, max),
    repsMax: Math.max(min, max),
    rirMin: e.rirMin ?? e.rir,
    rirMax: e.rirMax ?? e.rir,
    sets: e.sets,
  };
}

/** Lo que hace falta para la meta: el historial y los escalones de carga. */
export type GoalContext = {
  progression: Record<string, DatedExerciseSession[]>;
  loadSteps?: Partial<LoadSteps> | null;
};

/** La meta de hoy de un ejercicio del plan, o null si no hay reps que medir. */
export function goalFor(
  e: PlanExerciseView,
  ctx: GoalContext,
  today: string,
): ExerciseGoal | null {
  const p = prescriptionOf(e);
  if (!p) return null;
  return exerciseGoal(ctx.progression[e.exerciseId] ?? [], p, today, {
    increment: loadStepFor(e.equipment, ctx.loadSteps),
  });
}

/** «92,5 × 6», «× 8» (sin carga) para las fichas de series pendientes. */
export function setGoalLabel(goal: ExerciseGoal | null, index: number) {
  const g = goal?.sets[index] ?? goal?.sets.at(-1);
  if (!g) return null;
  const kg =
    g.kg === null
      ? ""
      : Number.isInteger(g.kg)
        ? `${g.kg}`
        : g.kg.toFixed(1).replace(".", ",");
  return kg ? `${kg}×${g.reps}` : `×${g.reps}`;
}

/** El resumen de la sesión: récords, lo que subió y lo que conviene mantener. */
export function summaryFor(
  exercises: readonly PlanExerciseView[],
  sets: readonly {
    exerciseId: string;
    isWarmup: boolean;
    weightKg: number | null;
    repetitions: number | null;
    rir?: number | null;
  }[],
  ctx: GoalContext,
  today: string,
): SessionSummaryNotes {
  return sessionSummaryNotes(
    exercises.map((e) => ({
      exerciseId: e.exerciseId,
      name: e.name,
      today: sets
        .filter(
          (s) => s.exerciseId === e.exerciseId && !s.isWarmup && s.repetitions,
        )
        .map((s) => ({
          kg: s.weightKg ?? 0,
          reps: s.repetitions ?? 0,
          rir: s.rir ?? null,
        })),
      history: (ctx.progression[e.exerciseId] ?? []).filter(
        (x) => x.date < today,
      ),
      goal: goalFor(e, ctx, today),
      increment: loadStepFor(e.equipment, ctx.loadSteps),
      prescription: prescriptionOf(e),
      date: today,
    })),
  );
}
