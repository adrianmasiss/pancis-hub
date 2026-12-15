"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { LOAD_STEP_OPTIONS } from "./lib/progression";
import { methodProfileSchema, parseMethodProfile } from "./lib/profile";

const input = z.object({
  kind: z.enum(["barra", "mancuernas", "maquina"]),
  kg: z.number().positive(),
});

/**
 * Cambia el escalón de carga de un tipo de equipo (§7.1). Son parámetros de
 * producto: solo se aceptan las opciones de `incrementos_carga.opciones_kg`.
 * Cambian las metas de las próximas series, no la rutina.
 */
export async function saveLoadStep(
  raw: unknown,
): Promise<{ error: string } | { success: true }> {
  const parsed = input.safeParse(raw);
  if (!parsed.success) return { error: "Ese escalón no es válido." };
  const { kind, kg } = parsed.data;
  if (!LOAD_STEP_OPTIONS[kind].includes(kg))
    return { error: "Ese escalón no es válido." };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sin sesión." };
  const { data: p } = await supabase
    .from("profiles")
    .select("method_profile")
    .eq("id", user.id)
    .single();
  const mp = parseMethodProfile(p?.method_profile);
  const next = methodProfileSchema.safeParse({
    ...mp,
    loadSteps: { ...mp.loadSteps, [kind]: kg },
  });
  if (!next.success) return { error: "No pudimos guardar." };
  const { error } = await supabase
    .from("profiles")
    .update({ method_profile: next.data })
    .eq("id", user.id);
  if (error) return { error: "No pudimos guardar." };
  revalidatePath("/entrenamiento");
  return { success: true };
}
