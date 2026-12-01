import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ViewHeader } from "@/components/shared/view-header";
import { PlanChat } from "@/features/method/components/plan-chat";
import { getPlanChat } from "@/features/method/plan-chat-actions";
import { isPhone } from "@/lib/device";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Chat del plan" };
export const maxDuration = 60;

/** Chat anclado a la dieta activa (Guía §16). `?revisar=1` tras importar. */
export default async function PlanChatPage({
  searchParams,
}: {
  searchParams: Promise<{ revisar?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: active } = await supabase
    .from("diet_templates")
    .select("id")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();
  if (!active) redirect("/nutricion?vista=plan");
  const state = await getPlanChat({ templateId: active.id });
  const coachReview = (await searchParams).revisar === "1";
  const phone = await isPhone();

  if ("error" in state)
    return (
      <div className="mx-auto max-w-xl p-6">
        <p>{state.error}</p>
        <Link href="/nutricion?vista=plan">Volver al plan</Link>
      </div>
    );

  if (phone)
    return <PlanChat initial={state} phone coachReview={coachReview} />;
  return (
    <>
      <ViewHeader
        title="Chat del plan"
        description="Pregunta por qué está así o pide cambios. Nada se aplica sin tu confirmación."
        actions={
          <Link href="/nutricion?vista=plan" className="v11-button">
            Volver a mi plan
          </Link>
        }
      />
      <div className="mx-auto w-full max-w-3xl px-2 pb-6">
        <PlanChat initial={state} phone={false} coachReview={coachReview} />
      </div>
    </>
  );
}
