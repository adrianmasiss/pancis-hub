import { createClient } from "@/lib/supabase/server";
import { getActiveTravel } from "@/features/training/travel";
import { travelGapWarning } from "@/features/method/lib/travel";
import { localDateOf } from "@/lib/dates";
import { TravelCard, type TravelState } from "./travel-card";

/**
 * Modo viaje en Entreno (VIAJE-01): carga el viaje activo, el aviso de días
 * sin entrenar (VIAJE-AVISO-01) y la rutina a la que se vuelve.
 */
export async function TravelSection({
  userId,
  today,
  timezone,
  position,
  wrap,
}: {
  userId: string;
  today: string;
  timezone: string;
  /** Con viaje activo va arriba; sin viaje, abajo y discreto. */
  position: "arriba" | "abajo";
  wrap: (card: React.ReactNode) => React.ReactNode;
}) {
  const supabase = await createClient();
  const t = await getActiveTravel(supabase, userId);
  if (Boolean(t) !== (position === "arriba")) return null;
  let active: TravelState["active"] = null;
  if (t) {
    const [{ data: last }, { data: prev }] = await Promise.all([
      supabase
        .from("workout_sessions")
        .select("started_at")
        .eq("user_id", userId)
        .order("started_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      t.previousPlanId
        ? supabase
            .from("workout_plans")
            .select("name")
            .eq("id", t.previousPlanId)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);
    const lastDay = last?.started_at
      ? localDateOf(last.started_at, timezone)
      : null;
    active = {
      startsOn: t.startsOn,
      endsOn: t.endsOn,
      ended: today > t.endsOn,
      gapWarning:
        today >= t.startsOn ? travelGapWarning(lastDay, t.startsOn, today) : null,
      previousPlanName: prev?.name ?? null,
    };
  }
  return wrap(<TravelCard state={{ today, active }} />);
}
