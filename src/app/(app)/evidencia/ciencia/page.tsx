import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { redirect } from "next/navigation";
import { isPhone } from "@/lib/device";
import { createClient } from "@/lib/supabase/server";
import { BackButton } from "@/mobile/ui/back-button";
import { ViewHeader } from "@/components/shared/view-header";
import { ScienceExplorer } from "@/features/evidence/components/science-explorer";
import { getScienceLibrary } from "@/features/evidence/science-library";
import { MethodCredits } from "@/features/method/components/method-credits";

export const metadata: Metadata = { title: "Base científica" };

/**
 * Base científica (especificación §10): fichas por tema y el Método AMS
 * frente a la ciencia, con filtro por veredicto. Es el mismo documento que
 * consulta el copiloto.
 */
export default async function SciencePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [library, phone] = await Promise.all([getScienceLibrary(), isPhone()]);

  if (phone)
    return (
      <div className="m-screen" data-m-fullscreen="">
        <header className="m-step-head">
          <BackButton fallback="/evidencia" label="Volver a Evidencia" />
          <span style={{ fontSize: 15, fontWeight: 700 }}>Base científica</span>
        </header>
        <div className="m-stack" style={{ gap: 20, padding: "0 16px 32px" }}>
          <ScienceExplorer library={library} phone />
          <MethodCredits phone />
        </div>
      </div>
    );

  return (
    <div className="mx-auto flex w-full max-w-[860px] flex-col gap-8">
      <Link
        href="/evidencia"
        className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-[13px]"
      >
        <ChevronLeft size={14} aria-hidden="true" />
        Evidencia
      </Link>
      <ViewHeader
        title="Base científica"
        description="Lo que dice la evidencia por tema, con su nivel, y cómo queda cada regla del método frente a ella."
      />
      <ScienceExplorer library={library} phone={false} />
      <MethodCredits phone={false} />
    </div>
  );
}
