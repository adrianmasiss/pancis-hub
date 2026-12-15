/**
 * La foto de una rutina (`PlanSnapshot`) y su escritura: la usan las
 * versiones (guardar y restaurar) y el chat de la rutina (aplicar y
 * deshacer). Solo servidor; no es un archivo de acciones.
 */
import { createClient } from "@/lib/supabase/server";
import type { PlanSnapshot } from "@/features/training/lib/plan-versions";

type Supa = Awaited<ReturnType<typeof createClient>>;

/** Foto de la rutina tal como esta ahora, con nombres del momento. */
export async function buildPlanSnapshot(
  userId: string,
  planId: string,
): Promise<PlanSnapshot | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("workout_plans")
    .select(
      "name, objective, workout_plan_days(name, day_index, workout_plan_exercises(exercise_id, position, sets, target_reps_min, target_reps_max, target_rir, target_rir_min, target_rir_max, target_rpe, tempo, rest_seconds, rest_seconds_min, rest_seconds_max, notes, exercise_catalog(name)))",
    )
    .eq("id", planId)
    .eq("user_id", userId)
    .is("deleted_at", null)
    .maybeSingle();
  if (!data) return null;

  const numberOrNull = (value: unknown) =>
    value === null || value === undefined ? null : Number(value);

  return {
    name: data.name,
    objective: data.objective,
    days: [...(data.workout_plan_days ?? [])]
      .sort((a, b) => a.day_index - b.day_index)
      .map((day) => ({
        name: day.name,
        dayIndex: day.day_index,
        exercises: [...(day.workout_plan_exercises ?? [])]
          .sort((a, b) => a.position - b.position)
          .map((exercise) => ({
            exerciseId: exercise.exercise_id,
            exerciseName: exercise.exercise_catalog?.name ?? "",
            position: exercise.position,
            sets: numberOrNull(exercise.sets),
            repsMin: numberOrNull(exercise.target_reps_min),
            repsMax: numberOrNull(exercise.target_reps_max),
            rir: numberOrNull(exercise.target_rir),
            rpe: numberOrNull(exercise.target_rpe),
            tempo: exercise.tempo,
            restSeconds: numberOrNull(exercise.rest_seconds),
            rirMin: numberOrNull(exercise.target_rir_min),
            rirMax: numberOrNull(exercise.target_rir_max),
            restMin: numberOrNull(exercise.rest_seconds_min),
            restMax: numberOrNull(exercise.rest_seconds_max),
            notes: exercise.notes,
          })),
      })),
  };
}

/**
 * Reemplaza los días y ejercicios de la rutina por los de la foto. Los
 * ejercicios caen en cascada con sus días. «incompleto» si un ejercicio ya
 * no está en el catálogo.
 */
export async function writePlanSnapshot(
  supabase: Supa,
  planId: string,
  snapshot: PlanSnapshot,
): Promise<"ok" | "error" | "incompleto"> {
  const { data: currentDays } = await supabase
    .from("workout_plan_days")
    .select("id")
    .eq("workout_plan_id", planId);

  // Los ejercicios caen en cascada con sus dias.
  if (currentDays && currentDays.length > 0) {
    const { error: deleteError } = await supabase
      .from("workout_plan_days")
      .delete()
      .in(
        "id",
        currentDays.map((day) => day.id),
      );
    if (deleteError) return "error";
  }

  for (const day of snapshot.days) {
    const { data: createdDay, error: dayError } = await supabase
      .from("workout_plan_days")
      .insert({
        workout_plan_id: planId,
        name: day.name,
        day_index: day.dayIndex,
      })
      .select("id")
      .single();
    if (dayError || !createdDay) return "error";

    if (day.exercises.length === 0) continue;

    const { error: exercisesError } = await supabase
      .from("workout_plan_exercises")
      .insert(
        day.exercises.map((exercise) => ({
          workout_plan_day_id: createdDay.id,
          exercise_id: exercise.exerciseId,
          position: exercise.position,
          sets: exercise.sets,
          target_reps_min: exercise.repsMin,
          target_reps_max: exercise.repsMax,
          target_rir: exercise.rir,
          target_rpe: exercise.rpe,
          tempo: exercise.tempo,
          rest_seconds: exercise.restSeconds,
          target_rir_min: exercise.rirMin ?? null,
          target_rir_max: exercise.rirMax ?? null,
          rest_seconds_min: exercise.restMin ?? null,
          rest_seconds_max: exercise.restMax ?? null,
          notes: exercise.notes,
        })),
      );
    // Un ejercicio retirado del catalogo haria fallar la insercion.
    if (exercisesError) return "incompleto";
  }

  return "ok";
}
