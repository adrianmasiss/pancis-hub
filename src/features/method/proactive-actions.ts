"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { todayInTimezone } from "@/lib/dates";
import { getWeeklyCheckinToday } from "./checkin";
import { methodProfileSchema, parseMethodProfile } from "./lib/profile";
import { proactiveMessage, type ProactiveMessage } from "./lib/proactive";

/** El aviso de hoy (Guía §14.5), o null si no toca, ya se vio o están apagados. */
export async function getProactiveMessage(
  userId: string,
): Promise<ProactiveMessage | null> {
  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("timezone, method_profile")
    .eq("id", userId)
    .single();
  const mp = parseMethodProfile(profile?.method_profile);
  const today = todayInTimezone(profile?.timezone ?? "America/Costa_Rica");
  if (mp.proactive === false || mp.proactiveSeen === today) return null;
  const c = await getWeeklyCheckinToday(userId, today).catch(() => null);
  if (!c) return null;
  return proactiveMessage({
    today,
    phase: c.phase,
    daysInPhase: Math.floor(
      (Date.parse(`${today}T12:00:00`) - Date.parse(c.phaseStart)) / 86_400_000,
    ),
    stepsGoal: c.stepsGoal,
    loadsDown2Weeks: c.input.loadsDown2Weeks,
    // D-P9-07: sin días con sueño registrado, lo que contestó.
    answeredSleepHours: mp.sleepHours ?? null,
    recentDays: c.recentDays,
  });
}

/** «Entendido» (hasta mañana) o «No mostrar avisos» (se reactivan en el perfil del método). */
export async function dismissProactive(
  input: unknown,
): Promise<{ error: string } | { success: true }> {
  const parsed = z.object({ off: z.boolean() }).safeParse(input);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!parsed.success || !user) return { error: "No pudimos guardar." };
  const { data: p } = await supabase
    .from("profiles")
    .select("timezone, method_profile")
    .eq("id", user.id)
    .single();
  const mp = parseMethodProfile(p?.method_profile);
  const next = methodProfileSchema.parse({
    ...mp,
    proactiveSeen: todayInTimezone(p?.timezone ?? "America/Costa_Rica"),
    ...(parsed.data.off ? { proactive: false } : {}),
  });
  const { error } = await supabase
    .from("profiles")
    .update({ method_profile: next })
    .eq("id", user.id);
  if (error) return { error: "No pudimos guardar." };
  revalidatePath("/");
  return { success: true };
}
