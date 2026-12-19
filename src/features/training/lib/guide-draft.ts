/**
 * La guía de una rutina en borrador, sin servidor (ronda 4 de
 * entreno-mejoras): el teléfono la calcula al instante con el mismo código
 * que el servidor. Puro: recibe el contexto de la persona y las fichas de
 * los ejercicios que ya pidió una vez (`guideKit`).
 */
import type { CheckOptions } from "@/features/method/lib/routine";
import {
  snapshotForCheck,
  type CatalogExercise,
} from "@/features/method/lib/routine-edit";
import type { VolumeTarget } from "@/features/method/lib/routine-engine";
import {
  compareGuides,
  routineGuide,
  type RoutineGuide,
  type VolumeChange,
} from "@/features/method/lib/routine-guide";
import type { PlanSnapshot } from "@/features/training/lib/plan-versions";

/** Un ejercicio de la rutina en borrador, como lo edita el teléfono. */
export type DraftExercise = {
  exerciseId: string;
  sets: number | null;
  repsMin: number | null;
  repsMax: number | null;
  rir: number | null;
  restSeconds: number | null;
  rirMin?: number | null;
  rirMax?: number | null;
  restMin?: number | null;
  restMax?: number | null;
  /** El «por qué» corto (RUT-PORQUE-01). */
  notes?: string | null;
};

export type DraftDay = { name: string; exercises: DraftExercise[] };

/** Lo de la persona que la guía necesita (sin el motor). */
export type GuideCtx = {
  targets: Partial<Record<string, VolumeTarget>>;
  maxMinutes: number;
  options: CheckOptions;
};

export type GuideComparison = {
  before: RoutineGuide;
  after: RoutineGuide;
  changes: VolumeChange[];
  warnings: string[];
  minutes: number[][];
};

/** El borrador como foto de rutina, con los nombres del catálogo. */
export function draftToSnapshot(
  days: DraftDay[],
  catalog: ReadonlyMap<string, Pick<CatalogExercise, "name">>,
): PlanSnapshot {
  return {
    name: "",
    objective: null,
    // Como en la base: días y posiciones desde 1 (day_index ≥ 1, position ≥ 1).
    days: days.map((d, i) => ({
      name: d.name || null,
      dayIndex: i + 1,
      exercises: d.exercises.map((e, j) => ({
        exerciseId: e.exerciseId,
        exerciseName: catalog.get(e.exerciseId)?.name ?? "",
        position: j + 1,
        sets: e.sets,
        repsMin: e.repsMin,
        repsMax: e.repsMax,
        rir: e.rir,
        rpe: null,
        tempo: null,
        restSeconds: e.restSeconds,
        rirMin: e.rirMin ?? null,
        rirMax: e.rirMax ?? null,
        restMin: e.restMin ?? null,
        restMax: e.restMax ?? null,
        notes: e.notes ?? null,
      })),
    })),
  };
}

/** La guía de una foto de rutina para esta persona. */
export function guideOf(
  snap: PlanSnapshot,
  catalog: ReadonlyMap<string, CatalogExercise>,
  ctx: GuideCtx,
): RoutineGuide {
  // La revisión del día de deporte necesita los días de la semana de cada
  // sesión; en un borrador no se conocen, así que se omite.
  const { sportWeekdays: _sport, ...options } = ctx.options as CheckOptions & {
    sportWeekdays?: unknown;
  };
  void _sport;
  return routineGuide(snapshotForCheck(snap, catalog), {
    targets: ctx.targets,
    maxMinutes: ctx.maxMinutes,
    options,
  });
}

/** La guía de un borrador. */
export function guideOfDraft(
  days: DraftDay[],
  catalog: ReadonlyMap<string, CatalogExercise>,
  ctx: GuideCtx,
): RoutineGuide {
  return guideOf(draftToSnapshot(days, catalog), catalog, ctx);
}

/** El antes y el después de un cambio en el borrador. */
export function compareDrafts(
  before: DraftDay[],
  after: DraftDay[],
  catalog: ReadonlyMap<string, CatalogExercise>,
  ctx: GuideCtx,
): GuideComparison {
  const prev = guideOfDraft(before, catalog, ctx);
  const next = guideOfDraft(after, catalog, ctx);
  return { before: prev, after: next, ...compareGuides(prev, next) };
}
