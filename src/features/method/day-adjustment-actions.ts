"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { todayInTimezone } from "@/lib/dates";
import reglas from "./reglas.json";
import { autoSportAdjustment } from "./lib/sport-days";
import { parseMethodProfile } from "./lib/profile";

const FALLO = "No pudimos guardar el ajuste de hoy.";
const metKeys = Object.keys(reglas.valores.met) as [string, ...string[]];

const extraSchema = z.union([
  z.object({
    met: z.enum(metKeys),
    minutes: z.number().int().min(5).max(600),
  }),
  z.object({ watchKcal: z.number().int().min(1).max(5000) }),
]);

const inputSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("extra"), extra: extraSchema }),
  z.object({
    kind: z.literal("alcohol"),
    alcoholG: z.number().min(0.1).max(500),
  }),
]);

async function context() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: p } = await supabase
    .from("profiles")
    .select("timezone, method_profile")
    .eq("id", user.id)
    .maybeSingle();
  const date = todayInTimezone(p?.timezone ?? "America/Costa_Rica");
  // Día de deporte fijo (D-P9-06): sin fila guardada, el deporte ya se suma.
  const auto = autoSportAdjustment(parseMethodProfile(p?.method_profile), date);
  return { supabase, userId: user.id, date, auto };
}

function refresh() {
  revalidatePath("/");
  revalidatePath("/nutricion");
}

/**
 * «Hice deporte extra» o «Tomé alcohol», solo para hoy (§4.6). Cambia las
 * metas del día, no el objetivo guardado. Volver a marcarlo reemplaza lo de
 * ese tipo.
 */
export async function saveDayAdjustment(
  input: unknown,
): Promise<{ error: string } | { success: true }> {
  const parsed = inputSchema.safeParse(input);
  const ctx = await context();
  if (!parsed.success || !ctx) return { error: FALLO };
  const v = parsed.data;
  const patch =
    v.kind === "alcohol"
      ? { alcohol_g: Math.round(v.alcoholG * 10) / 10 }
      : "met" in v.extra
        ? {
            extra_met: v.extra.met,
            extra_minutes: v.extra.minutes,
            extra_watch_kcal: null,
          }
        : {
            extra_met: null,
            extra_minutes: null,
            extra_watch_kcal: v.extra.watchKcal,
          };
  // En un día de deporte fijo, la primera fila guarda también el deporte que
  // ya se estaba sumando solo; si no, marcar alcohol lo borraría.
  let seed = {};
  if (ctx.auto && v.kind === "alcohol") {
    const { data: row } = await ctx.supabase
      .from("daily_target_adjustments")
      .select("id")
      .eq("user_id", ctx.userId)
      .eq("date", ctx.date)
      .maybeSingle();
    if (!row)
      seed = {
        extra_met: ctx.auto.extraMet,
        extra_minutes: ctx.auto.extraMinutes,
      };
  }
  const { error } = await ctx.supabase
    .from("daily_target_adjustments")
    .upsert(
      { user_id: ctx.userId, date: ctx.date, ...seed, ...patch },
      { onConflict: "user_id,date" },
    );
  if (error) return { error: FALLO };
  refresh();
  return { success: true };
}

/** Quita el deporte extra o el alcohol de hoy. */
export async function clearDayAdjustment(
  input: unknown,
): Promise<{ error: string } | { success: true }> {
  const parsed = z
    .object({ kind: z.enum(["extra", "alcohol"]) })
    .safeParse(input);
  const ctx = await context();
  if (!parsed.success || !ctx) return { error: FALLO };
  const patch =
    parsed.data.kind === "alcohol"
      ? { alcohol_g: null }
      : { extra_met: null, extra_minutes: null, extra_watch_kcal: null };
  const { data, error } = await ctx.supabase
    .from("daily_target_adjustments")
    .update(patch)
    .eq("user_id", ctx.userId)
    .eq("date", ctx.date)
    .select("extra_met, extra_watch_kcal, alcohol_g")
    .maybeSingle();
  if (error) return { error: FALLO };
  if (ctx.auto) {
    // Día de deporte fijo: una fila vacía significa «hoy no hubo deporte».
    // Sin fila todavía, se crea para que el deporte deje de sumarse.
    if (!data && parsed.data.kind === "extra") {
      const { error: insertError } = await ctx.supabase
        .from("daily_target_adjustments")
        .insert({ user_id: ctx.userId, date: ctx.date });
      if (insertError) return { error: FALLO };
    }
    refresh();
    return { success: true };
  }
  // Sin nada marcado, la fila sobra.
  if (data && !data.extra_met && !data.extra_watch_kcal && !data.alcohol_g)
    await ctx.supabase
      .from("daily_target_adjustments")
      .delete()
      .eq("user_id", ctx.userId)
      .eq("date", ctx.date);
  refresh();
  return { success: true };
}
