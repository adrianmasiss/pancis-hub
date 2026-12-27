"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";
import { recordChange } from "@/lib/audit";
import { todayInTimezone } from "@/lib/dates";
import { getWeeklyCheckin } from "./checkin";
import { methodProfileSchema, parseMethodProfile } from "./lib/profile";
import { PHASE_LABELS, RULES_VERSION } from "./lib/targets";
import { breakWeeks } from "./lib/adjust";
import { finishTravelRoutine } from "@/features/training/travel";

/** Las reglas que proponen una pausa de dieta (AJ-PAUSA-01/02/03). */
const isPauseRule = (rule: string) => /^AJ-PAUSA-0[123]$/.test(rule);

const FALLO = "No pudimos aplicar el ajuste.";

/**
 * Aplica el ajuste de la semana (especificación §7.3 y §7.4) después de que
 * la persona vio el antes y el después y lo confirmó. Se vuelve a calcular
 * aquí y solo se aplica si coincide con la regla que vio: si sus datos
 * cambiaron entre medio, se le muestra el ajuste nuevo en vez de aplicar el
 * viejo. Lo que se aplica es exactamente la propuesta (`proposeChange`), con
 * el piso y la disponibilidad energética ya revisados.
 */
export async function applyWeeklyAdjustment(
  input: unknown,
): Promise<{ error: string } | { success: true; message: string }> {
  const parsed = z
    .object({
      rule: z.string().max(40),
      /** Semanas de la pausa de dieta (2 por defecto, hasta el máximo). */
      weeks: z.number().int().min(1).max(12).optional(),
    })
    .safeParse(input);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!parsed.success || !user) return { error: FALLO };

  const checkin = await getWeeklyCheckin(user.id);
  if (!checkin) return { error: "Todavía no tienes objetivos activos." };
  const a = checkin.adjustment;
  const p = checkin.proposal;
  if (a.rule !== parsed.data.rule)
    return { error: "Tus datos cambiaron: revisa el ajuste nuevo." };
  if (checkin.appliedRecently)
    return { error: "Ya aplicaste un ajuste esta semana." };
  if (!p) return { error: "Este ajuste no cambia tus objetivos." };
  if (p.kind === "kcal" && p.blocked) return { error: p.blocked.text };
  const now = new Date().toISOString();

  if (p.kind === "pasos") {
    const { data: prof } = await supabase
      .from("profiles")
      .select("method_profile")
      .eq("id", user.id)
      .single();
    const mp = parseMethodProfile(prof?.method_profile);
    const next = methodProfileSchema.parse({
      ...mp,
      stepsGoal: p.after,
      stepsGoalSince: now,
    });
    const { error } = await supabase
      .from("profiles")
      .update({ method_profile: next })
      .eq("id", user.id);
    if (error) return { error: FALLO };
    await recordChange({
      actorUserId: user.id,
      action: "objetivos_recalculados",
      entity: "profiles",
      entityId: user.id,
      previousValues: { pasos: p.before },
      newValues: { pasos: p.after },
      reason: `Check-in semanal (${a.rule}): ${a.title}`,
      origin: "sistema",
    });
    revalidatePath("/progreso");
    revalidatePath("/");
    return {
      success: true,
      message: `Tu meta pasa a ${p.after.toLocaleString("es-ES")} pasos al día.`,
    };
  }

  const { data: active } = await supabase
    .from("nutrition_targets")
    .select("*")
    .eq("user_id", user.id)
    .eq("status", "active")
    .single();
  const { data: profile } = await supabase
    .from("profiles")
    .select("timezone")
    .eq("id", user.id)
    .single();
  if (!active) return { error: FALLO };
  // La propuesta se calculó sobre estas cifras; si cambiaron, no se aplica.
  if (active.calories !== p.before.calories)
    return { error: "Tus objetivos cambiaron: revisa el ajuste nuevo." };
  const next = p.after;
  const prevInputs = (active.calculation_inputs ?? {}) as Record<string, Json>;

  const { error: archiveError } = await supabase
    .from("nutrition_targets")
    .update({ status: "superseded" })
    .eq("id", active.id);
  if (archiveError) return { error: FALLO };
  const { data: inserted, error } = await supabase
    .from("nutrition_targets")
    .insert({
      user_id: user.id,
      effective_from: todayInTimezone(
        profile?.timezone ?? "America/Costa_Rica",
      ),
      calories: next.calories,
      protein_g: active.protein_g,
      carbohydrate_g: next.carbohydrateG,
      fat_g: next.fatG,
      fiber_g: active.fiber_g,
      water_ml: active.water_ml,
      source: "ajuste_recomendado",
      status: "active",
      calculation_inputs: {
        ...prevInputs,
        phase: p.transitionTo ?? prevInputs.phase ?? null,
        // Salir del agresivo o pasar de fase termina el agresivo.
        aggressive: p.transitionTo ? false : (prevInputs.aggressive ?? null),
        // La pausa de dieta guarda a qué volver; cualquier otro cambio de
        // fase (también retomar) la cierra.
        ...(isPauseRule(a.rule) && p.transitionTo
          ? {
              dietBreak: {
                since: now,
                resumePhase: prevInputs.phase ?? "deficit_moderado",
                resumeKcal: active.calories,
                weeks: breakWeeks(parsed.data.weeks),
              },
            }
          : p.transitionTo
            ? { dietBreak: null }
            : {}),
        rulesVersion: RULES_VERSION,
        weeklyAdjustment: {
          rule: a.rule,
          at: now,
          kcalDelta: p.kcalDelta,
          macro: p.macro,
          rateKg: a.rateKg,
        },
      },
    })
    .select("id")
    .single();
  if (error || !inserted) {
    await supabase
      .from("nutrition_targets")
      .update({ status: "active" })
      .eq("id", active.id);
    return { error: FALLO };
  }
  await recordChange({
    actorUserId: user.id,
    action: "objetivos_recalculados",
    entity: "nutrition_targets",
    entityId: inserted.id,
    previousValues: {
      calorias: active.calories,
      carbohidratos_g: active.carbohydrate_g,
      grasas_g: active.fat_g,
    },
    newValues: {
      calorias: next.calories,
      carbohidratos_g: next.carbohydrateG,
      grasas_g: next.fatG,
    },
    reason: `Check-in semanal (${a.rule}): ${a.title}`,
    origin: "sistema",
  });
  // Volver del viaje (VIAJE-FIN-01): también vuelve la rutina de siempre.
  if (a.rule === "VIAJE-FIN-01") await finishTravelRoutine(supabase, user.id);
  revalidatePath("/progreso");
  revalidatePath("/nutricion");
  revalidatePath("/");
  const sign = p.kcalDelta > 0 ? "+" : "";
  return {
    success: true,
    message: p.transitionTo
      ? `Pasas a ${PHASE_LABELS[p.transitionTo].toLowerCase()}: ${next.calories} kcal.`
      : `Listo: ${sign}${p.kcalDelta} kcal, ahora ${next.calories} kcal al día.`,
  };
}

