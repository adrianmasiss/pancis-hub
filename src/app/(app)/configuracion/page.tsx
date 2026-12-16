import type { Metadata } from "next";
import { AboutCard } from "@/features/settings/components/about-card";
import { redirect } from "next/navigation";
import { ViewHeader } from "@/components/shared/view-header";
import { AvatarUpload } from "@/features/settings/components/avatar-upload";
import { AccountCard } from "@/features/settings/components/account-card";
import { UsernameCard } from "@/features/settings/components/username-card";
import { AppearanceCard } from "@/features/settings/components/appearance-card";
import { MethodNotesCard } from "@/features/method/components/method-notes";
import { MethodProfileCard } from "@/features/method/components/method-profile-card";
import { countMethodMissing } from "@/features/method/questionnaire-data";
import { getSavedNotes } from "@/features/method/notes-analysis";
import { hasGeminiApiKey } from "@/lib/ai/google";
import { AssistantMemoryCard } from "@/features/settings/components/assistant-memory-card";
import { GoalSettingsForm } from "@/features/settings/components/goal-settings-form";
import { ProfileSettingsForm } from "@/features/settings/components/profile-settings-form";
import { TargetsUpdateCard } from "@/features/settings/components/targets-update-card";
import { ToleranceSettingsForm } from "@/features/settings/components/tolerance-settings-form";
import { FoodSourcesCard } from "@/features/settings/components/food-sources-card";
import { countFoodsToReview } from "@/features/foods/source-queries";
import { DEFAULT_TOLERANCES } from "@/features/nutrition/lib/tolerances";
import { getTargetRecalculation } from "@/features/settings/target-recalculation";
import type { GoalSettingsInput } from "@/features/settings/schemas";
import { countConversations } from "@/features/assistant/persistence";
import {
  createClient,
  getAppProfile,
  getAuthUser,
} from "@/lib/supabase/server";
import { resolveAvatarUrl } from "@/lib/storage/avatar-url";
import { messages } from "@/i18n/es-419";
import { isPhone } from "@/lib/device";
import { parseNotificationPrefs } from "@/features/reminders/prefs";
import { NotificationsScreen } from "@/mobile/screens/profile/notifications";
import { todayInTimezone } from "@/lib/dates";
import { normalizeActivityLevel } from "@/features/method/lib/energy";
import { ProfileMobile } from "@/mobile/screens/profile/profile-mobile";
import { EditProfileMobile } from "@/mobile/screens/profile/edit-profile";

export const metadata: Metadata = { title: messages.nav.settings };

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ vista?: string }>;
}) {
  const user = await getAuthUser();

  if (!user) {
    redirect("/login");
  }

  const supabase = await createClient();
  const phone = await isPhone();
  const { vista } = await searchParams;
  if (phone && vista === "notificaciones") {
    const { data: n } = await supabase
      .from("profiles")
      .select("reminders_enabled, notification_prefs")
      .eq("id", user.id)
      .maybeSingle();
    return (
      <NotificationsScreen
        enabled={n?.reminders_enabled ?? false}
        prefs={parseNotificationPrefs(n?.notification_prefs)}
      />
    );
  }
  if (phone && vista !== "editar") {
    const tz = await getAppProfile(user.id);
    return (
      <ProfileMobile
        userId={user.id}
        email={user.email}
        today={todayInTimezone(tz?.timezone ?? "America/Costa_Rica")}
      />
    );
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select(
      "display_name, username, height_cm, unit_system, timezone, avatar_storage_path, primary_goal, activity_level, tolerance_calories_pct, tolerance_protein_pct, tolerance_carbs_pct, tolerance_fat_pct, method_profile",
    )
    .eq("id", user.id)
    .single();
  const [
    avatarUrl,
    conversationCount,
    recalculation,
    foodsToReview,
    savedNotes,
  ] = await Promise.all([
    resolveAvatarUrl(supabase, profile?.avatar_storage_path ?? null),
    countConversations(user.id),
    getTargetRecalculation(user.id),
    countFoodsToReview(),
    getSavedNotes(supabase, user.id),
  ]);

  const tolerances = {
    caloriesPct: Number(
      profile?.tolerance_calories_pct ?? DEFAULT_TOLERANCES.caloriesPct,
    ),
    proteinPct: Number(
      profile?.tolerance_protein_pct ?? DEFAULT_TOLERANCES.proteinPct,
    ),
    carbsPct: Number(
      profile?.tolerance_carbs_pct ?? DEFAULT_TOLERANCES.carbsPct,
    ),
    fatPct: Number(profile?.tolerance_fat_pct ?? DEFAULT_TOLERANCES.fatPct),
  };
  const goals: GoalSettingsInput = {
    primaryGoal:
      (profile?.primary_goal as GoalSettingsInput["primaryGoal"]) ??
      "recomposicion",
    // D-005: el «sedentario» de julio se muestra como «ligero».
    activityLevel:
      normalizeActivityLevel(profile?.activity_level) ?? "moderado",
  };
  const profileValues = {
    displayName: profile?.display_name ?? "",
    heightCm: profile?.height_cm ?? 170,
    unitSystem: (profile?.unit_system === "imperial"
      ? "imperial"
      : "metric") as "metric" | "imperial",
    timezone: profile?.timezone ?? "UTC",
  };

  // En telefono, «Editar» es una pantalla propia con un solo «Guardar».
  if (phone) {
    return (
      <EditProfileMobile
        avatarUrl={avatarUrl}
        foodsToReview={foodsToReview}
        defaultValues={{
          ...profileValues,
          ...goals,
          ...tolerances,
          username: profile?.username ?? "",
        }}
        notice={
          recalculation ? (
            <div className="m-forms">
              <TargetsUpdateCard recalculation={recalculation} />
            </div>
          ) : null
        }
      />
    );
  }

  const methodMissing = await countMethodMissing(user.id);

  return (
    <>
      <ViewHeader title={messages.nav.settings} />
      {/* Arriba del todo porque es lo unico de esta pagina que espera una
          decision. Un aviso al final de una lista de formularios no lo lee
          nadie. */}
      {recalculation ? (
        <TargetsUpdateCard recalculation={recalculation} />
      ) : null}
      <AvatarUpload
        displayName={profile?.display_name ?? user.email ?? ""}
        avatarUrl={avatarUrl}
      />
      <ProfileSettingsForm defaultValues={profileValues} />
      <GoalSettingsForm defaultValues={goals} />
      <ToleranceSettingsForm defaultValues={tolerances} />
      {/* Junto a las tolerancias: las dos deciden que numero de nutricion
          vale para ti. Vivia como franja en la Biblioteca. */}
      <FoodSourcesCard count={foodsToReview} />
      {/* Junto a la memoria del copiloto: las dos son lo que la IA sabe de ti. */}
      <MethodProfileCard missing={methodMissing} />
      <MethodNotesCard
        initialNotes={savedNotes.notes}
        initialAnalysis={savedNotes.analysis}
        aiEnabled={hasGeminiApiKey()}
      />
      <AssistantMemoryCard count={conversationCount} />
      <AppearanceCard />
      {/* Junto a la cuenta y no arriba con el perfil: el usuario no es como te
          presentas, es como entras. */}
      <UsernameCard username={profile?.username ?? null} />
      <AccountCard email={user.email} />
      <AboutCard />
    </>
  );
}
