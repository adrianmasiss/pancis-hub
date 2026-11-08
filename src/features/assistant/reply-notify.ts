import { createClient } from "@/lib/supabase/server";
import { sendPushToUser } from "@/lib/push/send";
import type { Json } from "@/types/database";
import type { AssistantReply } from "./types";

/**
 * Aviso cuando el copiloto termina con la app cerrada (nov 2026).
 *
 * Dos cosas llegan en cualquier orden: la respuesta (al terminar
 * `askAssistant`) y la marca «salio de la app» (el telefono la manda con
 * sendBeacon a /api/copiloto/avisar). Las dos escriben la misma fila de
 * `copilot_requests` y luego intentan reclamar `notified_at`; el update
 * condicionado deja pasar a una sola, asi que el aviso sale una vez.
 *
 * NUNCA LANZA, como `saveConversationTurn`: el aviso es un extra.
 *
 * SERVER-ONLY.
 */

/** Lo que se guarda dura poco: solo sirve para recuperar la respuesta. */
const KEEP_DAYS = 2;

/** El titular de la respuesta, corto, para el cuerpo del aviso. */
export function notificationBody(reply: AssistantReply): string {
  const text = (reply.action || reply.observation || "").replace(/\s+/g, " ");
  return text.length > 140 ? `${text.slice(0, 139).trimEnd()}…` : text;
}

async function notifyIfReady(requestId: string, userId: string) {
  const supabase = await createClient();
  const { data: claimed } = await supabase
    .from("copilot_requests")
    .update({ notified_at: new Date().toISOString() })
    .eq("id", requestId)
    .eq("user_id", userId)
    .eq("notify", true)
    .not("reply", "is", null)
    .is("notified_at", null)
    .select("reply")
    .maybeSingle();
  if (!claimed?.reply) return;
  await sendPushToUser(userId, {
    title: "Tu copiloto ya respondió",
    body: notificationBody(claimed.reply as unknown as AssistantReply),
    url: `/asistente?respuesta=${requestId}`,
    tag: `copiloto-${requestId}`,
  });
}

export async function completeCopilotRequest(input: {
  requestId: string;
  userId: string;
  question: string;
  reply: AssistantReply;
  conversationId: string | null;
}): Promise<void> {
  try {
    const supabase = await createClient();
    await supabase.from("copilot_requests").upsert(
      {
        id: input.requestId,
        user_id: input.userId,
        question: input.question,
        reply: input.reply as unknown as Json,
        conversation_id: input.conversationId,
      },
      { onConflict: "id" },
    );
    await notifyIfReady(input.requestId, input.userId);
    await supabase
      .from("copilot_requests")
      .delete()
      .eq("user_id", input.userId)
      .lt(
        "created_at",
        new Date(Date.now() - KEEP_DAYS * 86_400_000).toISOString(),
      );
  } catch (error) {
    console.error("Copiloto, guardar respuesta para aviso:", error);
  }
}

export async function requestCopilotNotify(
  requestId: string,
  userId: string,
): Promise<void> {
  try {
    const supabase = await createClient();
    await supabase
      .from("copilot_requests")
      .upsert(
        { id: requestId, user_id: userId, notify: true },
        { onConflict: "id" },
      );
    await notifyIfReady(requestId, userId);
  } catch (error) {
    console.error("Copiloto, pedir aviso:", error);
  }
}

/** La respuesta guardada, para mostrarla al volver o al tocar el aviso. */
export async function readCopilotRequest(requestId: string, userId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("copilot_requests")
    .select("question, reply, conversation_id")
    .eq("id", requestId)
    .eq("user_id", userId)
    .not("reply", "is", null)
    .maybeSingle();
  if (!data?.reply) return null;
  return {
    question: data.question ?? "",
    reply: data.reply as unknown as AssistantReply,
    conversationId: data.conversation_id,
  };
}
