import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isPhone } from "@/lib/device";
import { ViewHeader } from "@/components/shared/view-header";
import { MethodProfileHub } from "@/features/method/components/method-profile-hub";
import { loadQuestionnaireData } from "@/features/method/questionnaire-data";

export const metadata: Metadata = { title: "Tu perfil del método" };

/** Las respuestas del Método AMS por momento (especificación §3.0 y §6.4). */
export default async function MethodProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ seccion?: string }>;
}) {
  const { seccion } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const data = await loadQuestionnaireData(supabase, user.id);
  const props = {
    answers: data.answers,
    inventories: data.inventories,
    catalog: data.catalog,
    hasDiet: data.hasDiet,
    hasRoutine: data.hasRoutine,
    // Perfil → «Dónde y con qué» abre directo el equipo.
    initialOpen: seccion === "equipo" ? ("equipo" as const) : null,
  };

  if (await isPhone()) return <MethodProfileHub {...props} phone />;

  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-8">
      <ViewHeader
        title="Tu perfil del método"
        meta="Método AMS · especificación §3"
      />
      <div className="surface-card border-hairline rounded-2xl px-2 py-2">
        <MethodProfileHub {...props} phone={false} />
      </div>
    </div>
  );
}
