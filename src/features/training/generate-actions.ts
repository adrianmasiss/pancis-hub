"use server";

import { generateObject } from "ai";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { sendPushToUser } from "@/lib/push/send";
import {
  JOB_STALE_MS,
  estimateMs,
  isGenerationStage,
  type GenerationStage,
} from "@/features/training/lib/generation-job";
import { hasGeminiApiKey, withGeminiFallback } from "@/lib/ai/google";
import { createClient } from "@/lib/supabase/server";
import { questionnaireSchema } from "@/features/training/lib/routine-generation";
import {
  ROUTINE_WRITING_SYSTEM,
  applyWriting,
  routineWritingSchema,
  writingPrompt,
  type RoutineWriting,
} from "@/features/training/lib/routine-writing";
import { loadEngineCatalog } from "@/features/training/catalog-cache";
import reglas from "@/features/method/reglas.json";
import {
  EXPERIENCE,
  INJURY_ZONES,
  parseMethodProfile,
  type Experience,
} from "@/features/method/lib/profile";
import { notesForPrompt } from "@/features/method/lib/notes-method";
import { safetyStatus } from "@/features/method/lib/safety";
import { routineExperience } from "@/features/method/lib/experience";
import {
  inventoryFromLegacy,
  machineItemIds,
  presetItems,
} from "@/features/method/lib/equipment";
import {
  buildRoutine,
  injuredJoints,
  routineForCheck,
} from "@/features/method/lib/routine-engine";
import { loadLimitsContext } from "@/features/method/limits";
import { validateHardLimits } from "@/features/method/lib/hard-limits";
import {
  checkRoutine,
  trainingCandidate,
  limitNote,
  injuryRulesFor,
  weeklyPlan,
  weeklyPlanText,
} from "@/features/method/lib/routine";
import type { MethodPhase } from "@/features/method/lib/targets";
import {
  getSavedNotes,
  saveNotesWithAnalysis,
} from "@/features/method/notes-analysis";

const GENERATION_BUDGET_MS = 240_000;

const FALLO =
  "No pudimos generar la rutina ahora. Intenta de nuevo en un momento.";

/** Nivel del cuestionario viejo → tramo de experiencia (el más prudente). */
const LEVEL_TO_EXPERIENCE: Record<string, Experience> = {
  principiante: "menos_6_meses",
  intermedio: "6_24_meses",
  avanzado: "2_5_anos",
};

type Supa = Awaited<ReturnType<typeof createClient>>;
type GenerationResult =
  { error: string } | { success: true; planId: string; planName: string };

/**
 * Genera una rutina con el motor del Método AMS (especificación §5 y §6.2) y
 * la guarda como rutina de origen «ia». No la activa si ya hay otra activa:
 * elegir cuál se entrena es del usuario. Las rutinas ya guardadas no cambian.
 *
 * El código arma todo (split, volumen, ejercicios con la semilla, rangos y
 * semana) y lo valida con la lista 5.7. La IA, si está disponible, hace una
 * sola llamada: redacta el «por qué» y puede cambiar un ejercicio por otra
 * opción igual de válida del mismo hueco. Sin IA, se guarda con el «por
 * qué» del código. `onStage` informa la etapa a la barra de avance.
 */
