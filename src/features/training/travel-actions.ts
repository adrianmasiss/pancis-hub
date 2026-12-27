"use server";

/**
 * Modo viaje (VIAJE-01, Método AMS 2026.12.27): la persona elige fechas
 * (hasta `viaje.semanas_max` semanas) y el equipo del hotel, ve el antes y
 * el después (calorías y rutina) y lo confirma. Su rutina normal queda
 * guardada y vuelve al terminar (VIAJE-FIN-01). Siguen aplicando la
 * aprobación médica (SEG-APROBACION-01) y el validador de límites duros
 * (SEG-VALIDA-01).
 */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import reglas from "@/features/method/reglas.json";
import { createClient } from "@/lib/supabase/server";
import { recordChange } from "@/lib/audit";
import { todayInTimezone } from "@/lib/dates";
import type { Json } from "@/types/database";
import { parseMethodProfile } from "@/features/method/lib/profile";
import { safetyStatus } from "@/features/method/lib/safety";
import {
  EQUIPMENT_PRESETS,
  presetItems,
  type EquipmentPreset,
} from "@/features/method/lib/equipment";
import {
  buildTravelRoutine,
  travelDatesError,
} from "@/features/method/lib/travel";
import { routineForCheck } from "@/features/method/lib/routine-engine";
import { trainingCandidate } from "@/features/method/lib/routine";
import { validateHardLimits } from "@/features/method/lib/hard-limits";
import { loadLimitsContext } from "@/features/method/limits";
import { loadEngineCatalog } from "@/features/training/catalog-cache";
import { loadEngineInput } from "@/features/training/engine-input";
import { finishTravelRoutine, getActiveTravel } from "@/features/training/travel";
import type { MethodPhase } from "@/features/method/lib/targets";

const V = reglas.valores;
const FALLO = "No pudimos preparar el modo viaje. Intenta de nuevo.";

type Supa = Awaited<ReturnType<typeof createClient>>;

const travelInput = z.object({
  startsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  preset: z.enum(
    EQUIPMENT_PRESETS.map((p) => p.id) as [EquipmentPreset, ...EquipmentPreset[]],
  ),
});

type Macros = {
  calories: number;
  proteinG: number;
  carbohydrateG: number;
  fatG: number;
};

export type TravelPreview = {
  label: string;
  notes: string[];
  days: {
    name: string;
    minutes: number;
    exercises: {
      name: string;
      sets: number;
      repsMin: number;
      repsMax: number;
      rirMin: number;
      rirMax: number;
    }[];
  }[];
  unavailable: string[];
  /** Calorías de antes y durante el viaje; null sin objetivos activos. */
  nutrition: { before: Macros; after: Macros } | null;
  /** La rutina que queda guardada y vuelve al terminar. */
  previousPlanName: string | null;
  startsOn: string;
  endsOn: string;
};

type Built = {
  preview: TravelPreview;
  routine: ReturnType<typeof buildTravelRoutine>;
  engine: Awaited<ReturnType<typeof loadEngineInput>>;
  inventory: string[];
  active: {
    id: string;
    calories: number;
    protein_g: number;
    carbohydrate_g: number;
    fat_g: number;
    fiber_g: number;
    water_ml: number;
    calculation_inputs: Json;
  } | null;
  previousPlanId: string | null;
  nutritionAfter: Macros | null;
};

/** Mantenimiento con proteína de 1,6 g/kg (o la actual si es menor). */
function maintenanceMacros(active: NonNullable<Built["active"]>): Macros | null {
  const ci = (active.calculation_inputs ?? {}) as {
    maintenanceKcal?: number;
    weightKg?: number;
  };
  if (!ci.maintenanceKcal || !ci.weightKg) return null;
  const calories = Math.round(ci.maintenanceKcal);
  const proteinG = Math.min(
    Math.round(Number(active.protein_g)),
    Math.round(ci.weightKg * V.proteina_g_kg),
  );
  const fatPct = (Number(active.fat_g) * 9) / active.calories;
  const fatG = Math.round((calories * fatPct) / 9);
  const carbohydrateG = Math.max(
    0,
    Math.round((calories - proteinG * 4 - fatG * 9) / 4),
  );
  return { calories, proteinG, carbohydrateG, fatG };
}

