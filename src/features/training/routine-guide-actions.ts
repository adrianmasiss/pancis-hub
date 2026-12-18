"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import reglas from "@/features/method/reglas.json";
import { createClient } from "@/lib/supabase/server";
import { parseMethodProfile } from "@/features/method/lib/profile";
import { safetyStatus } from "@/features/method/lib/safety";
import { validateHardLimits } from "@/features/method/lib/hard-limits";
import { trainingCandidate } from "@/features/method/lib/routine";
import { snapshotForCheck } from "@/features/method/lib/routine-edit";
import {
  canDo,
  personContext,
  prescriptionFor,
  type EngineExercise,
} from "@/features/method/lib/routine-engine";
import {
  compareGuides,
  type RoutineGuide,
  type VolumeChange,
} from "@/features/method/lib/routine-guide";
import { loadEngineCatalog, loadExerciseCatalog } from "./catalog-cache";
import { searchExerciseCatalog } from "./lib/exercise-matcher";
import { exerciseImages } from "./exercise-images";
import { buildPlanSnapshot, writePlanSnapshot } from "./plan-snapshot";
import { routineCatalog, routinePerson } from "./routine-chat";
import {
  draftToSnapshot,
  guideOf,
  loadGuideContext,
  type DraftExercise,
} from "./routine-guide";
import { savePlanVersion } from "./version-actions";

/**
 * Guía en vivo de la rutina (entreno-mejoras): la rutina armada a mano, el
 * cambio por un ejercicio de otro músculo y la vista previa del «solo hoy».
 * Orienta, no bloquea: lo único que no se guarda es lo que choca con un
 * límite duro de seguridad (§9.1).
 */

const FALLO = "No pudimos revisar la rutina. Intenta de nuevo.";

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}

const draftExerciseSchema = z.object({
  exerciseId: z.uuid(),
  sets: z.number().int().min(1).max(20).nullable(),
  repsMin: z.number().int().min(1).max(100).nullable(),
  repsMax: z.number().int().min(1).max(100).nullable(),
  rir: z.number().min(0).max(10).nullable(),
  restSeconds: z.number().int().min(0).max(900).nullable(),
  rirMin: z.number().min(0).max(10).nullable().optional(),
  rirMax: z.number().min(0).max(10).nullable().optional(),
  restMin: z.number().int().min(0).max(900).nullable().optional(),
  restMax: z.number().int().min(0).max(900).nullable().optional(),
  notes: z.string().trim().max(400).nullable().optional(),
});

const draftDaysSchema = z
  .array(
    z.object({
      name: z.string().trim().max(60),
      exercises: z.array(draftExerciseSchema).max(40),
    }),
  )
  .max(14);

export type GuideComparison = {
  before: RoutineGuide;
  after: RoutineGuide;
  changes: VolumeChange[];
  warnings: string[];
  minutes: number[][];
};

/**
 * La guía del borrador; con `before`, también el antes y el después (lo que
 * cambia al reemplazar un ejercicio).
 */
export async function guideDraft(
  input: unknown,
): Promise<
  | { error: string }
  | { guide: RoutineGuide; comparison: GuideComparison | null }
> {
  const parsed = z
    .object({ days: draftDaysSchema, before: draftDaysSchema.optional() })
    .safeParse(input);
  const { supabase, user } = await requireUser();
  if (!parsed.success || !user) return { error: FALLO };
  try {
    const { days, before } = parsed.data;
    const [ctx, catalog] = await Promise.all([
      loadGuideContext(supabase, user.id, days.length || undefined),
      routineCatalog(),
    ]);
    const guide = guideOf(draftToSnapshot(days, catalog), catalog, ctx);
    if (!before) return { guide, comparison: null };
    const prev = guideOf(draftToSnapshot(before, catalog), catalog, ctx);
    return {
      guide,
      comparison: { before: prev, after: guide, ...compareGuides(prev, guide) },
    };
  } catch (error) {
    console.error("[guía de rutina]", error);
    return { error: FALLO };
  }
}

/**
 * «Cambiar solo hoy» por otro ejercicio (quizá de otro músculo): la semana de
 * la rutina con y sin el cambio. La rutina no se toca.
 */
export async function previewSessionSwap(
  input: unknown,
): Promise<{ error: string } | GuideComparison> {
  const parsed = z
    .object({ planExerciseId: z.uuid(), substituteId: z.uuid() })
    .safeParse(input);
  const { supabase, user } = await requireUser();
  if (!parsed.success || !user) return { error: FALLO };
  const { data: row } = await supabase
    .from("workout_plan_exercises")
    .select(
      "exercise_id, position, workout_plan_days(day_index, workout_plan_id)",
    )
    .eq("id", parsed.data.planExerciseId)
    .maybeSingle();
  const day = row?.workout_plan_days as
    { day_index: number; workout_plan_id: string } | null | undefined;
  if (!row || !day) return { error: FALLO };
  try {
    const [before, catalog] = await Promise.all([
      buildPlanSnapshot(user.id, day.workout_plan_id),
      routineCatalog(),
    ]);
    if (!before) return { error: FALLO };
    const ctx = await loadGuideContext(supabase, user.id, before.days.length);
    const after = structuredClone(before);
    const target = after.days
      .find((d) => d.dayIndex === day.day_index)
      ?.exercises.find(
        (e) => e.exerciseId === row.exercise_id && e.position === row.position,
      );
    if (!target) return { error: FALLO };
    target.exerciseId = parsed.data.substituteId;
    target.exerciseName = catalog.get(parsed.data.substituteId)?.name ?? "";
    const b = guideOf(before, catalog, ctx);
    const a = guideOf(after, catalog, ctx);
    return { before: b, after: a, ...compareGuides(b, a) };
  } catch (error) {
    console.error("[vista previa del cambio]", error);
    return { error: FALLO };
  }
}

