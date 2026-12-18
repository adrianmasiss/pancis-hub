/**
 * La imagen de cada ejercicio del catálogo, por id: la animación si la tiene
 * (enseña el movimiento), si no la foto. Solo servidor.
 */
import { createClient } from "@/lib/supabase/server";

export async function exerciseImages(
  ids: readonly string[],
): Promise<Record<string, string>> {
  const unique = [...new Set(ids)].filter(Boolean);
  if (unique.length === 0) return {};
  const supabase = await createClient();
  const out: Record<string, string> = {};
  // En tandas: un `in` con cientos de ids alarga demasiado la URL.
  for (let i = 0; i < unique.length; i += 150) {
    const { data } = await supabase
      .from("exercise_catalog")
      .select("id, image_url, gif_url")
      .in("id", unique.slice(i, i + 150));
    for (const r of data ?? []) {
      const src = r.gif_url ?? r.image_url;
      if (src) out[r.id] = src;
    }
  }
  return out;
}
