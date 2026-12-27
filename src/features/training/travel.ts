/**
 * Modo viaje en la base (VIAJE-01, VIAJE-FIN-01). Lo comparten las acciones
 * del modo viaje y el check-in semanal (volver del viaje). No es una acción
 * de servidor: recibe el cliente ya autenticado.
 */
import type { createClient } from "@/lib/supabase/server";
import { recordChange } from "@/lib/audit";

type Supa = Awaited<ReturnType<typeof createClient>>;

export type ActiveTravel = {
  id: string;
  startsOn: string;
  endsOn: string;
  preset: string;
  travelPlanId: string | null;
  previousPlanId: string | null;
};

/** El viaje activo de la persona, o null. */
export async function getActiveTravel(
  supabase: Supa,
  userId: string,
): Promise<ActiveTravel | null> {
  const { data } = await supabase
    .from("travel_modes")
    .select(
      "id, starts_on, ends_on, equipment_preset, travel_plan_id, previous_plan_id",
    )
    .eq("user_id", userId)
    .eq("status", "activo")
    .maybeSingle();
  if (!data) return null;
  return {
    id: data.id,
    startsOn: data.starts_on,
    endsOn: data.ends_on,
    preset: data.equipment_preset,
    travelPlanId: data.travel_plan_id,
    previousPlanId: data.previous_plan_id,
  };
}

/**
 * Termina el viaje: la rutina de viaje deja de estar activa y vuelve la de
 * antes (si sigue existiendo). Las calorías vuelven por el check-in
 * (VIAJE-FIN-01), con el antes y el después. Idempotente: sin viaje activo,
 * no hace nada.
 */
export async function finishTravelRoutine(
  supabase: Supa,
  userId: string,
): Promise<{ restoredPlanId: string | null } | null> {
  const t = await getActiveTravel(supabase, userId);
  if (!t) return null;
  if (t.travelPlanId)
    await supabase
      .from("workout_plans")
      .update({ active: false })
      .eq("id", t.travelPlanId)
      .eq("user_id", userId);
  let restored: string | null = null;
  if (t.previousPlanId) {
    const { data: prev } = await supabase
      .from("workout_plans")
      .select("id")
      .eq("id", t.previousPlanId)
      .eq("user_id", userId)
      .is("deleted_at", null)
      .maybeSingle();
    if (prev) {
      await supabase
        .from("workout_plans")
        .update({ active: true })
        .eq("id", prev.id)
        .eq("user_id", userId);
      restored = prev.id;
    }
  }
  await supabase
    .from("travel_modes")
    .update({ status: "terminado", ended_at: new Date().toISOString() })
    .eq("id", t.id)
    .eq("user_id", userId);
  await recordChange({
    actorUserId: userId,
    action: "rutina_restaurada",
    entity: "travel_modes",
    entityId: t.id,
    previousValues: { rutina_activa: t.travelPlanId },
    newValues: { rutina_activa: restored },
    reason: "Modo viaje terminado (VIAJE-FIN-01): vuelve la rutina de siempre",
    origin: "usuario",
  });
  return { restoredPlanId: restored };
}
