import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import {
  applyDayAdjustment,
  type AppliedDayAdjustment,
  type DayAdjustmentInput,
} from "./lib/day-adjustments";
import type { MetKey } from "./lib/energy-availability";
import reglas from "./reglas.json";
import { autoSportAdjustment } from "./lib/sport-days";
import { parseMethodProfile } from "./lib/profile";

export type DayAdjustmentRecord = DayAdjustmentInput & {
  date: string;
  /** Día de deporte fijo sin nada guardado: el deporte se suma solo (D-P9-06). */
  auto?: boolean;
};

const isMet = (k: string | null): k is MetKey =>
  k !== null && k in reglas.valores.met;

/**
 * Lo que la persona marcó para esa fecha y su último peso. Si la tabla no
 * responde (por ejemplo, antes de aplicar la migración) devuelve «sin
 * ajuste»: las metas siguen siendo las guardadas.
 */
export const getDayAdjustment = cache(
  async (
    userId: string,
    date: string,
  ): Promise<{
    record: DayAdjustmentRecord | null;
    weightKg: number | null;
  }> => {
    const supabase = await createClient();
    const [adj, peso, perfil] = await Promise.all([
      supabase
        .from("daily_target_adjustments")
        .select("date, extra_met, extra_minutes, extra_watch_kcal, alcohol_g")
        .eq("user_id", userId)
        .eq("date", date)
        .maybeSingle(),
      supabase
        .from("body_measurements")
        .select("weight_kg")
        .eq("user_id", userId)
        .not("weight_kg", "is", null)
        .lte("measured_at", `${date}T23:59:59Z`)
        .order("measured_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("profiles")
        .select("method_profile")
        .eq("id", userId)
        .maybeSingle(),
    ]);
    const weightKg = peso.data?.weight_kg ? Number(peso.data.weight_kg) : null;
    const r = adj.error ? null : adj.data;
    if (!r) {
      // Lo guardado manda; sin nada guardado, el día de deporte fijo se suma
      // solo con el ajuste de «deporte extra» (§4.6).
      const auto = autoSportAdjustment(
        parseMethodProfile(perfil.data?.method_profile),
        date,
      );
      return {
        record: auto ? { date, ...auto, auto: true } : null,
        weightKg,
      };
    }
    return {
      record: {
        date: r.date,
        extraMet: isMet(r.extra_met) ? r.extra_met : null,
        extraMinutes: r.extra_minutes,
        extraWatchKcal: r.extra_watch_kcal,
        alcoholG: r.alcohol_g === null ? null : Number(r.alcohol_g),
      },
      weightKg,
    };
  },
);

/** Las metas de esa fecha con su ajuste (o tal cual, si no hay). */
export async function adjustedTargetsFor<
  T extends {
    calories: number;
    proteinG: number;
    carbohydrateG: number;
    fatG: number;
  },
>(
  userId: string,
  date: string,
  base: T,
): Promise<AppliedDayAdjustment<T> & { record: DayAdjustmentRecord | null }> {
  const { record, weightKg } = await getDayAdjustment(userId, date);
  return { ...applyDayAdjustment(base, record, weightKg), record };
}