async function build(
  supabase: Supa,
  userId: string,
  input: z.infer<typeof travelInput>,
): Promise<{ error: string } | Built> {
  const [{ data: equipmentRows }, { data: active }, { data: plan }] =
    await Promise.all([
      supabase.from("equipment_items").select("id, group_id"),
      supabase
        .from("nutrition_targets")
        .select(
          "id, calories, protein_g, carbohydrate_g, fat_g, fiber_g, water_ml, calculation_inputs",
        )
        .eq("user_id", userId)
        .eq("status", "active")
        .maybeSingle(),
      supabase
        .from("workout_plans")
        .select("id, name")
        .eq("user_id", userId)
        .eq("active", true)
        .is("deleted_at", null)
        .limit(1)
        .maybeSingle(),
    ]);
  const inventory = presetItems(input.preset, equipmentRows ?? []);
  const engine = await loadEngineInput(supabase, userId, {
    daysPerWeek: V.viaje.dias_por_semana,
    sessionMinutes: V.viaje.sesion_min,
    level: "",
    equipment: [],
  });
  const catalog = await loadEngineCatalog();
  const routine = buildTravelRoutine(
    { ...engine.engineInput, inventory },
    catalog,
  );
  if (routine.days.some((d) => d.slots.length < 2))
    return {
      error:
        "Con ese equipo no alcanza para armar la rutina de viaje. Elige otro.",
    };
  const nutritionAfter = active
    ? maintenanceMacros(active as NonNullable<Built["active"]>)
    : null;
  return {
    routine,
    engine,
    inventory,
    active: (active as Built["active"]) ?? null,
    previousPlanId: plan?.id ?? null,
    nutritionAfter,
    preview: {
      label: routine.split.label,
      notes: routine.notes,
      days: routine.days.map((d) => ({
        name: d.name,
        minutes: d.minutes,
        exercises: d.slots.map((s) => ({
          name: s.exercise.name,
          sets: s.sets,
          repsMin: s.repsMin,
          repsMax: s.repsMax,
          rirMin: s.rirMin,
          rirMax: s.rirMax,
        })),
      })),
      unavailable: routine.unavailable,
      nutrition:
        active && nutritionAfter
          ? {
              before: {
                calories: active.calories,
                proteinG: Math.round(Number(active.protein_g)),
                carbohydrateG: Math.round(Number(active.carbohydrate_g)),
                fatG: Math.round(Number(active.fat_g)),
              },
              after: nutritionAfter,
            }
          : null,
      previousPlanName: plan?.name ?? null,
      startsOn: input.startsOn,
      endsOn: input.endsOn,
    },
  };
}

/** Lo que la pantalla necesita antes de pedir nada: aprobación y fechas. */
async function guard(
  supabase: Supa,
  userId: string,
  input: z.infer<typeof travelInput>,
): Promise<string | null> {
  const { data: prof } = await supabase
    .from("profiles")
    .select("method_profile, biological_sex, timezone")
    .eq("id", userId)
    .maybeSingle();
  const sex = prof?.biological_sex;
  if (
    safetyStatus(
      parseMethodProfile(prof?.method_profile),
      sex === "masculino" || sex === "femenino" ? sex : null,
    ).routineBlocked
  )
    return "Antes de entrenar con la app necesitamos que confirmes que tienes aprobación médica.";
  const today = todayInTimezone(prof?.timezone ?? "America/Costa_Rica");
  return travelDatesError(input.startsOn, input.endsOn, today);
}

/** El antes y el después del modo viaje, sin guardar nada. */
export async function previewTravel(
  input: unknown,
): Promise<{ error: string } | { preview: TravelPreview }> {
  const parsed = travelInput.safeParse(input);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!parsed.success || !user) return { error: FALLO };
  if (await getActiveTravel(supabase, user.id))
    return { error: "Ya tienes un viaje activo." };
  const blocked = await guard(supabase, user.id, parsed.data);
  if (blocked) return { error: blocked };
  try {
    const b = await build(supabase, user.id, parsed.data);
    return "error" in b ? b : { preview: b.preview };
  } catch (e) {
    console.error("[viaje] no se pudo armar la vista previa", e);
    return { error: FALLO };
  }
}

