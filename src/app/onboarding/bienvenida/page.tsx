import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Welcome } from "@/features/onboarding/components/registration-flow";
import { loadQuestionnaireData } from "@/features/method/questionnaire-data";
import { createClient } from "@/lib/supabase/server";
import { messages } from "@/i18n/es-419";

export const metadata: Metadata = { title: "Bienvenida" };

/** Después del registro (§11.1, paso 3): por dónde empezar. */
export default async function WelcomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const data = await loadQuestionnaireData(supabase, user.id);
  if (!data.answers.confirmedAt?.registro) redirect("/onboarding");

  return (
    <div className="onboarding-shell">
      <main className="onboarding-main">
        <Welcome answers={data.answers} />
        <p className="onboarding-legal">{messages.legal.disclaimer}</p>
      </main>
    </div>
  );
}