async function runGeneration(
  supabase: Supa,
  userId: string,
  q: ReturnType<typeof questionnaireSchema.parse>,
  onStage: (stage: GenerationStage) => Promise<void>,
): Promise<GenerationResult> {
  await onStage("leyendo");
  const [
    { data: profileRow },
    { data: activeTarget },
    { data: inventoryRows },
    { data: equipmentRows },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("method_profile, plan_seed")
      .eq("id", userId)
      .maybeSingle(),
    supabase
      .from("nutrition_targets")
      .select("calculation_inputs")
      .eq("user_id", userId)
      .eq("status", "active")
      .maybeSingle(),
    supabase
      .from("user_equipment_inventories")
      .select("location, items")
      .eq("user_id", userId),
    supabase.from("equipment_items").select("id, group_id"),
  ]);
  const p = parseMethodProfile(profileRow?.method_profile);
  const inputs = activeTarget?.calculation_inputs as {
    phase?: MethodPhase;
    aggressive?: boolean;
  } | null;
  const phase = inputs?.phase ?? null;
  const equipmentCatalog = equipmentRows ?? [];

  // Inventario (§3.4): lo guardado, de todos sus lugares. Si no hay, el de
  // su respuesta vieja o el del equipo grueso que mandó el cuestionario.
  const saved = (inventoryRows ?? []).flatMap((r) =>
    Array.isArray(r.items) ? (r.items as string[]) : [],
  );
  const inventory = saved.length
    ? [...new Set(saved)]
    : (inventoryFromLegacy(p.equipment, equipmentCatalog)?.items ??
      presetItems(
        q.equipment.includes("gimnasio") || q.equipment.includes("maquinas")
          ? "gimnasio_completo"
          : q.equipment.includes("mancuernas")
            ? "casa_mancuernas"
            : "peso_corporal_bandas",
        equipmentCatalog,
      ));

  // RUT-EXP-01: sin experiencia registrada, la rutina va como principiante.
  const experience = routineExperience(
    p.experience,
    LEVEL_TO_EXPERIENCE[q.level],
  );
  const injuryZones = p.injuryZones ?? [];
  const seed = profileRow?.plan_seed ?? userId;

  // Las notas del último paso se guardan y se analizan contra el método.
  const notes =
    q.notes !== undefined
      ? await saveNotesWithAnalysis(supabase, userId, q.notes)
      : await getSavedNotes(supabase, userId);
  const personNotes = notes
    ? notesForPrompt(notes.notes, notes.analysis ?? undefined, "entrenamiento")
    : null;

  await onStage("eligiendo");
  const catalog = await loadEngineCatalog();
  const engineInput = {
    seed,
    daysPerWeek: q.daysPerWeek,
    sessionMinutes: q.sessionMinutes,
    experience,
    goal: p.routineGoal ?? p.goal,
    priorities: p.priorities ?? [],
    injuryZones,
    inventory,
    machineItems: machineItemIds(equipmentCatalog),
    sleepHours: p.sleepHours,
    stress: p.stress,
    phase,
    aggressive: Boolean(inputs?.aggressive),
    trainingDays: p.trainingDays,
    liked: p.exercisesLiked,
    disliked: p.exercisesDisliked,
    feared: p.fearedExercises,
    trainingStyle: p.trainingStyle,
  };
  let routine = buildRoutine(engineInput, catalog);
  if (routine.days.some((d) => d.slots.length < 2)) return { error: FALLO };

  // Una sola llamada a la IA (cuota): el «por qué» y, con razón, otra opción
  // igual de válida del mismo hueco. Si falla, queda lo del código.
  let writing: RoutineWriting | null = null;
  if (hasGeminiApiKey()) {
    await onStage("generando");
    try {
      const { object } = await withGeminiFallback("rapido", (model) =>
        generateObject({
          model,
          schema: routineWritingSchema,
          system: ROUTINE_WRITING_SYSTEM,
          prompt: writingPrompt(routine, {
            experiencia:
              EXPERIENCE.find((e) => e.id === experience)?.label ?? experience,
            prioridades: [...(p.priorities ?? [])],
            molestias: injuryZones.map(
              (z) => INJURY_ZONES.find((x) => x.id === z)?.label ?? z,
            ),
            notas: personNotes,
          }),
          temperature: 0,
          maxRetries: 1,
          abortSignal: AbortSignal.timeout(
            Math.min(90_000, GENERATION_BUDGET_MS),
          ),
        }),
      );
      writing = object;
    } catch (error) {
      console.error(
        "[rutinas] la IA no redactó la rutina; queda la del código",
        error,
      );
    }
  }
  const written = applyWriting(routine, writing);
  routine = written.routine;

  await onStage("revisando");
  const legPriority = (p.priorities ?? []).some(
    (x) => x === "pierna" || x === "gluteo",
  );
  const week = weeklyPlan({
    dayNames: routine.days.map((d) => d.name),
    phase,
    sport: q.sport,
    stepsGoal: p.stepsGoal,
    weekdays: routine.days.map((d) => d.weekday),
    legPriority,
    sportDays: p.sportDaysPerWeek,
  });
  const zoneLabels = injuryZones.flatMap((z) =>
    z === "otra" ? [] : [z === "espalda_baja" ? "espalda baja" : z],
  );
  const checks = checkRoutine(routineForCheck(routine), {
    maxMinutes: q.sessionMinutes,
    weekdays: routine.days.map((d) => d.weekday),
    volume: routine.volume,
    inventory,
    injuredJoints: injuredJoints(injuryZones),
    injuryZones: zoneLabels,
    unavailable: routine.unavailable,
    shortByTime: routine.shortByTime,
    legPriority,
    week,
  });
  const failed = checks.filter((c) => !c.ok);
  if (failed.length)
    console.info(
      `[rutinas] lista 5.7 con avisos: ${failed.map((c) => c.id).join(", ")}`,
    );
  // §9.1: el validador único corre después de cada generación. Un límite
  // duro roto no se guarda (el motor no debería producirlo).
  const limitsCtx = await loadLimitsContext(supabase, userId);
  const hard = validateHardLimits({
    person: { ...limitsCtx.limits, floorKcal: limitsCtx.minKcal ?? null },
    training: trainingCandidate(routineForCheck(routine), {
      advanced: p.experience === "mas_5_anos" || p.experience === "2_5_anos",
      muscles: p.priorities ?? [],
    }),
  }).violations.filter((v) => v.blocking);
  if (hard.length) {
    console.error(
      `[rutinas] límite duro roto: ${hard.map((v) => v.rule).join(", ")}`,
    );
    throw new Error(
      `La rutina generada rompe un límite del método: ${hard.map((v) => v.text).join(" ")}`,
    );
  }

  await onStage("guardando");
  const injuryRules = injuryRulesFor(zoneLabels);
  const { data: active } = await supabase
    .from("workout_plans")
    .select("id")
    .eq("user_id", userId)
    .eq("active", true)
    .is("deleted_at", null)
    .limit(1)
    .maybeSingle();

  const planName = q.name || written.name || routine.split.label;
  const { data: plan, error: planError } = await supabase
    .from("workout_plans")
    .insert({
      user_id: userId,
      name: planName,
      objective: q.goal,
      origin: "ia",
      kb_version: reglas.version,
      plan_seed: typeof seed === "number" ? seed : null,
      ai_inputs: {
        ...q,
        notes: notes?.notes ?? q.notes,
        engine: {
          split: routine.split.id,
          experience,
          priorities: p.priorities ?? [],
          injuryZones,
          inventory,
          volume: routine.volume,
          aiSwaps: written.swaps,
        },
      },
      active: !active,
      notes: [
        `${routine.split.label}. ${routine.split.why} Estilo de referencia: ${routine.split.styleRef} del Método AMS (referencia, no molde).`,
        written.notes ??
          "Doble progresión: suma repeticiones dentro del rango; cuando todas las series lleguen al tope, sube el peso mínimo y vuelve al piso del rango. Calienta con 1–2 series de aproximación, sin estirar antes. Registra peso, reps y RIR de cada serie.",
        ...routine.notes,
        ...routine.warnings,
        weeklyPlanText(week),
        failed.length
          ? `Revisión del método: ${failed.map((c) => `${c.label} (${c.detail}, ${c.id})`).join("; ")}.`
          : "Revisión del método: cumple la lista de control (RUT-*).",
      ]
        .filter(Boolean)
        .join("\n\n"),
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
        // Rangos (RUT-RANGOS-01); los valores únicos quedan para las
        // pantallas viejas: el RIR más prudente y el descanso mínimo.
        target_rir_min: s.rirMin,
        target_rir_max: s.rirMax,
        rest_seconds_min: s.restMin,
        rest_seconds_max: s.restMax,
        target_rir: s.rirMax,
        rest_seconds: s.restMin,
        notes:
          [s.why, limitNote(s.exercise.name, injuryRules)]
            .filter(Boolean)
            .join(" ")
            .slice(0, 400) || null,
      })),
    );
    if (error) return { error: FALLO };
  }

  // Las respuestas que personalizan el método quedan en el perfil.
  await supabase
    .from("profiles")
    .update({
      method_profile: {
        ...p,
        sessionMinutes: q.sessionMinutes,
        sport: q.sport,
        lagging: q.lagging,
        answeredAt: new Date().toISOString(),
      },
    })
    .eq("id", userId);

  return { success: true, planId: plan.id, planName };
}

