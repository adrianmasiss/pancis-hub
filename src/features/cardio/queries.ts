import { createClient } from "@/lib/supabase/server";
import { weekBoundsISO } from "@/lib/dates";
import { PESO_POR_DEFECTO, type Intensidad } from "./lib/met";

export type CardioSessionView = {
  id: string;
  performedOn: string;
  activity: string;
  intensity: Intensidad;
  minutes: number;
  kcal: number;
};

export type CardioWeek = {
  sessions: CardioSessionView[];
  minutes: number;
  kcal: number;
  /** Peso para estimar; `weightKnown` falso si es el valor por defecto. */
  weightKg: number;
  weightKnown: boolean;
};

/**
 * El peso más reciente registrado en Progreso; null si nunca registró uno
 * (sólo entonces se usa PESO_POR_DEFECTO). Las mediciones sin peso no
 * cuentan.
 */
export async function latestWeightKg(userId: string): Promise<number | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("body_measurements")
    .select("weight_kg")
    .eq("user_id", userId)
    .not("weight_kg", "is", null)
    // `measured_at` es una fecha sin hora: con varias mediciones el mismo
    // día gana la última registrada, como en Progreso (D-E2E-04).
    .order("measured_at", { ascending: false })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data?.weight_kg ? Number(data.weight_kg) : null;
}

/** El cardio de la semana (lunes a domingo) que contiene `today`. */
export async function getCardioWeek(
  userId: string,
  today: string,
): Promise<CardioWeek> {
  const supabase = await createClient();
  const { start, end } = weekBoundsISO(today);
  const [{ data }, peso] = await Promise.all([
    supabase
      .from("cardio_sessions")
      .select("id, performed_on, activity, intensity, minutes, kcal")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .gte("performed_on", start)
      .lte("performed_on", end)
      .order("performed_on", { ascending: false })
      .order("created_at", { ascending: false }),
    latestWeightKg(userId),
  ]);
  const sessions = (data ?? []).map((r) => ({
    id: r.id,
    performedOn: r.performed_on,
    activity: r.activity,
    intensity: r.intensity as Intensidad,
    minutes: r.minutes,
    kcal: Number(r.kcal),
  }));
  return {
    sessions,
    minutes: sessions.reduce((t, s) => t + s.minutes, 0),
    kcal: sessions.reduce((t, s) => t + s.kcal, 0),
    weightKg: peso ?? PESO_POR_DEFECTO,
    weightKnown: peso !== null,
  };
}
