"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

/**
 * «Registrar» del copiloto (log_workout, especificación §8.1): la persona
 * confirma el entreno que le contó al copiloto y se guarda como una sesión
 * terminada con sus series. Es lo único que escribe, y solo con su toque.
 */
const schema = z.object({
  exerciseId: z.uuid(),
  date: z.iso.date(),
  sets: z
    .array(
      z.object({
        weightKg: z.number().min(0).max(500).nullable(),
        reps: z.number().int().min(1).max(100),
      }),
    )
    .min(1)
    .max(10),
});

export async function logWorkoutFromCopilot(
  input: unknown,
): Promise<{ error: string } | { success: true }> {
  const parsed = schema.safeParse(input);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!parsed.success || !user) return { error: "No pudimos registrarlo." };
  const { exerciseId, date, sets } = parsed.data;
  const at = `${date}T12:00:00Z`;
  const { data: session, error } = await supabase
    .from("workout_sessions")
    .insert({
      user_id: user.id,
      started_at: at,
      completed_at: at,
      notes: "Registrado desde el copiloto",
    })
    .select("id")
    .single();
  if (error || !session) return { error: "No pudimos registrarlo." };
  const { error: setsError } = await supabase.from("workout_sets").insert(
    sets.map((s, i) => ({
      session_id: session.id,
      exercise_id: exerciseId,
      set_number: i + 1,
      is_warmup: false,
      weight_kg: s.weightKg,
      repetitions: s.reps,
    })),
  );
  if (setsError) {
    await supabase.from("workout_sessions").delete().eq("id", session.id);
    return { error: "No pudimos registrarlo." };
  }
  revalidatePath("/entrenamiento");
  revalidatePath("/progreso");
  revalidatePath("/");
  return { success: true };
}
