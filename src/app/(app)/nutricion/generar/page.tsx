import type { Metadata } from "next";
import { getTargetRecalculation } from "@/features/settings/target-recalculation";
import { TargetsUpdateCard } from "@/features/settings/components/targets-update-card";
import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ViewHeader } from "@/components/shared/view-header";
import { MethodDietGenerator } from "@/features/method/components/method-diet-generator";
import { hasGeminiApiKey } from "@/lib/ai/google";
import { isPhone } from "@/lib/device";
import { createClient } from "@/lib/supabase/server";
import { DietQuestionnaireGate } from "@/features/method/components/diet-questionnaire-gate";
import { loadQuestionnaireData } from "@/features/method/questionnaire-data";

export const metadata: Metadata = { title: "Plan con el Método AMS" };

// Hasta 3 intentos con la IA.
export const maxDuration = 60;

export default async function GenerateDietPage({
  searchParams,
}: {
  searchParams: Promise<{ recalcular?: string }>;
}) {
  const recalcular = (await searchParams).recalcular === "1";
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const aiAvailable = hasGeminiApiKey();
  const data = await loadQuestionnaireData(supabase, user.id);
  // Desde el aviso «Hay una actualización del método»: si las metas también
  // cambian con las reglas nuevas, se proponen primero (antes y después, con
  // su confirmación); el plan se arma con las metas que queden.
  const recalculation = recalcular
    ? await getTargetRecalculation(user.id)
    : null;
  const targetsCard = recalculation ? (
    <TargetsUpdateCard recalculation={recalculation} />
  ) : null;
  const gate = (phone: boolean, children: ReactNode) => (
    <DietQuestionnaireGate
      answers={data.answers}
      hasRoutine={data.hasRoutine}
      hasDiet={data.hasDiet}
      phone={phone}
      exitHref="/nutricion?vista=plan"
    >
      {children}
    </DietQuestionnaireGate>
  );

  if (await isPhone())
    return gate(
      true,
      <>
        {targetsCard && <div className="m-forms">{targetsCard}</div>}
        <MethodDietGenerator phone aiAvailable={aiAvailable} />
      </>,
    );

  return (
    <>
      <ViewHeader
        title="Plan con el Método AMS"
        description="Un plan de un día con tus objetivos, revisado con la lista de control del método."
        actions={
          <Link href="/nutricion?vista=plan" className="v11-button">
            Volver a mi plan
          </Link>
        }
      />
      {targetsCard}
      <div className="surface-card border-hairline max-w-4xl rounded-2xl px-6 py-6">
        {gate(
          false,
          <MethodDietGenerator phone={false} aiAvailable={aiAvailable} />,
        )}
      </div>
    </>
  );
}
