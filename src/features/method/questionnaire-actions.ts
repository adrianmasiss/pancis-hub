"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";
import { todayInTimezone } from "@/lib/dates";
import { calculateMethodTargets } from "./lib/targets";
import { normalizeActivityLevel } from "./lib/energy";
import reglas from "./reglas.json";
import {
  ageOn,
  laggingFrom,
  RESTRICTIONS,
  splitAnswers,
  type ProfileAnswers,
  type Restriction,
} from "./lib/answers";
import { EQUIPMENT_PRESETS, type Inventory } from "./lib/equipment";
import {
  methodProfileSchema,
  phaseAnswers,
  type MethodProfile,
} from "./lib/profile";
import {
  errorOf,
  injuryListFromZones,
  isAnswered,
  missingFor,
  STEPS,
  visibleQuestions,
} from "./lib/questionnaire";
import { clearanceAfter, missingSafety } from "./lib/safety";
import { loadQuestionnaireData } from "./questionnaire-data";

const FALLO = "No pudimos guardar tus respuestas. Intenta de nuevo.";

/**
 * Lo que un cuestionario puede escribir. Lo interno (fechas de confirmación,
 * aprobación médica, notas y su análisis, metas de pasos, el formato viejo)
 * no se acepta del cliente: zod lo descarta.
 */
const answersInput = methodProfileSchema
  .omit({
    formatVersion: true,
    confirmedAt: true,
    safetyAnsweredAt: true,
    medicalClearanceAt: true,
    notes: true,
    notesAnalysis: true,
    proactiveSeen: true,
    stepsGoal: true,
    stepsGoalSince: true,
    answeredAt: true,
    phaseAnsweredAt: true,
    injuryList: true,
    tracksMacros: true,
    medical: true,
    equipment: true,
    lagging: true,
  })
  .extend({
    displayName: z.string().trim().min(1).max(60).optional(),
    birthDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    biologicalSex: z.enum(["masculino", "femenino"]).optional(),
    heightCm: z.number().min(100).max(250).optional(),
    weightKg: z.number().min(30).max(300).optional(),
    bodyFatPct: z.number().min(3).max(60).optional(),
    bodyFatSource: z.enum(["manual", "inbody"]).optional(),
    dailySteps: z.number().int().min(0).max(50000).optional(),
    mealsPerDay: z.number().int().min(3).max(6).optional(),
    trainingDaysPerWeek: z.number().int().min(2).max(5).optional(),
    restrictions: z
      .array(
        z.enum(
          RESTRICTIONS.map((r) => r.id) as [Restriction, ...Restriction[]],
        ),
      )
      .max(RESTRICTIONS.length)
      .optional(),
    otherRestrictions: z.string().trim().max(200).optional(),
    allergies: z.string().trim().max(200).optional(),
    waistCm: z.number().min(40).max(250).optional(),
    neckCm: z.number().min(20).max(70).optional(),
  });

const inventoryInput = z.object({
  location: z.enum(["gimnasio", "casa"]),
  preset: z
    .enum(EQUIPMENT_PRESETS.map((p) => p.id) as [string, ...string[]])
    .nullable(),
  items: z.array(z.string().max(60)).max(150),
  maxDumbbellKg: z.number().positive().max(200).nullable().optional(),
  maxKettlebellKg: z.number().positive().max(200).nullable().optional(),
  dumbbellsAdjustable: z.boolean().nullable().optional(),
});

const saveInput = z.object({
  kind: z.enum(["registro", "rutina", "dieta", "extra"]),
  answers: answersInput,
  /** Campos opcionales que la persona borró. */
  clear: z.array(z.string().max(40)).max(40).optional(),
  inventories: z.array(inventoryInput).max(2).optional(),
  /**
   * §3.0: si el objetivo cambia en un plan, ¿se aplica al otro? «ambos»
   * por defecto (es un solo objetivo); «solo_este» lo separa.
   */
  goalScope: z.enum(["ambos", "solo_este"]).optional(),
  /** Solo en el registro: zona horaria del teléfono. */
  timezone: z.string().max(64).optional(),
});