/**
 * Activa el modo viaje después de que la persona vio el antes y el después.
 * Se vuelve a armar aquí (misma semilla, mismo resultado) y se valida.
 */
export async function startTravel(
  input: unknown,
): Promise<{ error: string } | { success: true; message: string }> {
  const parsed = travelInput.safeParse(input);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!parsed.success || !user) return { error: FALLO };
  if (await getActiveTravel(supabase, user.id))
    return { error: "Ya tienes un viaje activo." };
  const blocked = await guard(supabase, user.id, parsed.data);
  if (blocked) return { error: blocked };

  const b = await build(supabase, user.id, parsed.data);
  if ("error" in b) return b;
  const { routine, engine, inventory } = b;

  // SEG-VALIDA-01: el mismo validador que la rutina normal.
  const limitsCtx = await loadLimitsContext(supabase, user.id);
  const hard = validateHardLimits({
    person: { ...limitsCtx.limits, floorKcal: limitsCtx.minKcal ?? null },
    training: trainingCandidate(routineForCheck(routine), {
      advanced:
        engine.experience === "mas_5_anos" || engine.experience === "2_5_anos",
      muscles: engine.p.priorities ?? [],
    }),
  }).violations.filter((v) => v.blocking);
  if (hard.length) return { error: hard.map((v) => v.text).join(" ") };

  // 1. La rutina de viaje (otra rutina; la normal no se toca).
  const { data: plan, error: planError } = await supabase
    .from("workout_plans")
    .insert({
      user_id: user.id,
      name: routine.split.label,
      objective: "mantener",
      origin: "ia",
      kb_version: reglas.version,
      plan_seed:
        typeof engine.engineInput.seed === "number"
          ? engine.engineInput.seed
          : null,
      ai_inputs: {
        engine: {
          split: routine.split.id,
          travel: true,
          preset: parsed.data.preset,
          experience: engine.experience,
          inventory,
          volume: routine.volume,
        },
      } as Json,
      active: false,
      notes: [
        `${routine.split.label}. ${routine.split.why} Estilo de referencia: R16 del Método AMS.`,
        ...routine.notes,
        ...routine.warnings,
      ].join("\n\n"),
    })
    .select("id")
    .single();
  if (planError || !plan) return { error: FALLO };
  for (const [d, day] of routine.days.entries()) {
    const { data: createdDay, error: dayError } = await supabase
      .from("workout_plan_days")
      .insert({ workout_plan_id: plan.id, day_index: d + 1, name: day.name })
      .select("id")
      .single();
    if (dayError || !createdDay) return { error: FALLO };
    const { error } = await supabase.from("workout_plan_exercises").insert(
      day.slots.map((s, position) => ({
        workout_plan_day_id: createdDay.id,
        exercise_id: s.exercise.id,
        position: position + 1,
        sets: s.sets,
        target_reps_min: s.repsMin,
        target_reps_max: s.repsMax,
        target_rir_min: s.rirMin,
        target_rir_max: s.rirMax,
        rest_seconds_min: s.restMin,
        rest_seconds_max: s.restMax,
        target_rir: s.rirMax,
        rest_seconds: s.restMin,
        notes: s.why ? s.why.slice(0, 400) : null,
      })),
    );
    if (error) return { error: FALLO };
  }

  // 2. El viaje, con la rutina a la que se vuelve.
  const { data: travel, error: travelError } = await supabase
    .from("travel_modes")
    .insert({
      user_id: user.id,
      starts_on: parsed.data.startsOn,
      ends_on: parsed.data.endsOn,
      equipment_preset: parsed.data.preset,
      inventory,
      travel_plan_id: plan.id,
      previous_plan_id: b.previousPlanId,
      kb_version: reglas.version,
    })
    .select("id")
    .single();
  if (travelError || !travel) return { error: FALLO };

  // 3. Cambia la rutina activa.
  if (b.previousPlanId)
    await supabase
      .from("workout_plans")
      .update({ active: false })
      .eq("id", b.previousPlanId)
      .eq("user_id", user.id);
  await supabase
    .from("workout_plans")
    .update({ active: true })
    .eq("id", plan.id)
    .eq("user_id", user.id);

  // 4. Calorías en mantenimiento durante el viaje, guardando a qué volver.
  if (b.active && b.nutritionAfter) {
    const prev = (b.active.calculation_inputs ?? {}) as Record<string, Json> & {
      phase?: MethodPhase;
      dietBreak?: { resumePhase?: MethodPhase; resumeKcal?: number } | null;
    };
    const resumePhase =
      prev.dietBreak?.resumePhase ?? prev.phase ?? "mantenimiento";
    const resumeKcal = prev.dietBreak?.resumeKcal ?? b.active.calories;
    const { error: supErr } = await supabase
      .from("nutrition_targets")
      .update({ status: "superseded" })
      .eq("id", b.active.id);
    if (!supErr) {
      const { data: tz } = await supabase
        .from("profiles")
        .select("timezone")
        .eq("id", user.id)
        .single();
      const n = b.nutritionAfter;
      const { error: insErr } = await supabase.from("nutrition_targets").insert({
        user_id: user.id,
        effective_from: todayInTimezone(tz?.timezone ?? "America/Costa_Rica"),
        calories: n.calories,
        protein_g: n.proteinG,
        carbohydrate_g: n.carbohydrateG,
        fat_g: n.fatG,
        fiber_g: b.active.fiber_g,
        water_ml: b.active.water_ml,
        source: "ajuste_recomendado",
        status: "active",
        kb_version: reglas.version,
        calculation_inputs: {
          ...prev,
          phase: "mantenimiento",
          aggressive: false,
          dietBreak: {
            since: new Date().toISOString(),
            resumePhase,
            resumeKcal,
            reason: "viaje",
          },
          rulesVersion: reglas.version,
        } as Json,
      });
      if (insErr) {
        await supabase
          .from("nutrition_targets")
          .update({ status: "active" })
          .eq("id", b.active.id);
      } else {
        await recordChange({
          actorUserId: user.id,
          action: "objetivos_recalculados",
          entity: "nutrition_targets",
          entityId: b.active.id,
          previousValues: {
            calorias: b.active.calories,
            proteina_g: Number(b.active.protein_g),
          },
          newValues: { calorias: n.calories, proteina_g: n.proteinG },
          reason: "Modo viaje (VIAJE-01): mantenimiento durante el viaje",
          origin: "usuario",
        });
      }
    }
  }
  await recordChange({
    actorUserId: user.id,
    action: "rutina_versionada",
    entity: "travel_modes",
    entityId: travel.id,
    previousValues: { rutina_activa: b.previousPlanId },
    newValues: {
      rutina_activa: plan.id,
      desde: parsed.data.startsOn,
      hasta: parsed.data.endsOn,
    },
    reason: "Modo viaje activado (VIAJE-01)",
    origin: "usuario",
  });

  revalidatePath("/entrenamiento");
  revalidatePath("/nutricion");
  revalidatePath("/progreso");
  revalidatePath("/");
  return {
    success: true,
    message: "Modo viaje activado. Tu rutina de siempre queda guardada.",
  };
}

/**
 * Volver del viaje antes de tiempo o al terminar: vuelve la rutina de
 * siempre. Las calorías de antes del viaje se proponen en el check-in
 * (VIAJE-FIN-01), con el antes y el después.
 */
export async function endTravel(): Promise<
  { error: string } | { success: true; message: string }
> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: FALLO };
  const r = await finishTravelRoutine(supabase, user.id);
  if (!r) return { error: "No tienes un viaje activo." };
  revalidatePath("/entrenamiento");
  revalidatePath("/progreso");
  revalidatePath("/");
  return {
    success: true,
    message: r.restoredPlanId
      ? "Volvió tu rutina de siempre. En tu check-in está la propuesta para volver a tus calorías."
      : "Terminó el modo viaje. En tu check-in está la propuesta para volver a tus calorías.",
  };
}
