import webpush from "web-push";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Un aviso push a todos los telefonos de una persona. Lo usan los avisos que
 * no son del cron (el copiloto al terminar de contestar).
 *
 * NUNCA LANZA: un aviso que no sale no puede tumbar lo que lo disparo. Las
 * suscripciones que el navegador ya no reconoce (404/410) se borran, igual
 * que en /api/cron/recordatorios.
 *
 * SERVER-ONLY.
 */
export async function sendPushToUser(
  userId: string,
  payload: { title: string; body: string; url: string; tag?: string },
): Promise<number> {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) return 0;
  try {
    webpush.setVapidDetails(
      process.env.VAPID_SUBJECT ?? "mailto:soporte@pancis.app",
      publicKey,
      privateKey,
    );
    const db = createAdminClient();
    const { data: subs } = await db
      .from("push_subscriptions")
      .select("id, endpoint, p256dh, auth")
      .eq("user_id", userId);
    let enviados = 0;
    for (const sub of subs ?? []) {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          JSON.stringify(payload),
        );
        enviados += 1;
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410)
          await db.from("push_subscriptions").delete().eq("id", sub.id);
      }
    }
    return enviados;
  } catch (error) {
    console.error("Aviso push:", error);
    return 0;
  }
}
