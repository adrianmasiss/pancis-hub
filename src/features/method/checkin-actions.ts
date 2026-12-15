"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";
import { recordChange } from "@/lib/audit";
import { todayInTimezone } from "@/lib/dates";
import { getWeeklyCheckin } from "./checkin";
import { applyKcalDelta } from "./lib/adjust";
import { methodProfileSchema, parseMethodProfile } from "./lib/profile";
import { calorieFloor, PHASE_LABELS, RULES_VERSION } from "./lib/targets";
import reglas from "./reglas.json";

const FALLO = "No pudimos aplicar el ajuste.";

/**
 * Aplica el ajuste de la semana (Guía §8.2). Se vuelve a calcular aquí y
 * solo se aplica si coincide con la regla que vio la persona: si sus datos
 * cambiaron entre medio, se le muestra el ajuste nuevo en vez de aplicar el
 * viejo.
 */
export async function applyWeeklyAdjustment(
  input: unknown,
): Promise<{ error: string } | { success: true; message: string }> {
  const parsed = z.object({ rule: z.string().max(40) }).safeParse(input);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!parsed.success || !user) return { error: FALLO };

  const checkin = await getWeeklyCheckin(user.id);
  if (!checkin) return { error: "Todavía no tienes objetivos activos." };
  const a = checkin.adjustment;
  if (a.rule !== parsed.data.rule)
    return { error: "Tus datos cambiaron: revisa el ajuste nuevo." };
  if (checkin.appliedRecently)
    return { error: "Ya aplicaste un ajuste esta semana." };
  const now = new Date().toISOString();

  if (a.action === "subir_gasto" && a.stepsDelta) {
    const { data: p } = await supabase
      .from("profiles")
      .select("method_profile")
      .eq("id", user.id)
      .single();
    const mp = parseMethodProfile(p?.method_profile);
    const next = methodProfileSchema.parse({
      ...mp,
      stepsGoal: checkin.stepsGoal + a.stepsDelta,
      stepsGoalSince: now,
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
      message: `Tu meta pasa a ${next.stepsGoal!.toLocaleString("es-ES")} pasos al día.`,
    };
  }

  const delta =
    a.action === "subir_kcal" || a.action === "bajar_kcal"
      ? { kcal: a.kcalDelta ?? 0, macro: a.macro ?? "carbohidratos" }
      : a.action === "transicion" && a.transitionTo === "reverse_diet"
        ? {
            kcal: reglas.valores.ajustes.kcal_paso,
            macro: "carbohidratos" as const,
          }
        : a.action === "transicion" && a.transitionTo === "deficit_moderado"
          ? {
              kcal:
                reglas.valores.deficit_moderado_kcal -
                reglas.valores.crecimiento_limpio_kcal,
              macro: "carbohidratos" as const,
            }
          : null;
  if (!delta) return { error: "Este ajuste no cambia tus objetivos." };

  const { data: active } = await supabase
    .from("nutrition_targets")
    .select("*")
    .eq("user_id", user.id)
    .eq("status", "active")
    .single();
  const { data: profile } = await supabase
    .from("profiles")
    .select("timezone, biological_sex")
    .eq("id", user.id)
    .single();
  if (!active) return { error: FALLO };
  const next = applyKcalDelta(
    {
      calories: active.calories,
      carbohydrateG: Number(active.carbohydrate_g),
      fatG: Number(active.fat_g),
    },
    delta.kcal,
    delta.macro,
  );
  const prevInputs = (active.calculation_inputs ?? {}) as Record<string, Json>;

  // SEG-BMR-01 (§9.1): un ajuste nunca deja las calorías bajo el piso.
  const sex = profile?.biological_sex;
  const bmr = typeof prevInputs.bmr === "number" ? prevInputs.bmr : 0;
  const floor =
    sex === "masculino" || sex === "femenino"
      ? calorieFloor(sex, bmr)
      : Math.max(bmr, reglas.valores.piso_kcal.hombres);
  if (delta.kcal < 0 && next.calories < floor)
    return {
      error: `Ese ajuste te dejaría en ${next.calories} kcal, bajo tu mínimo seguro de ${floor} kcal. En vez de bajar calorías, sube los pasos o consúltalo con un profesional.`,
    };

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
        phase: a.transitionTo ?? prevInputs.phase ?? null,
        rulesVersion: RULES_VERSION,
        weeklyAdjustment: {
          rule: a.rule,
          at: now,
          kcalDelta: delta.kcal,
          macro: delta.macro,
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
  revalidatePath("/progreso");
  revalidatePath("/nutricion");
  revalidatePath("/");
  const sign = delta.kcal > 0 ? "+" : "";
  return {
    success: true,
    message: a.transitionTo
      ? `Pasas a ${PHASE_LABELS[a.transitionTo].toLowerCase()}: ${next.calories} kcal.`
      : `Listo: ${sign}${delta.kcal} kcal, ahora ${next.calories} kcal al día.`,
  };
}

/**
 * Lo que la app pide a diario para el check-in (Guía §8.1): pasos, horas de
 * sueño y si cumplió la comida. Solo escribe esas columnas del día.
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
    },
    { onConflict: "user_id,date" },
  );
  if (error) return { error: "No pudimos guardar." };
  revalidatePath("/progreso");
  return { success: true };
}
