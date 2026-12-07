import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RegistrationFlow } from "@/features/onboarding/components/registration-flow";
import { loadQuestionnaireData } from "@/features/method/questionnaire-data";
import { createClient } from "@/lib/supabase/server";
import { messages } from "@/i18n/es-419";

export const metadata: Metadata = { title: messages.onboarding.title };

/**
 * Registro de la cuenta (especificación §3.0 y §11.1): datos personales y
 * seguridad, una sola vez. Teléfono primero: a pantalla completa; en la
 * computadora, una columna centrada.
 */
export default async function OnboardingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarding_completed_at")
    .eq("id", user.id)
    .single();

  if (profile?.onboarding_completed_at) {
    redirect("/");
  }

  const data = await loadQuestionnaireData(supabase, user.id);

  return (
    <div className="onboarding-shell">
      <main className="onboarding-main">
        <RegistrationFlow initial={data.answers} />
        <p className="onboarding-legal">{messages.legal.disclaimer}</p>
      </main>
    </div>
  );
}