export type RoutineJobView = {
  id: string;
  status: "en_curso" | "lista" | "fallo";
  stage: GenerationStage;
  planId: string | null;
  planName: string | null;
  error: string | null;
  startedAt: string;
  /** Cuánto lleva, medido en el servidor (el reloj del teléfono puede ir
   *  adelantado o atrasado). */
  elapsedMs: number;
  estimateMs: number;
};

/** Lo que tardaron las últimas generaciones que salieron bien. */
async function estimateFor(supabase: Supa, userId: string): Promise<number> {
  const { data } = await supabase
    .from("routine_generation_jobs")
    .select("created_at, finished_at")
    .eq("user_id", userId)
    .eq("status", "lista")
    .not("finished_at", "is", null)
    .order("created_at", { ascending: false })
    .limit(5);
  return estimateMs(
    (data ?? []).map(
      (r) => Date.parse(r.finished_at!) - Date.parse(r.created_at),
    ),
  );
}

/**
 * Empieza a generar la rutina y responde enseguida: el trabajo sigue con
 * `after()` dentro de los 300 s de la página de entrenamiento, y la etapa
 * queda en `routine_generation_jobs`. Así la persona puede salir y la app le
 * avisa (dentro de la app o con un push si se fue). Si ya hay una en curso,
 * devuelve esa en vez de gastar otra llamada a la IA.
 */
