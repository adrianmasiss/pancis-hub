import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ViewHeader } from "@/components/shared/view-header";
import { RoutineChat } from "@/features/training/components/routine-chat";
import { getRoutineChat } from "@/features/training/routine-chat-actions";
import { isPhone } from "@/lib/device";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Chat de la rutina" };
export const maxDuration = 60;

/** Chat anclado a la rutina activa (especificación §8). */
export default async function RoutineChatPage({
  searchParams,
}: {
  searchParams: Promise<{ recalcular?: string }>;
}) {
  const autoRecalculate = (await searchParams).recalcular === "1";
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: active } = await supabase
    .from("workout_plans")
    .select("id")
    .eq("user_id", user.id)
    .eq("active", true)
    .is("deleted_at", null)
    .maybeSingle();
  if (!active) redirect("/entrenamiento");
  const state = await getRoutineChat({ planId: active.id });
  const phone = await isPhone();

  if ("error" in state)
    return (
      <div className="mx-auto max-w-xl p-6">
        <p>{state.error}</p>
        <Link href="/entrenamiento">Volver a la rutina</Link>
      </div>
    );

  if (phone)
    return (
      <RoutineChat initial={state} phone autoRecalculate={autoRecalculate} />
    );
  return (
    <>
      <ViewHeader
        title="Chat de la rutina"
        description="Pregunta por qué está así o pide cambios. Nada se aplica sin tu confirmación."
        actions={
          <Link href="/entrenamiento" className="v11-button">
            Volver a mi rutina
          </Link>
        }
      />
      <div className="mx-auto w-full max-w-3xl px-2 pb-6">
        <RoutineChat
          initial={state}
          phone={false}
          autoRecalculate={autoRecalculate}
        />
      </div>
    </>
  );
}