/** Un ejercicio para elegir, con su imagen. */
export type ExercisePick = {
  id: string;
  name: string;
  primaryMuscle: string;
  secondaryMuscles: string[];
  equipment: string | null;
  /** Grupo de volumen principal (`primary_group_v2`). */
  group: string | null;
  image: string | null;
};

const CONFIDENCE_ORDER: Record<string, number> = { A: 0, B: 1, C: 2 };

/** Primero lo que carga estirado (§5.4), lo de mejor respaldo y con imagen. */
function byGuideOrder(a: EngineExercise, b: EngineExercise) {
  return (
    Number(b.profile === "estirado") - Number(a.profile === "estirado") ||
    (CONFIDENCE_ORDER[a.confidence ?? ""] ?? 3) -
      (CONFIDENCE_ORDER[b.confidence ?? ""] ?? 3) ||
    Number(b.hasImage) - Number(a.hasImage) ||
    a.name.localeCompare(b.name)
  );
}

async function picksOf(rows: EngineExercise[]): Promise<ExercisePick[]> {
  const [catalog, images] = await Promise.all([
    loadExerciseCatalog(),
    exerciseImages(rows.map((r) => r.id)),
  ]);
  const byId = new Map(catalog.map((c) => [c.id, c]));
  return rows.map((e) => {
    const c = byId.get(e.id);
    return {
      id: e.id,
      name: e.name,
      primaryMuscle: c?.primary_muscle ?? e.primaryGroup ?? "",
      secondaryMuscles: c?.secondary_muscles ?? [],
      equipment: c?.equipment ?? null,
      group: e.primaryGroup,
      image: images[e.id] ?? null,
    };
  });
}

/** Lo que la persona puede hacer con su equipo y sus molestias. */
async function feasible(userId: string) {
  const supabase = await createClient();
  const { engineInput } = await loadGuideContext(supabase, userId);
  const ctx = personContext(engineInput);
  const catalog = await loadEngineCatalog();
  return catalog.filter((e) => !e.needsReview && canDo(e, ctx));
}

/**
 * Ejercicios de un músculo que la persona puede hacer con su equipo (y sus
 * molestias): para cambiar uno por otro de otro músculo o armar la rutina.
 */
export async function exercisesForGroup(
  input: unknown,
): Promise<{ error: string } | { results: ExercisePick[] }> {
  const parsed = z
    .object({
      group: z.string().min(2).max(30),
      exclude: z.array(z.uuid()).max(80).optional(),
    })
    .safeParse(input);
  const { user } = await requireUser();
  if (!parsed.success || !user) return { error: FALLO };
  try {
    const skip = new Set(parsed.data.exclude ?? []);
    const names = new Set<string>();
    const rows = (await feasible(user.id))
      .filter((e) => e.primaryGroup === parsed.data.group && !skip.has(e.id))
      .sort(byGuideOrder)
      // El catálogo repite nombres (curado e importado): uno basta.
      .filter((e) => {
        const k = e.name.toLowerCase();
        if (names.has(k)) return false;
        names.add(k);
        return true;
      })
      .slice(0, 24);
    return { results: await picksOf(rows) };
  } catch (error) {
    console.error("[ejercicios por músculo]", error);
    return { error: FALLO };
  }
}

/** Buscar por nombre, solo entre lo que la persona puede hacer. */
export async function searchFeasibleExercises(
  input: unknown,
): Promise<{ error: string } | { results: ExercisePick[] }> {
  const parsed = z
    .object({ term: z.string().trim().min(2).max(60) })
    .safeParse(input);
  const { user } = await requireUser();
  if (!parsed.success || !user) return { error: FALLO };
  try {
    const [rows, ok] = await Promise.all([
      loadExerciseCatalog(),
      feasible(user.id),
    ]);
    const byId = new Map(ok.map((e) => [e.id, e]));
    const names = new Set<string>();
    const found = searchExerciseCatalog(parsed.data.term, rows, 60)
      .flatMap((m) => byId.get(m.id) ?? [])
      .filter((e) => {
        const k = e.name.toLowerCase();
        if (names.has(k)) return false;
        names.add(k);
        return true;
      })
      .slice(0, 15);
    return { results: await picksOf(found) };
  } catch (error) {
    console.error("[buscar ejercicios posibles]", error);
    return { error: FALLO };
  }
}

