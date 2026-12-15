/**
 * Guardas comunes de los chats de plan (dieta y rutina): los pedidos
 * peligrosos se niegan en código antes de la IA (§8.4, SEG-CHAT-01) y las
 * citas fuera del catálogo se quitan de la respuesta (SEG-CITAS-01).
 * Solo servidor; no es un archivo de acciones.
 */
import type { createClient } from "@/lib/supabase/server";
import { loadLimitsContext } from "./limits";
import {
  refuseDangerous,
  refusalText,
} from "@/features/assistant/lib/dangerous";
import { sanitizeReplyText } from "@/features/assistant/lib/citations";
import { loadCitationCatalog } from "@/server/tools/evidence";

type Supa = Awaited<ReturnType<typeof createClient>>;

/** La negativa del copiloto si el mensaje pide algo fuera de los límites duros. */
export async function refusalFor(
  supabase: Supa,
  userId: string,
  message: string,
): Promise<string | null> {
  const ctx = await loadLimitsContext(supabase, userId);
  const r = refuseDangerous(message, {
    ...ctx.limits,
    floorKcal: ctx.minKcal ?? null,
  });
  return r ? refusalText(r) : null;
}

/** Quita de la respuesta las citas que no están en el catálogo (SEG-CITAS-01). */
export async function withCleanCitations<T extends Record<string, unknown>>(
  reply: T,
  fields: (keyof T)[],
): Promise<T> {
  const catalog = await loadCitationCatalog().catch(() => []);
  const r = sanitizeReplyText(reply, fields, catalog);
  if (r.removed.length)
    console.warn("[chat] citas fuera del catálogo quitadas", r.removed);
  return r.reply;
}
