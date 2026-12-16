import { createClient } from "@/lib/supabase/server";
import { getMethodUpdate } from "@/features/method/method-update-query";

/** El aviso de actualización del método para la rutina activa. SERVER-ONLY. */
export async function getRoutineMethodUpdate(userId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("workout_plans")
    .select("origin, kb_version")
    .eq("user_id", userId)
    .eq("active", true)
    .is("deleted_at", null)
    .maybeSingle();
  return getMethodUpdate("rutina", data);
}