/**
 * Series, reps, RIR, descanso y «por qué» del método para ejercicios elegidos
 * a mano (RUT-VOL-01, RUT-RANGOS-01, RUT-PORQUE-01). Los números salen del
 * motor, no de la pantalla.
 */
export async function methodPrescriptions(
  input: unknown,
): Promise<{ error: string } | { values: Record<string, DraftExercise> }> {
  const parsed = z
    .object({ exerciseIds: z.array(z.uuid()).min(1).max(40) })
    .safeParse(input);
  const { supabase, user } = await requireUser();
  if (!parsed.success || !user) return { error: FALLO };
  try {
    const [{ engineInput }, catalog] = await Promise.all([
      loadGuideContext(supabase, user.id),
      loadEngineCatalog(),
    ]);
    const byId = new Map(catalog.map((e) => [e.id, e]));
    const values: Record<string, DraftExercise> = {};
    for (const id of parsed.data.exerciseIds) {
      const e = byId.get(id);
      if (!e) continue;
      const rx = prescriptionFor(e, engineInput);
      values[id] = {
        exerciseId: id,
        sets: rx.sets,
        repsMin: rx.repsMin,
        repsMax: rx.repsMax,
        rir: rx.rirMax,
        restSeconds: rx.restMin,
        rirMin: rx.rirMin,
        rirMax: rx.rirMax,
        restMin: rx.restMin,
        restMax: rx.restMax,
        notes: rx.why,
      };
    }
    return { values };
  } catch (error) {
    console.error("[prescripción a mano]", error);
    return { error: FALLO };
  }
}

/**
 * Guarda la rutina armada a mano (origen «manual»): queda bajo la
 * responsabilidad de la persona, con la revisión del método en sus notas.
 * Solo se niega lo que rompe un límite duro (§9.1) o la seguridad (§9.2).
 */
export async function createManualRoutine(
  input: unknown,
): Promise<{ error: string } | { planId: string }> {
  const parsed = z
    .object({
      name: z.string().trim().min(1).max(80),
      days: draftDaysSchema.min(1),
    })
    .safeParse(input);
  const { supabase, user } = await requireUser();
  if (!parsed.success || !user)
    return { error: "No se pudo guardar la rutina. Revisa los datos." };
  const { name, days } = parsed.data;
  if (days.some((d) => d.exercises.length === 0))
    return { error: "Cada día necesita al menos un ejercicio." };

  const { data: prof } = await supabase
    .from("profiles")
    .select("method_profile, biological_sex")
    .eq("id", user.id)
    .maybeSingle();
  const sex = prof?.biological_sex;
  if (
    safetyStatus(
      parseMethodProfile(prof?.method_profile),
      sex === "masculino" || sex === "femenino" ? sex : null,
    ).routineBlocked
  )
    return {
      error:
        "Antes de armar una rutina necesitamos que confirmes que tienes aprobación médica.",
    };

  const [ctx, catalog, person] = await Promise.all([
    loadGuideContext(supabase, user.id, days.length),
    routineCatalog(),
    routinePerson(supabase, user.id),
  ]);
  const snap = { ...draftToSnapshot(days, catalog), name };
  const hard = validateHardLimits({
    person,
    training: trainingCandidate(snapshotForCheck(snap, catalog)),
  }).violations.filter((v) => v.blocking);
  if (hard.length)
    return {
      error: `No se puede guardar: ${hard.map((v) => `${v.text} ${v.alternative}`).join(" ")}`,
    };
  const guide = guideOf(snap, catalog, ctx);
  const failed = guide.checks.filter((c) => !c.ok);

  const { data: active } = await supabase
    .from("workout_plans")
    .select("id")
    .eq("user_id", user.id)
    .eq("active", true)
    .is("deleted_at", null)
    .limit(1)
    .maybeSingle();
  const { data: plan, error } = await supabase
    .from("workout_plans")
    .insert({
      user_id: user.id,
      name,
      origin: "manual",
      kb_version: reglas.version,
      active: !active,
      notes: [
        "Rutina armada a mano con la guía del Método AMS. La guía orienta con las reglas del método; la elección de cada ejercicio es tuya y queda bajo tu responsabilidad.",
        failed.length
          ? `Revisión del método al guardarla: ${failed.map((c) => `${c.label} (${c.detail}, ${c.id})`).join("; ")}.`
          : "Revisión del método al guardarla: cumple la lista de control (RUT-*).",
      ].join("\n\n"),
    })
    .select("id")
    .single();
  if (error || !plan) return { error: "No se pudo guardar la rutina." };
  const written = await writePlanSnapshot(supabase, plan.id, snap);
  if (written !== "ok") {
    await supabase.from("workout_plans").delete().eq("id", plan.id);
    return { error: "No se pudo guardar la rutina." };
  }
  await savePlanVersion({
    planId: plan.id,
    reason: "Creada a mano con la guía del método",
  });
  revalidatePath("/entrenamiento");
  return { planId: plan.id };
}
