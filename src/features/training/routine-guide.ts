/**
 * La guía de la rutina del lado del servidor (entreno-mejoras): el contexto
 * de la persona (metas de series, tiempo, equipo y molestias) y la foto de
 * una rutina en borrador lista para `routineGuide`. Solo servidor; no es un
 * archivo de acciones.
 */
import reglas from "@/features/method/reglas.json";
import type { createClient } from "@/lib/supabase/server";
import type { CheckOptions } from "@/features/method/lib/routine";
import {
  snapshotForCheck,
  type CatalogExercise,
} from "@/features/method/lib/routine-edit";
import {
  injuredJoints,
  volumeTargets,
  type EngineInput,
  type VolumeTarget,
} from "@/features/method/lib/routine-engine";
import { routineGuide } from "@/features/method/lib/routine-guide";
import { sportWeekdayIndexes } from "@/features/method/lib/sport-days";
import type { PlanSnapshot } from "@/features/training/lib/plan-versions";
import { loadEngineInput } from "./engine-input";

type Supa = Awaited<ReturnType<typeof createClient>>;

const V = reglas.valores;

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

export type GuideContext = {
  targets: Partial<Record<string, VolumeTarget>>;
  maxMinutes: number;
  options: CheckOptions;
  engineInput: EngineInput;
};

/** Metas, tiempo, equipo y molestias de la persona (las mismas del motor). */
export async function loadGuideContext(
  supabase: Supa,
  userId: string,
  daysPerWeek?: number,
): Promise<GuideContext> {
  const { p, engineInput, inventory, injuryZones } = await loadEngineInput(
    supabase,
    userId,
    {
      // Sin días elegidos, el piso del rango del método (solo para el motor).
      daysPerWeek: daysPerWeek ?? V.dias_pesas_rango[0]!,
      // Se reemplaza abajo con la del perfil: aquí solo hace falta un valor.
      sessionMinutes: V.sesion_minutos_opciones[1]!,
      level: "principiante",
      equipment: [],
    },
  );
  // Pregunta 11; sin respuesta, la opción del medio del cuestionario.
  const maxMinutes = p.sessionMinutes ?? V.sesion_minutos_opciones[1]!;
  const input = { ...engineInput, sessionMinutes: maxMinutes };
  const zoneLabels = injuryZones.flatMap((z) =>
    z === "otra" ? [] : [z === "espalda_baja" ? "espalda baja" : z],
  );
  return {
    targets: volumeTargets(input),
    maxMinutes,
    engineInput: input,
    options: {
      inventory,
      injuredJoints: injuredJoints(injuryZones),
      injuryZones: zoneLabels,
      legPriority: (p.priorities ?? []).some(
        (x) => x === "pierna" || x === "gluteo",
      ),
      priorities: p.priorities ?? [],
      sportWeekdays: sportWeekdayIndexes(p),
    },
  };
}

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
  ctx: GuideContext,
) {
  // La revisión del día de deporte necesita los días de la semana de cada
  // sesión; en un borrador no se conocen, así que se omite.
  const { sportWeekdays: _sport, ...options } = ctx.options;
  void _sport;
  return routineGuide(snapshotForCheck(snap, catalog), {
    targets: ctx.targets,
    maxMinutes: ctx.maxMinutes,
    options,
  });
}