/**
 * «Ahora no» a una pausa de dieta propuesta sin hambre (AJ-PAUSA-02/03): no
 * cambia el plan; la pausa se vuelve a proponer
 * `pausa_dieta_tras_semanas_deficit` semanas después.
 */
export async function declineDietBreak(
  input: unknown,
): Promise<{ error: string } | { success: true; message: string }> {
  const parsed = z.object({ rule: z.string().max(40) }).safeParse(input);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!parsed.success || !user) return { error: FALLO };
  const checkin = await getWeeklyCheckin(user.id);
  if (!checkin || checkin.adjustment.rule !== parsed.data.rule)
    return { error: "Tus datos cambiaron: revisa el ajuste nuevo." };
  if (!/^AJ-PAUSA-0[23]$/.test(parsed.data.rule)) return { error: FALLO };
  const { data: prof } = await supabase
    .from("profiles")
    .select("method_profile")
    .eq("id", user.id)
    .single();
  const mp = parseMethodProfile(prof?.method_profile);
  const next = methodProfileSchema.parse({
    ...mp,
    pauseDeclined: {
      streakStart: checkin.phaseStart,
      week: checkin.input.weekNumber,
    },
  });
  const { error } = await supabase
    .from("profiles")
    .update({ method_profile: next })
    .eq("id", user.id);
  if (error) return { error: FALLO };
  revalidatePath("/progreso");
  revalidatePath("/");
  return {
    success: true,
    message: "Listo: seguimos con el plan. Te lo volvemos a proponer más adelante.",
  };
}

/**
 * Lo que la app pide a diario para el check-in (especificación §7.3): pasos,
 * horas de sueño, si cumplió la comida, hambre y estrés (1–5). Solo escribe
 * las columnas que llegan; las que no vienen no se tocan.
 */
export async function saveDailyMethodLog(
  input: unknown,
): Promise<{ error: string } | { success: true }> {
  const parsed = z
    .object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      steps: z.number().int().min(0).max(100000).nullable(),
      sleepHours: z.number().min(0).max(24).nullable(),
      ateToPlan: z.boolean().nullable(),
      hunger: z.number().int().min(1).max(5).nullable().optional(),
      stress: z.number().int().min(1).max(5).nullable().optional(),
    })
    .safeParse(input);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!parsed.success || !user) return { error: "No pudimos guardar." };
  const d = parsed.data;
  const { error } = await supabase.from("daily_checkins").upsert(
    {
      user_id: user.id,
      date: d.date,
      steps: d.steps,
      sleep_hours: d.sleepHours,
      // 5 = cumplió, 2 = no (la escala del check-in diario es 1–5).
      nutrition_adherence: d.ateToPlan === null ? null : d.ateToPlan ? 5 : 2,
      ...(d.hunger !== undefined ? { hunger: d.hunger } : {}),
      ...(d.stress !== undefined ? { stress: d.stress } : {}),
    },
    { onConflict: "user_id,date" },
  );
  if (error) return { error: "No pudimos guardar." };
  revalidatePath("/progreso");
  return { success: true };
}
