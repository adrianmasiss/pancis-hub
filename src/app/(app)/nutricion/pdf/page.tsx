import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ViewHeader } from "@/components/shared/view-header";
import { PlanPdfChooser } from "@/features/method/components/plan-pdf-chooser";
import { pdfThemeForRequest } from "@/features/method/pdf/request-theme";
import { isPhone } from "@/lib/device";
import { createClient } from "@/lib/supabase/server";
import { FormScreen } from "@/mobile/ui/form-screen";

export const metadata: Metadata = { title: "Exportar PDF" };

const PLAN = "/nutricion?vista=plan";

/** Elegir la plantilla del PDF del plan activo (Guía §5.4.6). */
export default async function PlanPdfPage({
  searchParams,
}: {
  searchParams: Promise<{ fallo?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: active } = await supabase
    .from("diet_templates")
    .select("name")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();
  if (!active) redirect(PLAN);
  const theme = await pdfThemeForRequest();
  const failed = (await searchParams).fallo;
  const chooser = (
    <PlanPdfChooser theme={theme} planName={active.name} failed={failed} />
  );

  if (await isPhone())
    return (
      <FormScreen title="Exportar PDF" back={PLAN} backLabel="Volver al plan">
        {chooser}
      </FormScreen>
    );
  return (
    <>
      <ViewHeader
        title="Exportar PDF"
        description="Tu plan de comidas para imprimir, guardar o mandar."
        actions={
          <Link href={PLAN} className="v11-button">
            Volver a mi plan
          </Link>
        }
      />
      <div className="mx-auto w-full max-w-5xl px-2 py-6">{chooser}</div>
    </>
  );
}
