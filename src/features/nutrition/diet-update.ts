import { createClient } from "@/lib/supabase/server";
import { getMethodUpdate } from "@/features/method/method-update-query";

/** El aviso de actualización del método para el plan de comida activo. SERVER-ONLY. */
export async function getDietMethodUpdate(userId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("diet_templates")
    .select("origin, kb_version")
    .eq("user_id", userId)
    .eq("is_active", true)
    .limit(1)
    .maybeSingle();
  return getMethodUpdate("dieta", data);
}
