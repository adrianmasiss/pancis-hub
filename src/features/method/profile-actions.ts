"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { methodProfileSchema, parseMethodProfile } from "./lib/profile";
import { injuryListFrom, missingRequired } from "./lib/questionnaire";

/** Lo que el cuestionario puede escribir; el resto del perfil no se toca. */
const answersSchema = methodProfileSchema
  .pick({
    currentPhase: true,
    phaseSinceMonths: true,
    justFinishedDeficit: true,
    macrosTracking: true,
    weightTrend: true,
    sessionMinutes: true,
    equipment: true,
    injuries: true,
    sport: true,
    sportDetail: true,
    stepsCommitment: true,
    sleepHours: true,
    stress: true,
    cooking: true,
    eatingOut: true,
    budget: true,
    eventLabel: true,
    eventDate: true,
    medical: true,
  })
  .partial();

/**
 * Guarda las respuestas del cuestionario del método (Guía §2) encima de lo
 * que ya había. Si cambian las que deciden la fase, se renueva su fecha (el
 * «acabo de terminar un déficit» vale 8 semanas). Los objetivos no se tocan:
 * si el cálculo cambia, la app lo propone en Configuración (Guía §15.5).
 */
export async function saveMethodAnswers(
  input: unknown,
): Promise<{ error: string } | { success: true; missing: number }> {
  const parsed = answersSchema.safeParse(input);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!parsed.success || !user)
    return { error: "No pudimos guardar tus respuestas." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("method_profile")
    .eq("id", user.id)
    .single();
  const before = parseMethodProfile(profile?.method_profile);
  const a = parsed.data;
  const now = new Date().toISOString();

  const phaseChanged =
    (a.justFinishedDeficit !== undefined &&
      a.justFinishedDeficit !== before.justFinishedDeficit) ||
    (a.macrosTracking !== undefined &&
      a.macrosTracking !== before.macrosTracking);

  const next = {
    ...before,
    ...a,
    injuries: a.injuries?.trim() ?? before.injuries,
    injuryList:
      a.injuries !== undefined ? injuryListFrom(a.injuries) : before.injuryList,
    tracksMacros:
      a.macrosTracking !== undefined
        ? a.macrosTracking === "si"
        : before.tracksMacros,
    // Quien está en déficit no «acaba de terminar» uno.
    justFinishedDeficit:
      a.currentPhase === "deficit"
        ? false
        : (a.justFinishedDeficit ?? before.justFinishedDeficit),
    answeredAt: now,
    phaseAnsweredAt: phaseChanged ? now : before.phaseAnsweredAt,
  };
  const checked = methodProfileSchema.safeParse(next);
  if (!checked.success) return { error: "No pudimos guardar tus respuestas." };

  const { error } = await supabase
    .from("profiles")
    .update({ method_profile: checked.data })
    .eq("id", user.id);
  if (error) return { error: "No pudimos guardar tus respuestas." };

  revalidatePath("/configuracion");
  revalidatePath("/configuracion/metodo");
  revalidatePath("/");
  return { success: true, missing: missingRequired(checked.data).length };
}