export type SaveQuestionnaireInput = z.input<typeof saveInput>;
export type SaveQuestionnaireResult =
  | { error: string }
  | { success: true; version: number | null; targetsCreated: boolean };

const CLEARABLE = new Set<string>([
  "dailySteps",
  "allergies",
  "otherRestrictions",
  "injuryMovements",
  "sportDetail",
  "marks",
  "exercisesLiked",
  "exercisesDisliked",
  "sleepHours",
  "sleepQuality",
  "stress",
  "macrosTracking",
  "cooking",
  "budget",
  "eatingOut",
  "alcoholPerWeek",
  "currentPhase",
  "justFinishedDeficit",
  "trainingStyle",
  "sessionStyle",
  "fearedExercises",
  "eventLabel",
  "eventDate",
  "typicalMeals",
  "cycleTracking",
  "chronotype",
  "motivation",
  "waistCm",
  "neckCm",
]);

type Supa = Awaited<ReturnType<typeof createClient>>;

/**
 * Guarda un cuestionario (§3): registro, rutina, dieta o las extra de la
 * §6.4. Lo que ya se sabía se conserva; lo nuevo se valida otra vez en el
 * servidor (obligatorias del momento, edad mínima, inventario con ids del
 * catálogo). Cada confirmación deja una versión inmutable en
 * `questionnaire_responses` con la `kb_version` vigente.
 *
 * No cambia ningún plan: si la dieta ya tiene objetivos, el recálculo se
 * propone aparte con el antes y el después (`target-recalculation.ts`).
 * Solo cuando todavía no hay objetivos (cuenta nueva) se calcula la
 * estimación inicial, como hacía el registro viejo.
 */
export async function saveQuestionnaire(
  input: SaveQuestionnaireInput,
): Promise<SaveQuestionnaireResult> {
  const parsed = saveInput.safeParse(input);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!parsed.success || !user) return { error: FALLO };
  const result = await save(supabase, user.id, parsed.data);
  if ("error" in result) return result;
  revalidatePath("/", "layout");
  return result;
}

/** Registro de la cuenta (§11.1): datos personales y seguridad, una vez. */
export async function completeRegistration(
  input: Omit<SaveQuestionnaireInput, "kind">,
): Promise<SaveQuestionnaireResult> {
  return saveQuestionnaire({ ...input, kind: "registro" });
}

/** §9.2: confirma que tiene aprobación médica para entrenar (S3/S4/S5). */
export async function confirmMedicalClearance(): Promise<
  { error: string } | { success: true }
> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: FALLO };
  const { data } = await supabase
    .from("profiles")
    .select("method_profile")
    .eq("id", user.id)
    .single();
  const mp = methodProfileSchema.safeParse(data?.method_profile ?? {});
  const next = {
    ...(mp.success ? mp.data : {}),
    medicalClearanceAt: new Date().toISOString(),
  };
  const { error } = await supabase
    .from("profiles")
    .update({ method_profile: next })
    .eq("id", user.id);
  if (error) return { error: FALLO };
  revalidatePath("/", "layout");
  return { success: true };
}

/**
 * S6 (§9.2): enciende o apaga el modo sin números. Es decisión de la
 * persona; el plan sigue sin déficit en cualquier caso.
 */
export async function setNoNumbersMode(
  on: boolean,
): Promise<{ error: string } | { success: true }> {
  if (typeof on !== "boolean") return { error: FALLO };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: FALLO };
  const { data } = await supabase
    .from("profiles")
    .select("method_profile")
    .eq("id", user.id)
    .single();
  const mp = methodProfileSchema.safeParse(data?.method_profile ?? {});
  if (!mp.success || !mp.data.safety?.s6) return { error: FALLO };
  const { error } = await supabase
    .from("profiles")
    .update({ method_profile: { ...mp.data, noNumbersMode: on } })
    .eq("id", user.id);
  if (error) return { error: FALLO };
  revalidatePath("/", "layout");
  return { success: true };
}

