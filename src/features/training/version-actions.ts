"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { messages } from "@/i18n/es-419";
import { recordChange } from "@/lib/audit";
import { buildPlanSnapshot, writePlanSnapshot } from "./plan-snapshot";
import {
  diffPlanSnapshots,
  isIdenticalPlanSnapshot,
  snapshotExerciseCount,
  snapshotTotalSets,
  type PlanSnapshot,
  type PlanVersionDifference,
  type PlanVersionSummary,
} from "@/features/training/lib/plan-versions";

const t = messages.training.versions;

const planIdSchema = z.object({
  planId: z.uuid(),
  reason: z.string().trim().max(200).optional(),
});

const versionIdSchema = z.object({ versionId: z.uuid() });

export type PlanVersionActionResult =
  { error: string } | { success: true; version?: number };

export async function savePlanVersion(
  input: unknown,
): Promise<PlanVersionActionResult> {
  const parsed = planIdSchema.safeParse(input);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!parsed.success || !user) return { error: t.failed };

  const snapshot = await buildPlanSnapshot(user.id, parsed.data.planId);
  if (!snapshot) return { error: t.failed };

  const { data: latest } = await supabase
    .from("workout_plan_versions")
    .select("version, snapshot")
    .eq("plan_id", parsed.data.planId)
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (
    latest &&
    isIdenticalPlanSnapshot(latest.snapshot as PlanSnapshot, snapshot)
  ) {
    return { error: t.noChanges };
  }

  const version = (latest?.version ?? 0) + 1;

  const { error } = await supabase.from("workout_plan_versions").insert({
    user_id: user.id,
    plan_id: parsed.data.planId,
    version,
    name: snapshot.name,
    snapshot: snapshot as never,
    reason: parsed.data.reason ?? null,
  });
  if (error) return { error: t.failed };

  await recordChange({
    actorUserId: user.id,
    action: "rutina_versionada",
    entity: "workout_plans",
    entityId: parsed.data.planId,
    newValues: {
      version,
      dias: snapshot.days.length,
      ejercicios: snapshotExerciseCount(snapshot),
      series: snapshotTotalSets(snapshot),
    },
    reason: parsed.data.reason ?? t.defaultReason,
    origin: "usuario",
  });

  revalidatePath("/entrenamiento");
  return { success: true, version };
}

/**
 * Restaura una version anterior. Igual que en dietas: guarda el estado
 * actual antes de sobrescribir y versiona tambien el resultado, para que
 * la version mas reciente coincida con lo que queda en pantalla.
 */
export async function restorePlanVersion(
  input: unknown,
): Promise<PlanVersionActionResult> {
  const parsed = versionIdSchema.safeParse(input);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!parsed.success || !user) return { error: t.failed };

  const { data: target } = await supabase
    .from("workout_plan_versions")
    .select("plan_id, version, name, snapshot")
    .eq("id", parsed.data.versionId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!target) return { error: t.failed };

  const planId = target.plan_id;
  const snapshot = target.snapshot as PlanSnapshot;

  await savePlanVersion({ planId, reason: t.autoBeforeRestore });

  const written = await writePlanSnapshot(supabase, planId, snapshot);
  if (written !== "ok")
    return { error: written === "incompleto" ? t.restoreIncomplete : t.failed };

  await supabase
    .from("workout_plans")
    .update({ name: snapshot.name, objective: snapshot.objective })
    .eq("id", planId)
    .eq("user_id", user.id);

  await savePlanVersion({
    planId,
    reason: t.restoreReason.replace("{version}", String(target.version)),
  });

  await recordChange({
    actorUserId: user.id,
    action: "rutina_restaurada",
    entity: "workout_plans",
    entityId: planId,
    newValues: { version_restaurada: target.version, nombre: target.name },
    reason: t.restoreReason.replace("{version}", String(target.version)),
    origin: "usuario",
  });

  revalidatePath("/entrenamiento");
  return { success: true, version: target.version };
}

export type PlanVersionList = {
  versions: PlanVersionSummary[];
  pendingChanges: PlanVersionDifference | null;
};

export async function listPlanVersions(
  planId: string,
): Promise<PlanVersionList> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { versions: [], pendingChanges: null };

  const { data } = await supabase
    .from("workout_plan_versions")
    .select("id, version, name, reason, created_at, snapshot")
    .eq("plan_id", planId)
    .eq("user_id", user.id)
    .order("version", { ascending: false });

  const versions: PlanVersionSummary[] = (data ?? []).map((row) => {
    const snapshot = row.snapshot as PlanSnapshot;
    return {
      id: row.id,
      version: row.version,
      name: row.name,
      reason: row.reason,
      createdAt: row.created_at,
      dayCount: snapshot.days.length,
      exerciseCount: snapshotExerciseCount(snapshot),
      totalSets: snapshotTotalSets(snapshot),
    };
  });

  const latest = data?.[0]?.snapshot as PlanSnapshot | undefined;
  const current = await buildPlanSnapshot(user.id, planId);
  const pendingChanges =
    latest && current ? diffPlanSnapshots(latest, current) : null;

  return { versions, pendingChanges };
}
