/** SERVER-ONLY: lee con el cliente de Supabase del servidor. */
import { createClient } from "@/lib/supabase/server";
import { answersFromRows, type ProfileAnswers } from "./lib/answers";
import {
  inventoryFromLegacy,
  type EquipmentItem,
  type EquipmentPreset,
  type Inventory,
} from "./lib/equipment";
import { parseMethodProfile } from "./lib/profile";
import { missingRequired } from "./lib/questionnaire";

type Supa = Awaited<ReturnType<typeof createClient>>;

export type QuestionnaireData = {
  answers: ProfileAnswers;
  /** Guardados, o uno armado con la respuesta vieja (`derived`). */
  inventories: Inventory[];
  catalog: EquipmentItem[];
  hasDiet: boolean;
  hasRoutine: boolean;
};

/**
 * Todo lo que ya se sabe de la persona para precargar los cuestionarios
 * (§3.0): columnas del perfil, `method_profile` (convertido al formato 2),
 * restricciones, la última medición y el inventario de equipo.
 */
export async function loadQuestionnaireData(
  supabase: Supa,
  userId: string,
): Promise<QuestionnaireData> {
  const [profile, measurement, prefs, inventories, catalog, target, plan] =
    await Promise.all([
      supabase
        .from("profiles")
        .select(
          "display_name, birth_date, biological_sex, height_cm, primary_goal, experience_level, training_days_per_week, activity_level, daily_steps, meals_per_day, usual_training_time, method_profile, onboarding_completed_at",
        )
        .eq("id", userId)
        .maybeSingle(),
      supabase
        .from("body_measurements")
        .select("weight_kg, body_fat_percentage, waist_cm, neck_cm, source")
        .eq("user_id", userId)
        .not("weight_kg", "is", null)
        .order("measured_at", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("dietary_preferences")
        .select("preference_type, value")
        .eq("user_id", userId),
      supabase
        .from("user_equipment_inventories")
        .select(
          "location, preset, items, max_dumbbell_kg, max_kettlebell_kg, dumbbells_adjustable",
        )
        .eq("user_id", userId),
      supabase
        .from("equipment_items")
        .select("id, group_id, label, exercise_count, sort_order")
        .order("sort_order"),
      supabase
        .from("nutrition_targets")
        .select("id")
        .eq("user_id", userId)
        .eq("status", "active")
        .limit(1)
        .maybeSingle(),
      supabase
        .from("workout_plans")
        .select("id")
        .eq("user_id", userId)
        .is("deleted_at", null)
        .limit(1)
        .maybeSingle(),
    ]);

  const items = catalog.data ?? [];
  const saved: Inventory[] = (inventories.data ?? []).map((r) => ({
    location: r.location as Inventory["location"],
    preset: (r.preset as EquipmentPreset | null) ?? null,
    items: Array.isArray(r.items) ? (r.items as string[]) : [],
    maxDumbbellKg: r.max_dumbbell_kg,
    maxKettlebellKg: r.max_kettlebell_kg,
    dumbbellsAdjustable: r.dumbbells_adjustable,
  }));
  // Quien respondió el «¿Con qué entrenas?» viejo no lo vuelve a responder:
  // se precarga el preajuste equivalente.
  const mp = parseMethodProfile(profile.data?.method_profile);
  const legacy =
    saved.length === 0 ? inventoryFromLegacy(mp.equipment, items) : null;

  return {
    answers: answersFromRows(profile.data, measurement.data, prefs.data ?? []),
    inventories: legacy ? [legacy] : saved,
    catalog: items,
    hasDiet: Boolean(target.data),
    hasRoutine: Boolean(plan.data),
  };
}

/** Obligatorias de la rutina y la dieta sin responder (aviso de Perfil). */
export async function countMethodMissing(userId: string): Promise<number> {
  const supabase = await createClient();
  const data = await loadQuestionnaireData(supabase, userId);
  return missingRequired(data.answers, {
    inventoryLocations: data.inventories.map((i) => i.location),
  }).length;
}