async function save(
  supabase: Supa,
  userId: string,
  input: z.output<typeof saveInput>,
): Promise<SaveQuestionnaireResult> {
  const { kind } = input;
  const data = await loadQuestionnaireData(supabase, userId);
  const before = data.answers;
  const now = new Date().toISOString();

  // ─── combinar
  const merged: ProfileAnswers = { ...before, ...input.answers };
  for (const k of input.clear ?? [])
    if (CLEARABLE.has(k)) delete merged[k as keyof ProfileAnswers];

  // Objetivo compartido (§3.0).
  const goalChanged =
    input.answers.goal !== undefined && input.answers.goal !== before.goal;
  if (goalChanged && input.goalScope === "solo_este") {
    if (kind === "rutina") {
      merged.goal = before.goal;
      merged.routineGoal = input.answers.goal;
    } else if (kind === "dieta") {
      merged.routineGoal = before.routineGoal ?? before.goal;
    }
  } else if (goalChanged) {
    delete merged.routineGoal;
  }
  if (merged.bodyFatPct !== undefined) merged.bodyFatUnknown = false;

  // ─── inventario
  const inventories: Inventory[] = input.inventories
    ? input.inventories.map((i) => ({
        ...i,
        preset: i.preset as Inventory["preset"],
      }))
    : data.inventories.filter((i) => !i.derived);
  const known = new Set(data.catalog.map((c) => c.id));
  if (inventories.some((i) => i.items.some((id) => !known.has(id))))
    return { error: FALLO };
  const ctx = {
    inventoryLocations: inventories.map((i) => i.location),
  };

  // ─── validar lo obligatorio de este momento (nunca confiar en el cliente)
  if (kind !== "extra") {
    if (missingFor(kind, merged, ctx).length > 0)
      return { error: "Faltan respuestas para seguir." };
  }
  for (const step of STEPS[kind])
    for (const q of visibleQuestions(step, merged))
      if (isAnswered(q, merged, ctx) && errorOf(q, merged))
        return { error: errorOf(q, merged)! };
  if (
    merged.birthDate &&
    ageOn(merged.birthDate) < (reglas.valores.edad_minima as number)
  )
    return { error: "Pancis Hub es para personas de 18 años o más." };

  // ─── seguridad
  const safetyTouched =
    input.answers.safety !== undefined &&
    JSON.stringify(input.answers.safety) !== JSON.stringify(before.safety);
  if (input.answers.safety) {
    merged.safety = { ...before.safety, ...input.answers.safety };
    merged.medicalClearanceAt = clearanceAfter(
      before.safety,
      merged.safety,
      before.medicalClearanceAt,
    );
    if (safetyTouched) merged.safetyAnsweredAt = now;
    // Con S1–S6 respondidas, las casillas del formato viejo ya no cuentan.
    if (missingSafety(merged.safety, merged.biologicalSex).length === 0)
      delete merged.medical;
  }

  // ─── campos que leen los motores de hoy
  const phaseChanged =
    (input.answers.justFinishedDeficit !== undefined &&
      input.answers.justFinishedDeficit !== before.justFinishedDeficit) ||
    (input.answers.macrosTracking !== undefined &&
      input.answers.macrosTracking !== before.macrosTracking);
  const compat: Partial<MethodProfile> = {
    injuryList: injuryListFromZones(merged),
    injuries: merged.injuryMovements ?? merged.injuries,
    lagging: merged.priorities
      ? laggingFrom(merged.priorities)
      : merged.lagging,
    tracksMacros: merged.macrosTracking
      ? merged.macrosTracking === "si"
      : merged.tracksMacros,
    justFinishedDeficit:
      merged.currentPhase === "deficit" ? false : merged.justFinishedDeficit,
    phaseAnsweredAt: phaseChanged ? now : merged.phaseAnsweredAt,
    answeredAt: now,
    formatVersion: 2,
  };
  if (kind !== "extra")
    compat.confirmedAt = { ...merged.confirmedAt, [kind]: now };

  const { columns, method } = splitAnswers({ ...merged, ...compat });
  // Las columnas viejas solo se tocan si la respuesta cambió: la vuelta
  // «avanzado → 2_5_anos → intermedio» no debe reescribirlas sola.
  if (merged.experience === before.experience) delete columns.experience_level;
  if (merged.goal === before.goal) delete columns.primary_goal;
  if (merged.job === before.job) delete columns.activity_level;
  const checked = methodProfileSchema.safeParse(method);
  if (!checked.success) return { error: FALLO };

  // ─── escribir el perfil
  const profileUpdate = {
    ...columns,
    method_profile: checked.data,
  } as Database["public"]["Tables"]["profiles"]["Update"];
  if (kind === "registro") {
    const { data: row } = await supabase
      .from("profiles")
      .select("onboarding_completed_at")
      .eq("id", userId)
      .maybeSingle();
    // Editar el registro desde Perfil no cambia la fecha en que se creó.
    if (!row?.onboarding_completed_at) {
      profileUpdate.onboarding_completed_at = now;
      if (input.timezone) profileUpdate.timezone = input.timezone;
    }
  }
  const { error: profileError } = await supabase
    .from("profiles")
    .update(profileUpdate)
    .eq("id", userId);
  if (profileError) return { error: FALLO };

  // ─── restricciones (pregunta 17)
  const restrictionsTouched =
    input.answers.restrictions !== undefined ||
    input.answers.allergies !== undefined ||
    input.answers.otherRestrictions !== undefined;
  if (restrictionsTouched) {
    const rows = [
      ...(merged.restrictions ?? []).map((id) => ({
        preference_type: "restriccion",
        value: RESTRICTIONS.find((r) => r.id === id)!.label,
      })),
      ...splitList(merged.otherRestrictions).map((value) => ({
        preference_type: "restriccion",
        value,
      })),
      ...splitList(merged.allergies).map((value) => ({
        preference_type: "alergia",
        value,
      })),
    ];
    const { error: delError } = await supabase
      .from("dietary_preferences")
      .delete()
      .eq("user_id", userId)
      .in("preference_type", ["restriccion", "alergia"]);
    if (delError) return { error: FALLO };
    if (rows.length) {
      const { error } = await supabase
        .from("dietary_preferences")
        .insert(rows.map((r) => ({ ...r, user_id: userId })));
      if (error) return { error: FALLO };
    }
  }

  // ─── medición (peso, grasa, cintura, cuello) si cambió algo
  const tz = input.timezone ?? (await profileTimezone(supabase, userId));
  const measured =
    merged.weightKg !== before.weightKg ||
    merged.bodyFatPct !== before.bodyFatPct ||
    merged.waistCm !== before.waistCm ||
    merged.neckCm !== before.neckCm;
  if (measured && merged.weightKg !== undefined) {
    const { error } = await supabase.from("body_measurements").insert({
      user_id: userId,
      measured_at: todayInTimezone(tz),
      weight_kg: merged.weightKg,
      body_fat_percentage: merged.bodyFatPct ?? null,
      waist_cm: merged.waistCm ?? null,
      neck_cm: merged.neckCm ?? null,
      source: merged.bodyFatSource === "inbody" ? "inbody" : "manual",
    });
    if (error) return { error: FALLO };
  }

  // ─── inventario (§3.4)
  if (input.inventories) {
    for (const inv of input.inventories) {
      const { error } = await supabase
        .from("user_equipment_inventories")
        .upsert(
          {
            user_id: userId,
            location: inv.location,
            preset: inv.preset,
            items: [...new Set(inv.items)],
            max_dumbbell_kg: inv.maxDumbbellKg ?? null,
            max_kettlebell_kg: inv.maxKettlebellKg ?? null,
            dumbbells_adjustable: inv.dumbbellsAdjustable ?? null,
          },
          { onConflict: "user_id,location" },
        );
      if (error) return { error: FALLO };
    }
  }

  // ─── versión inmutable de lo confirmado (§12)
  let version: number | null = null;
  if (kind !== "extra") {
    const { data: last } = await supabase
      .from("questionnaire_responses")
      .select("version")
      .eq("user_id", userId)
      .eq("kind", kind)
      .order("version", { ascending: false })
      .limit(1)
      .maybeSingle();
    version = (last?.version ?? 0) + 1;
    const snapshot = Object.fromEntries(
      Object.entries({ ...merged, ...compat }).filter(
        ([k]) => !["notes", "notesAnalysis", "proactiveSeen"].includes(k),
      ),
    );
    const { error } = await supabase.from("questionnaire_responses").insert({
      user_id: userId,
      kind,
      version,
      answers: {
        ...snapshot,
        ...(kind === "rutina" ? { inventories } : {}),
      },
      kb_version: reglas.version,
    });
    if (error) return { error: FALLO };
  }

  // ─── objetivos iniciales: solo si todavía no hay (cuenta nueva)
  let targetsCreated = false;
  if (kind === "dieta" && !data.hasDiet) {
    const created = await createInitialTargets(
      supabase,
      userId,
      {
        ...merged,
        ...compat,
      },
      tz,
    );
    if (!created) return { error: FALLO };
    targetsCreated = true;
  }

  return { success: true, version, targetsCreated };
}

