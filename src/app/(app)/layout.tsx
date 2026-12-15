import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { AppShell } from "@/components/layout/app-shell";
import { isPhone } from "@/lib/device";
import { MobileShell } from "@/mobile/shell/mobile-shell";
import { MOBILE_ACCENT_COOKIE, resolveMobileAccent } from "@/mobile/accent";
import {
  createClient,
  getAppProfile,
  getAuthUser,
} from "@/lib/supabase/server";
import { resolveAvatarUrl } from "@/lib/storage/avatar-url";
import { messages } from "@/i18n/es-419";
import { parseMethodProfile } from "@/features/method/lib/profile";
import { safetyStatus } from "@/features/method/lib/safety";
import { RoutineJobWatcher } from "@/features/training/generation/routine-job-watcher";
import "@/features/training/generation/routine-generation.css";

// El copiloto contextual también puede investigar productos desde otras pantallas.
export const maxDuration = 120;

export default async function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getAuthUser();

  // El proxy ya protege estas rutas; esto es defensa en profundidad.
  if (!user) {
    redirect("/login");
  }

  const [supabase, profile] = await Promise.all([
    createClient(),
    getAppProfile(user.id),
  ]);

  if (!profile?.onboarding_completed_at) {
    redirect("/onboarding");
  }

  const avatarUrl = await resolveAvatarUrl(
    supabase,
    profile.avatar_storage_path,
  );
  const displayName = profile.display_name ?? user.email ?? "";
  // Modo sin números (S6, §9.2): el CSS oculta lo marcado con data-numeros.
  const noNumbers = safetyStatus(
    parseMethodProfile(profile.method_profile),
    null,
  ).noNumbers;
  const content = (
    <div
      data-sin-numeros={noNumbers ? "" : undefined}
      style={{ display: "contents" }}
    >
      {children}
    </div>
  );

  // Telefono: vista movil propia (src/mobile). Escritorio sigue igual.
  if (await isPhone()) {
    const accent = (await cookies()).get(MOBILE_ACCENT_COOKIE)?.value;
    // La sesion abierta, para la mini barra «Entrenando» de toda la app.
    const { data: live } = await supabase
      .from("workout_sessions")
      .select("id, started_at, paused_seconds, workout_plan_days(name)")
      .eq("user_id", user.id)
      .is("completed_at", null)
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    return (
      <MobileShell
        displayName={displayName}
        email={user.email}
        avatarUrl={avatarUrl}
        accent={resolveMobileAccent(accent)}
        units={profile.unit_system === "imperial" ? "imperial" : "metric"}
        live={
          live
            ? {
                id: live.id,
                startedAt: live.started_at,
                pausedSeconds: live.paused_seconds,
                dayName: live.workout_plan_days?.name ?? null,
              }
            : null
        }
      >
        {content}
        <RoutineJobWatcher />
        <footer className="sr-only">{messages.legal.disclaimer}</footer>
      </MobileShell>
    );
  }

  return (
    <AppShell
      displayName={displayName}
      email={user.email}
      avatarUrl={avatarUrl}
    >
      {content}
      <RoutineJobWatcher />
      <footer className="sr-only">{messages.legal.disclaimer}</footer>
    </AppShell>
  );
}
