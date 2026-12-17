/**
 * Lo que el motor de rutinas necesita de la persona (perfil, fase, equipo,
 * experiencia). Lo comparten la generación («Armar rutina») y el recálculo
 * del copiloto, para que las dos armen exactamente la misma rutina.
 */
import { scheduledSport } from "@/features/method/lib/sport-days";
import type { createClient } from "@/lib/supabase/server";
import {
  parseMethodProfile,
  type Experience,
} from "@/features/method/lib/profile";
import { routineExperience } from "@/features/method/lib/experience";
import {
  inventoryFromLegacy,
  machineItemIds,
  presetItems,
} from "@/features/method/lib/equipment";
import type {
  EngineInput,
  EngineRoutine,
} from "@/features/method/lib/routine-engine";
import type { PlanSnapshot } from "@/features/training/lib/plan-versions";
import type { MethodPhase } from "@/features/method/lib/targets";

type Supa = Awaited<ReturnType<typeof createClient>>;

/** Nivel del cuestionario viejo → tramo de experiencia (el más prudente). */
export const LEVEL_TO_EXPERIENCE: Record<string, Experience> = {
  principiante: "menos_6_meses",
  intermedio: "6_24_meses",
  avanzado: "2_5_anos",
};

export type EngineQuestionnaire = {
  daysPerWeek: number;
  sessionMinutes: number;
  level: string;
  equipment: string[];
};

export async function loadEngineInput(
  supabase: Supa,
  userId: string,
  q: EngineQuestionnaire,
) {
  const [
    { data: profileRow },
    { data: activeTarget },
    { data: inventoryRows },
    { data: equipmentRows },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("method_profile, plan_seed")
      .eq("id", userId)
      .maybeSingle(),
    supabase
      .from("nutrition_targets")
      .select("calculation_inputs")
      .eq("user_id", userId)
      .eq("status", "active")
      .maybeSingle(),
    supabase
      .from("user_equipment_inventories")
      .select("location, items")
      .eq("user_id", userId),
    supabase.from("equipment_items").select("id, group_id"),
  ]);
  const p = parseMethodProfile(profileRow?.method_profile);
  const inputs = activeTarget?.calculation_inputs as {
    phase?: MethodPhase;
    aggressive?: boolean;
  } | null;
  const phase = inputs?.phase ?? null;
  const equipmentCatalog = equipmentRows ?? [];

  // Inventario (§3.4): lo guardado, de todos sus lugares. Si no hay, el de
  // su respuesta vieja o el del equipo grueso que mandó el cuestionario.
  const saved = (inventoryRows ?? []).flatMap((r) =>
    Array.isArray(r.items) ? (r.items as string[]) : [],
  );
  const inventory = saved.length
    ? [...new Set(saved)]
    : (inventoryFromLegacy(p.equipment, equipmentCatalog)?.items ??
      presetItems(
        q.equipment.includes("gimnasio") || q.equipment.includes("maquinas")
          ? "gimnasio_completo"
          : q.equipment.includes("mancuernas")
            ? "casa_mancuernas"
            : "peso_corporal_bandas",
        equipmentCatalog,
      ));

  // RUT-EXP-01: sin experiencia registrada, la rutina va como principiante.
  const experience = routineExperience(
    p.experience,
    LEVEL_TO_EXPERIENCE[q.level],
  );
  const injuryZones = p.injuryZones ?? [];
  const seed = profileRow?.plan_seed ?? userId;
  const engineInput = {
    seed,
    daysPerWeek: q.daysPerWeek,
    sessionMinutes: q.sessionMinutes,
    experience,
    goal: p.routineGoal ?? p.goal,
    priorities: p.priorities ?? [],
    injuryZones,
    inventory,
    machineItems: machineItemIds(equipmentCatalog),
    sleepHours: p.sleepHours,
    stress: p.stress,
    phase,
    aggressive: Boolean(inputs?.aggressive),
    trainingDays: p.trainingDays,
    // D-P9-06: solo si el deporte tiene días y se puede estimar.
    sportDays: scheduledSport(p)?.weekdays,
    liked: p.exercisesLiked,
    disliked: p.exercisesDisliked,
    feared: p.fearedExercises,
    trainingStyle: p.trainingStyle,
  };
  return {
    p,
    phase,
    inventory,
    experience,
    injuryZones,
    seed,
    engineInput: engineInput as EngineInput,
  };
}

/** La rutina del motor como foto de versión (para el antes y el después). */
export function engineRoutineToSnapshot(
  routine: EngineRoutine,
  name: string,
  objective: string | null,
): PlanSnapshot {
  return {
    name,
    objective,
    days: routine.days.map((d, dayIndex) => ({
      name: d.name,
      dayIndex,
      exercises: d.slots.map((s, position) => ({
        exerciseId: s.exercise.id,
        exerciseName: s.exercise.name,
        position,
        sets: s.sets,
        repsMin: s.repsMin,
        repsMax: s.repsMax,
        rir: s.rirMax,
        rpe: null,
        tempo: null,
        restSeconds: s.restMin,
        rirMin: s.rirMin,
        rirMax: s.rirMax,
        restMin: s.restMin,
        restMax: s.restMax,
        notes: s.why ? s.why.slice(0, 400) : null,
      })),
    })),
  };
}