function splitList(v: string | undefined): string[] {
  return (v ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

async function profileTimezone(supabase: Supa, userId: string) {
  const { data } = await supabase
    .from("profiles")
    .select("timezone")
    .eq("id", userId)
    .maybeSingle();
  return data?.timezone ?? "America/Costa_Rica";
}

/**
 * La estimación inicial de calorías y macros (§11.3, pasos 2–3), con el
 * motor del método (desde el paso 4, el único: `targets.ts`).
 */
async function createInitialTargets(
  supabase: Supa,
  userId: string,
  a: ProfileAnswers,
  timezone: string,
): Promise<boolean> {
  const { columns } = splitAnswers(a);
  const stored = await supabase
    .from("profiles")
    .select("primary_goal, activity_level")
    .eq("id", userId)
    .maybeSingle();
  columns.primary_goal ??= stored.data?.primary_goal;
  columns.activity_level ??= stored.data?.activity_level;
  if (!a.biologicalSex || !a.weightKg || !a.heightCm || !a.birthDate || !a.goal)
    return false;
  const age = ageOn(a.birthDate);
  const primaryGoal = columns.primary_goal as
    "recomposicion" | "perdida_grasa" | "ganancia_muscular" | "mantenimiento";
  // D-005: el «sedentario» de julio se lee como «ligero».
  const activityLevel =
    normalizeActivityLevel(columns.activity_level as string | undefined) ??
    "ligero";
  const targets = calculateMethodTargets({
    biologicalSex: a.biologicalSex,
    weightKg: a.weightKg,
    heightCm: a.heightCm,
    ageYears: age,
    activityLevel,
    dailySteps: a.dailySteps ?? null,
    trainingDaysPerWeek: a.trainingDaysPerWeek ?? null,
    primaryGoal,
    bodyFatPercentage: a.bodyFatPct ?? null,
    mealsPerDay: a.mealsPerDay,
    answers: phaseAnswers(a),
    fatPct: a.fatPreferencePct == null ? null : a.fatPreferencePct / 100,
    goalWeightKg: a.goalWeightKg ?? null,
  });

  const { error } = await supabase.from("nutrition_targets").insert({
    user_id: userId,
    effective_from: todayInTimezone(timezone),
    calories: targets.calories,
    protein_g: targets.proteinG,
    carbohydrate_g: targets.carbohydrateG,
    fat_g: targets.fatG,
    fiber_g: targets.fiberG,
    water_ml: targets.waterMl,
    calculation_inputs: {
      weightKg: a.weightKg,
      heightCm: a.heightCm,
      ageYears: age,
      activityLevel,
      primaryGoal,
      bodyFatPercentage: a.bodyFatPct ?? null,
      method: "dsf",
      phase: targets.decision.phase,
      dailySteps: a.dailySteps ?? null,
      trainingDaysPerWeek: a.trainingDaysPerWeek ?? null,
      activityFactor: targets.activityFactor,
      bmr: targets.bmr,
      maintenanceKcal: targets.maintenanceKcal,
      rulesVersion: targets.rulesVersion,
      decisions: targets.decisions,
      fatPct: targets.fatPct,
      // §9.1: lo que se subió o recortó, para mostrarlo siempre.
      warnings: targets.warnings,
      safety: targets.safety,
    },
    kb_version: targets.rulesVersion,
    source: "estimacion_inicial",
    status: "active",
  });
  return !error;
}

const equipmentInput = z.object({
  location: z.enum(["gimnasio", "casa", "ambos"]),
  inventories: z.array(inventoryInput).min(1).max(2),
});

/**
 * «Dónde y con qué» por sí solo (ronda 4): desde Perfil se puede guardar el
 * lugar y el inventario sin recorrer el cuestionario entero de la rutina.
 * Solo cambia esas respuestas; ningún plan se toca (si el equipo cambia lo
 * que la rutina puede usar, se propone aparte, como siempre).
 */
export async function saveEquipment(
  input: unknown,
): Promise<{ error: string } | { success: true }> {
  const parsed = equipmentInput.safeParse(input);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!parsed.success || !user) return { error: FALLO };
  const { location, inventories } = parsed.data;

  // Un inventario por cada lugar donde entrena.
  const need = location === "ambos" ? ["gimnasio", "casa"] : [location];
  if (!need.every((l) => inventories.some((i) => i.location === l)))
    return { error: "Falta el equipo de un lugar." };
  const { data: catalog } = await supabase.from("equipment_items").select("id");
  const known = new Set((catalog ?? []).map((c) => c.id));
  if (inventories.some((i) => i.items.some((id) => !known.has(id))))
    return { error: FALLO };

  const { data: row } = await supabase
    .from("profiles")
    .select("method_profile")
    .eq("id", user.id)
    .maybeSingle();
  const current =
    row?.method_profile && typeof row.method_profile === "object"
      ? (row.method_profile as Record<string, unknown>)
      : {};
  const checked = methodProfileSchema.safeParse({ ...current, location });
  if (!checked.success) return { error: FALLO };
  const { error: profileError } = await supabase
    .from("profiles")
    .update({
      method_profile: checked.data,
    } as Database["public"]["Tables"]["profiles"]["Update"])
    .eq("id", user.id);
  if (profileError) return { error: FALLO };

  for (const inv of inventories.filter((i) => need.includes(i.location))) {
    const { error } = await supabase.from("user_equipment_inventories").upsert(
      {
        user_id: user.id,
        location: inv.location,
        preset: inv.preset,
        items: [...new Set(inv.items)],
        max_dumbbell_kg: inv.maxDumbbellKg ?? null,
        max_kettlebell_kg: inv.maxKettlebellKg ?? null,
        dumbbells_adjustable: inv.dumbbellsAdjustable ?? null,
      },
      { onConflict: "user_id,location" },
    );
    if (error) return { error: FALLO };
  }
  revalidatePath("/", "layout");
  return { success: true };
}