export async function startRoutineGeneration(
  input: unknown,
): Promise<{ error: string } | { job: RoutineJobView }> {
  const parsed = questionnaireSchema.safeParse(input);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!parsed.success || !user) return { error: FALLO };

  // §9.2: con S3, S4 o S5 en «sí», no se genera rutina hasta que la persona
  // confirme que tiene aprobación médica. Lo revisa el servidor siempre,
  // aunque la pantalla ya lo haya hecho.
  const { data: safetyRow } = await supabase
    .from("profiles")
    .select("method_profile, biological_sex")
    .eq("id", user.id)
    .maybeSingle();
  const sex = safetyRow?.biological_sex;
  if (
    safetyStatus(
      parseMethodProfile(safetyRow?.method_profile),
      sex === "masculino" || sex === "femenino" ? sex : null,
    ).routineBlocked
  )
    return {
      error:
        "Antes de crear tu rutina necesitamos que confirmes que tienes aprobación médica.",
    };

  const running = await getRoutineJob();
  if (running?.status === "en_curso") return { job: running };

  const estimate = await estimateFor(supabase, user.id);
  const { data: job, error } = await supabase
    .from("routine_generation_jobs")
    .insert({ user_id: user.id })
    .select("id, created_at")
    .single();
  if (error || !job) return { error: FALLO };

  const update = (patch: {
    stage?: string;
    status?: "lista" | "fallo";
    plan_id?: string;
    error?: string;
    finished_at?: string;
  }) => supabase.from("routine_generation_jobs").update(patch).eq("id", job.id);

  after(async () => {
    let result: GenerationResult;
    try {
      result = await runGeneration(
        supabase,
        user.id,
        parsed.data,
        async (stage) => {
          await update({ stage });
        },
      );
    } catch (e) {
      console.error("[rutinas] falló en segundo plano", e);
      result = { error: FALLO };
    }
    const finished_at = new Date().toISOString();
    await update(
      "success" in result
        ? { status: "lista", plan_id: result.planId, finished_at }
        : { status: "fallo", error: result.error, finished_at },
    );
    try {
      revalidatePath("/entrenamiento");
    } catch {
      // Fuera del ciclo de la petición; la pantalla se refresca al avisar.
    }
    // ¿Se fue de la app mientras tanto? Entonces push (/api/rutina/avisar).
    const { data: row } = await supabase
      .from("routine_generation_jobs")
      .select("notify, seen_at")
      .eq("id", job.id)
      .maybeSingle();
    if (row?.notify && !row.seen_at) await pushResult(user.id, job.id, result);
  });

  return {
    job: {
      id: job.id,
      status: "en_curso",
      stage: "leyendo",
      planId: null,
      planName: null,
      error: null,
      startedAt: job.created_at,
      elapsedMs: Math.max(0, Date.now() - Date.parse(job.created_at)),
      estimateMs: estimate,
    },
  };
}

