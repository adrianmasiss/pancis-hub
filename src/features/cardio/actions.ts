"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  actividad,
  INTENSIDADES,
  kcalDe,
  nivelDe,
  PESO_POR_DEFECTO,
} from "./lib/met";
import { latestWeightKg } from "./queries";

const FALLO = "No se pudo guardar el cardio.";

const logSchema = z.object({
  performedOn: z.iso.date(),
  activity: z.string().min(2).max(40),
  intensity: z.enum(INTENSIDADES),
  minutes: z.number().int().min(1).max(600),
  notes: z.string().trim().max(300).optional(),
});

/**
 * Registra una sesión de cardio. El MET y las kcal se calculan aquí, con el
 * peso más reciente: el cliente sólo dice qué, cuánto y a qué intensidad.
 */
export async function logCardio(
  input: unknown,
): Promise<{ error: string } | { kcal: number }> {
  const parsed = logSchema.safeParse(input);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!parsed.success || !user) return { error: FALLO };
  const a = actividad(parsed.data.activity);
  if (!a) return { error: FALLO };

  const [intensidad, nivel] = nivelDe(a, parsed.data.intensity);
  const peso = (await latestWeightKg(user.id)) ?? PESO_POR_DEFECTO;
  const kcal = kcalDe(nivel.met, peso, parsed.data.minutes);
  const { error } = await supabase.from("cardio_sessions").insert({
    user_id: user.id,
    performed_on: parsed.data.performedOn,
    activity: a.id,
    intensity: intensidad,
    minutes: parsed.data.minutes,
    met: nivel.met,
    weight_kg: peso,
    kcal,
    notes: parsed.data.notes || null,
  });
  if (error) return { error: FALLO };
  revalidatePath("/entrenamiento");
  return { kcal };
}

/** Borra (soft delete) una sesión de cardio propia. */
export async function deleteCardio(
  input: unknown,
): Promise<{ error: string } | { success: true }> {
  const parsed = z.object({ id: z.uuid() }).safeParse(input);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!parsed.success || !user) return { error: "No se pudo borrar." };
  const { error } = await supabase
    .from("cardio_sessions")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", parsed.data.id)
    .eq("user_id", user.id);
  if (error) return { error: "No se pudo borrar." };
  revalidatePath("/entrenamiento");
  return { success: true };
}

/** Deshace el borrado (el «Deshacer» del aviso). */
export async function restoreCardio(
  input: unknown,
): Promise<{ error: string } | { success: true }> {
  const parsed = z.object({ id: z.uuid() }).safeParse(input);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!parsed.success || !user) return { error: "No se pudo recuperar." };
  const { error } = await supabase
    .from("cardio_sessions")
    .update({ deleted_at: null })
    .eq("id", parsed.data.id)
    .eq("user_id", user.id);
  if (error) return { error: "No se pudo recuperar." };
  revalidatePath("/entrenamiento");
  return { success: true };
}
