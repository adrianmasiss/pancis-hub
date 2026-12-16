/**
 * Núcleo del chat de la rutina (especificación §8): cargar la rutina como
 * foto, materializar una propuesta con su antes y después validado, crearla
 * y aplicarla con versiones. Lo usan las acciones del chat
 * (`routine-chat-actions.ts`) y la herramienta `propose_routine_change`
 * del copiloto, para que las dos pasen por el mismo validador.
 * Solo servidor; no es un archivo de acciones.
 */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import reglas from "@/features/method/reglas.json";
import type { createClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";
import { loadLimitsContext } from "@/features/method/limits";
import {
  evaluateRoutineEdit,
  type CatalogExercise,
  type RoutineEditLevel,
  type RoutineOp,
} from "@/features/method/lib/routine-edit";
import type {
  PlanSnapshot,
  PlanVersionDifference,
} from "@/features/training/lib/plan-versions";
import { loadEngineCatalog } from "./catalog-cache";
import { engineRoutineToSnapshot, loadEngineInput } from "./engine-input";
import { buildRoutine } from "@/features/method/lib/routine-engine";
import { parseMethodProfile } from "@/features/method/lib/profile";
import { safetyStatus } from "@/features/method/lib/safety";
import { buildPlanSnapshot, writePlanSnapshot } from "./plan-snapshot";
import { savePlanVersion } from "./version-actions";

type Supa = Awaited<ReturnType<typeof createClient>>;

// El esquema de una operación guardada (jsonb) — la IA usa uno plano aparte.
const snapshotSchema = z.custom<PlanSnapshot>(
  (v) =>
    typeof v === "object" &&
    v !== null &&
    Array.isArray((v as PlanSnapshot).days),
);
export const routineOpSchema = z.discriminatedUnion("op", [
  z.object({
    op: z.literal("series"),
    dia: z.number().int().min(0),
    ejercicio: z.string(),
    series: z.number().int().min(1).max(20),
  }),
  z.object({
    op: z.literal("reps"),
    dia: z.number().int().min(0),
    ejercicio: z.string(),
    min: z.number().int().min(1).max(50),
    max: z.number().int().min(1).max(50),
  }),
  z.object({
    op: z.literal("reemplazar"),
    dia: z.number().int().min(0),
    ejercicio: z.string(),
    por: z.string(),
  }),
  z.object({
    op: z.literal("agregar"),
    dia: z.number().int().min(0),
    ejercicio: z.string(),
    series: z.number().int().min(1).max(20),
    repsMin: z.number().int().min(1).max(50).optional(),
    repsMax: z.number().int().min(1).max(50).optional(),
  }),
  z.object({
    op: z.literal("quitar"),
    dia: z.number().int().min(0),
    ejercicio: z.string(),
  }),
  z.object({ op: z.literal("quitar_dia"), dia: z.number().int().min(0) }),
  z.object({ op: z.literal("reemplazar_rutina"), rutina: snapshotSchema }),
]) as z.ZodType<RoutineOp>;

export type RoutineProposalView = {
  id: string;
  status: "abierta" | "confirmada" | "descartada";
  origin: string;
  reason: string | null;
  awaitingConfirmation: boolean;
  ops: RoutineOp[];
  versionBefore: number | null;
  versionAfter: number | null;
  diff: PlanVersionDifference;
  volume: { group: string; before: number; after: number }[];
  daysBefore: number;
  daysAfter: number;
  failed: { id: string; label: string; detail: string }[];
  limits: {
    rule: string;
    text: string;
    alternative: string;
    blocking: boolean;
  }[];
  level: RoutineEditLevel;
  errors: string[];
};

export async function loadRoutine(
  supabase: Supa,
  userId: string,
  planId: string,
): Promise<PlanSnapshot | null> {
  void supabase;
  return buildPlanSnapshot(userId, planId);
}

/** El catálogo del motor como mapa, con las etiquetas que usa el validador. */
export async function routineCatalog(): Promise<Map<string, CatalogExercise>> {
  const rows = await loadEngineCatalog();
  return new Map(
    rows.map((e) => [
      e.id,
      {
        id: e.id,
        name: e.name,
        family: e.family,
        kind: e.kind,
        primaryGroup: e.primaryGroup,
        groups: e.groups,
        equipment: e.equipment,
        jointLoad: e.jointLoad,
        profile: e.profile,
      },
    ]),
  );
}

/** Los nombres de los ejercicios de la rutina, aunque no estén en el motor. */
function withPlanNames(
  catalog: Map<string, CatalogExercise>,
  snap: PlanSnapshot,
): Map<string, CatalogExercise> {
  const out = new Map(catalog);
  for (const d of snap.days)
    for (const e of d.exercises)
      if (!out.has(e.exerciseId))
        out.set(e.exerciseId, {
          id: e.exerciseId,
          name: e.exerciseName,
          family: null,
          kind: null,
          primaryGroup: null,
          groups: null,
          equipment: null,
          jointLoad: null,
          profile: null,
        });
  return out;
}

type ProposalRow = {
  id: string;
  status: string;
  origin: string;
  reason: string | null;
  awaiting_confirmation: boolean;
  ops: unknown;
  version_before: number | null;
  version_after: number | null;
  applied: unknown;
};

/** La propuesta con su antes y después, validada (§8.3, §9.1). */
export function materializeRoutine(
  row: ProposalRow,
  before: PlanSnapshot,
  catalog: Map<string, CatalogExercise>,
  person: Parameters<typeof evaluateRoutineEdit>[0]["person"],
): RoutineProposalView {
  const ops = z.array(routineOpSchema).safeParse(row.ops);
  // Ya aplicada: se muestra lo que se guardó al aplicarla.
  const applied =
    row.status === "confirmada" && row.applied
      ? (row.applied as Partial<RoutineProposalView>)
      : null;
  const r = evaluateRoutineEdit({
    before,
    ops: ops.success ? ops.data : [],
    catalog: withPlanNames(catalog, before),
    person,
  });
  return {
    id: row.id,
    status: row.status as RoutineProposalView["status"],
    origin: row.origin,
    reason: row.reason,
    awaitingConfirmation: row.awaiting_confirmation,
    ops: ops.success ? ops.data : [],
    versionBefore: row.version_before,
    versionAfter: row.version_after,
    diff: applied?.diff ?? r.diff,
    volume: applied?.volume ?? r.volume,
    daysBefore: applied?.daysBefore ?? r.daysBefore,
    daysAfter: applied?.daysAfter ?? r.daysAfter,
    failed: r.checks
      .filter((c) => !c.ok)
      .map((c) => ({ id: c.id, label: c.label, detail: c.detail })),
    limits: [
      ...r.violations.map((v) => ({
        rule: v.rule,
        text: v.text,
        alternative: v.alternative,
        blocking: v.blocking,
      })),
      ...r.methodNotes.map((n) => ({ ...n, blocking: false })),
    ],
    level: r.level,
    errors: ops.success ? r.errors : ["La propuesta no se pudo leer."],
  };
}

/** La persona para el validador, desde la base. */
export async function routinePerson(supabase: Supa, userId: string) {
  const ctx = await loadLimitsContext(supabase, userId);
  return { ...ctx.limits, floorKcal: ctx.minKcal ?? null };
}

/**
 * Crea (o reemplaza) la propuesta abierta de una rutina y la devuelve ya
 * validada. La usa el chat y la herramienta del copiloto.
 */
export async function proposeRoutineOps(
  supabase: Supa,
  userId: string,
  planId: string,
  ops: RoutineOp[],
  reason: string | null,
  origin: "chat" | "copiloto" | "recalculo",
): Promise<RoutineProposalView | { error: string }> {
  const [before, catalog, person] = await Promise.all([
    loadRoutine(supabase, userId, planId),
    routineCatalog(),
    routinePerson(supabase, userId),
  ]);
  if (!before) return { error: "No encontramos esa rutina." };
  const { data: open } = await supabase
    .from("routine_proposals")
    .select("id")
    .eq("plan_id", planId)
    .eq("status", "abierta")
    .maybeSingle();
  const payload = {
    ops: ops as unknown as Json,
    reason,
    awaiting_confirmation: false,
  };
  const { data: row, error } = open
    ? await supabase
        .from("routine_proposals")
        .update(payload)
        .eq("id", open.id)
        .select("*")
        .single()
    : await supabase
        .from("routine_proposals")
        .insert({ ...payload, user_id: userId, plan_id: planId, origin })
        .select("*")
        .single();
  if (error || !row) return { error: "No pudimos guardar la propuesta." };
  return materializeRoutine(row, before, catalog, person);
}

async function latestRoutineVersion(supabase: Supa, planId: string) {
  const { data } = await supabase
    .from("workout_plan_versions")
    .select("version")
    .eq("plan_id", planId)
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data?.version ?? 0;
}

/** Aplica la propuesta: versión antes, la rutina nueva, versión después. */
export async function applyRoutineProposal(
  supabase: Supa,
  userId: string,
  planId: string,
  proposalId: string,
): Promise<{ error: string } | { message: string; versionBefore: number }> {
  const [before, catalog, person, { data: row }] = await Promise.all([
    loadRoutine(supabase, userId, planId),
    routineCatalog(),
    routinePerson(supabase, userId),
    supabase
      .from("routine_proposals")
      .select("*")
      .eq("id", proposalId)
      .eq("plan_id", planId)
      .maybeSingle(),
  ]);
  if (!before || !row || row.status !== "abierta")
    return { error: "Esa propuesta ya no está abierta." };
  const view = materializeRoutine(row, before, catalog, person);
  // Contra un límite duro no hay Confirmar (§9.1).
  if (view.level === "guardarrail")
    return {
      error: "Este cambio choca con un límite de seguridad del método.",
    };
  if (view.errors.length) return { error: view.errors.join(" ") };
  const r = evaluateRoutineEdit({
    before,
    ops: view.ops,
    catalog: withPlanNames(catalog, before),
    person,
  });
  const changed =
    r.diff.addedDays.length +
    r.diff.removedDays.length +
    r.diff.addedExercises.length +
    r.diff.removedExercises.length +
    r.diff.changedExercises.length;
  if (!changed) {
    // El motor rearmó la misma rutina: ya cumple la versión vigente.
    if (view.ops.some((op) => op.op === "reemplazar_rutina")) {
      await supabase
        .from("workout_plans")
        .update({ kb_version: reglas.version })
        .eq("id", planId)
        .eq("user_id", userId);
      revalidatePath("/entrenamiento");
      return {
        error:
          "Tu rutina ya coincide con la versión vigente del método: no hay nada que cambiar.",
      };
    }
    return { error: "La propuesta no cambia nada." };
  }

  await savePlanVersion({ planId, reason: "Antes de un cambio del chat" });
  const versionBefore = await latestRoutineVersion(supabase, planId);
  const written = await writePlanSnapshot(supabase, planId, r.after);
  if (written !== "ok")
    return {
      error:
        written === "incompleto"
          ? "Un ejercicio ya no está en el catálogo; la rutina quedó como estaba en la versión anterior."
          : "No pudimos aplicar el cambio.",
    };
  await savePlanVersion({
    planId,
    reason:
      `${row.origin === "recalculo" ? "Rutina recalculada" : "Chat de la rutina"}: ${row.reason ?? "cambio confirmado"}`.slice(
        0,
        200,
      ),
  });
  const versionAfter = await latestRoutineVersion(supabase, planId);
  // Una rutina rearmada entera por el motor queda con la versión vigente del
  // método: así se apaga el aviso «Hay una actualización del método» (§2).
  if (view.ops.some((op) => op.op === "reemplazar_rutina"))
    await supabase
      .from("workout_plans")
      .update({ kb_version: reglas.version })
      .eq("id", planId)
      .eq("user_id", userId);
  await supabase
    .from("routine_proposals")
    .update({
      status: "confirmada",
      awaiting_confirmation: false,
      version_before: versionBefore,
      version_after: versionAfter,
      applied: {
        diff: r.diff,
        volume: r.volume,
        daysBefore: r.daysBefore,
        daysAfter: r.daysAfter,
      } as unknown as Json,
    })
    .eq("id", proposalId);
  revalidatePath("/entrenamiento");
  revalidatePath("/");
  return {
    message: `Listo, tu rutina ya está actualizada (v${versionBefore} → v${versionAfter}).`,
    versionBefore,
  };
}

/** Resumen corto de la propuesta para la pregunta de confirmación. */
export function routineSummary(v: RoutineProposalView): string {
  const d = v.diff;
  const parts = [
    ...d.changedExercises.map(
      (c) =>
        `${c.exerciseName} (${c.dayName}), ${c.field.toLowerCase()}: ${c.from} → ${c.to}`,
    ),
    ...d.addedExercises.map((c) => `+ ${c.exerciseName} (${c.dayName})`),
    ...d.removedExercises.map((c) => `− ${c.exerciseName} (${c.dayName})`),
    ...d.addedDays.map((n) => `+ día ${n}`),
    ...d.removedDays.map((n) => `− día ${n}`),
  ];
  return parts.slice(0, 8).join("; ");
}

/**
 * «Recalcular» la rutina (§8): el motor del método arma la rutina de nuevo
 * con los datos de hoy y queda como propuesta ABIERTA en el chat de la
 * rutina, con el antes y el después. No se aplica sin «Confirmar».
 */
export async function proposeRecalculatedRoutine(
  supabase: Supa,
  userId: string,
  planId: string,
  origin: "chat" | "copiloto" | "recalculo" = "recalculo",
): Promise<RoutineProposalView | { error: string }> {
  const [{ data: row }, before] = await Promise.all([
    supabase
      .from("profiles")
      .select("method_profile, biological_sex")
      .eq("id", userId)
      .maybeSingle(),
    loadRoutine(supabase, userId, planId),
  ]);
  if (!before) return { error: "No encontramos tu rutina." };
  const sex = row?.biological_sex;
  const profile = parseMethodProfile(row?.method_profile);
  if (
    safetyStatus(
      profile,
      sex === "masculino" || sex === "femenino" ? sex : null,
    ).routineBlocked
  )
    return {
      error:
        "Antes de recalcular tu rutina necesitamos que confirmes que tienes aprobación médica.",
    };
  const [lo, hi] = reglas.valores.dias_pesas_rango as [number, number];
  const days = Math.min(
    hi,
    Math.max(lo, profile.trainingDays?.length || before.days.length),
  );
  const { engineInput } = await loadEngineInput(supabase, userId, {
    daysPerWeek: days,
    sessionMinutes: profile.sessionMinutes ?? 60,
    level: "principiante",
    equipment: [],
  });
  const routine = buildRoutine(engineInput, await loadEngineCatalog());
  if (routine.days.some((d) => d.slots.length < 2))
    return { error: "El motor no pudo armar una rutina con tu equipo de hoy." };
  const after = engineRoutineToSnapshot(routine, before.name, before.objective);
  return proposeRoutineOps(
    supabase,
    userId,
    planId,
    [{ op: "reemplazar_rutina", rutina: after }],
    `Recalculada con el motor del método y tus datos de hoy: ${routine.split.label}. ${routine.split.why}`,
    origin,
  );
}