async function pushResult(
  userId: string,
  jobId: string,
  result:
    { planId?: string | null; planName?: string | null } | { error: string },
) {
  const ok = "planId" in result && result.planId;
  await sendPushToUser(userId, {
    title: ok ? "Tu rutina está lista" : "No se pudo crear tu rutina",
    body: ok
      ? `${("planName" in result && result.planName) || "Tu rutina"} ya está en Entrenamiento.`
      : "Vuelve a intentarlo en un momento.",
    url: ok ? `/entrenamiento/rutinas/${result.planId}` : "/entrenamiento",
    tag: `rutina-${jobId}`,
  });
}

/**
 * La generación que importa ahora: la que está en curso o la última que
 * terminó y aún no se vio (de las últimas 24 h). Una «en curso» que pasó los
 * 300 s de la función ya se cortó: se marca como fallo.
 */
export async function getRoutineJob(): Promise<RoutineJobView | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const { data: row } = await supabase
    .from("routine_generation_jobs")
    .select(
      "id, status, stage, plan_id, error, created_at, seen_at, workout_plans(name)",
    )
    .eq("user_id", user.id)
    .gte("created_at", since)
    .or("status.eq.en_curso,seen_at.is.null")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!row) return null;
  let status = row.status as RoutineJobView["status"];
  let error = row.error;
  if (
    status === "en_curso" &&
    Date.now() - Date.parse(row.created_at) > JOB_STALE_MS
  ) {
    status = "fallo";
    error = FALLO;
    await supabase
      .from("routine_generation_jobs")
      .update({ status, error, finished_at: new Date().toISOString() })
      .eq("id", row.id);
  }
  return {
    id: row.id,
    status,
    stage: isGenerationStage(row.stage) ? row.stage : "generando",
    planId: row.plan_id,
    planName: row.workout_plans?.name ?? null,
    error,
    startedAt: row.created_at,
    elapsedMs: Math.max(0, Date.now() - Date.parse(row.created_at)),
    estimateMs:
      status === "en_curso" ? await estimateFor(supabase, user.id) : 0,
  };
}

/** Ya vio el resultado: no se vuelve a avisar. */
export async function markRoutineJobSeen(jobId: string): Promise<void> {
  const supabase = await createClient();
  await supabase
    .from("routine_generation_jobs")
    .update({ seen_at: new Date().toISOString() })
    .eq("id", jobId)
    .is("seen_at", null);
}

/**
 * Pide aviso push para una generación (la persona salió de la app). Si ya
 * terminó y no la vio, el aviso sale ahora. Lo llama /api/rutina/avisar.
 */
export async function requestRoutineNotify(jobId: string): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  const userId = user.id;
  const { data: row } = await supabase
    .from("routine_generation_jobs")
    .update({ notify: true })
    .eq("id", jobId)
    .eq("user_id", userId)
    .select("status, plan_id, error, seen_at, workout_plans(name)")
    .maybeSingle();
  if (!row || row.seen_at || row.status === "en_curso") return;
  await pushResult(
    userId,
    jobId,
    row.status === "lista"
      ? { planId: row.plan_id, planName: row.workout_plans?.name ?? null }
      : { error: row.error ?? FALLO },
  );
}
