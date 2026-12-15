import { createClient } from "@/lib/supabase/server";
import { limitsFromRows, type LimitsContext } from "./lib/limits-context";

type Supa = Awaited<ReturnType<typeof createClient>>;

/**
 * La persona para el validador único (§9.1), desde la base: objetivo
 * activo, última medida y perfil. Lo usan el copiloto, los chats de plan y
 * las herramientas, para validar todos contra lo mismo.
 */
export async function loadLimitsContext(
  supabase: Supa,
  userId: string,
): Promise<LimitsContext & { weightKg: number | null }> {
  const [{ data: t }, { data: w }, { data: prof }] = await Promise.all([
    supabase
      .from("nutrition_targets")
      .select("calculation_inputs")
      .eq("user_id", userId)
      .eq("status", "active")
      .maybeSingle(),
    supabase
      .from("body_measurements")
      .select("weight_kg, body_fat_percentage")
      .eq("user_id", userId)
      .not("weight_kg", "is", null)
      .order("measured_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("profiles")
      .select("biological_sex, birth_date, method_profile")
      .eq("id", userId)
      .maybeSingle(),
  ]);
  const weightKg = w?.weight_kg != null ? Number(w.weight_kg) : null;
  return {
    weightKg,
    ...limitsFromRows({
      calculationInputs: t?.calculation_inputs ?? null,
      weightKg,
      bodyFatPct:
        w?.body_fat_percentage != null ? Number(w.body_fat_percentage) : null,
      profile: prof,
    }),
  };
}
