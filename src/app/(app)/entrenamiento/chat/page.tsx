import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ViewHeader } from "@/components/shared/view-header";
import {
  RoutineChat,
  type ChatFocus,
} from "@/features/training/components/routine-chat";
import { buildPlanSnapshot } from "@/features/training/plan-snapshot";
import { capital, musculo } from "@/features/training/components/training-ui";
import { safeBack } from "@/mobile/screens/training/ask";
import { getRoutineChat } from "@/features/training/routine-chat-actions";
import { isPhone } from "@/lib/device";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Chat de la rutina" };
export const maxDuration = 60;

/**
 * Las preguntas sugeridas de «Preguntar»: sobre un ejercicio de la rutina o
 * sobre la rutina entera. El mensaje lleva el contexto para la IA; el botón,
 * la pregunta corta.
 */
async function focusFor(
  userId: string,
  planId: string,
  exerciseId: string | undefined,
): Promise<ChatFocus | null> {
  const snap = await buildPlanSnapshot(userId, planId);
  if (!snap) return null;
  if (!exerciseId) {
    const n = snap.days.length;
    return {
      title: snap.name,
      questions: [
        {
          label: `¿Por qué ${n} ${n === 1 ? "día" : "días"}?`,
          message: `Sobre mi rutina «${snap.name}»: ¿por qué ${n} ${n === 1 ? "día" : "días"} por semana?`,
        },
        {
          label: "¿Por qué estos ejercicios?",
          message: `Sobre mi rutina «${snap.name}»: ¿por qué estos ejercicios y no otros?`,
        },
        {
          label: "¿Qué músculo va más cargado?",
          message: `Sobre mi rutina «${snap.name}»: ¿qué músculos llevan más series por semana y cuáles menos?`,
        },
        {
          label: "¿Puedo agregar uno más?",
          message: `Sobre mi rutina «${snap.name}»: ¿puedo agregar un ejercicio más? ¿En qué día y de qué músculo?`,
        },
      ],
    };
  }
  for (const d of snap.days) {
    const e = d.exercises.find((x) => x.exerciseId === exerciseId);
    if (!e) continue;
    const day = d.name || `Día ${d.dayIndex + 1}`;
    const where = `${e.exerciseName} (${day})`;
    const sets = e.sets ?? 0;
    const supabase = await createClient();
    const { data: cat } = await supabase
      .from("exercise_catalog")
      .select("primary_muscle")
      .eq("id", exerciseId)
      .maybeSingle();
    const muscle = cat?.primary_muscle
      ? musculo(cat.primary_muscle)
      : "ese músculo";
    return {
      title: `${e.exerciseName} · ${day}`,
      questions: [
        {
          label: `¿Por qué ${sets} ${sets === 1 ? "serie" : "series"}?`,
          message: `Sobre ${where}: ¿por qué ${sets} ${sets === 1 ? "serie" : "series"}?`,
        },
        {
          label: "¿Por qué este ejercicio?",
          message: `¿Por qué ${where} está en mi rutina?`,
        },
        {
          label: "¿Por qué no otro?",
          message: `¿Por qué ${where} y no otro ejercicio para ${muscle}?`,
        },
        {
          label: "¿Puedo agregar uno más?",
          message: `Sobre ${where}: ¿puedo agregar otro ejercicio de ${capital(muscle)} en ${day}?`,
        },
      ],
    };
  }
  return null;
}

/**
 * Chat de una rutina (especificación §8): la activa, o la de `?plan=` cuando
 * llega desde «Preguntar» (con `?ejercicio=` y `?volver=`).
 */
export default async function RoutineChatPage({
  searchParams,
}: {
  searchParams: Promise<{
    recalcular?: string;
    plan?: string;
    ejercicio?: string;
    volver?: string;
  }>;
}) {
  const params = await searchParams;
  const autoRecalculate = params.recalcular === "1";
  const uuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const askedPlan = params.plan && uuid.test(params.plan) ? params.plan : null;
  const askedExercise =
    params.ejercicio && uuid.test(params.ejercicio)
      ? params.ejercicio
      : undefined;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: active } = askedPlan
    ? await supabase
        .from("workout_plans")
        .select("id")
        .eq("id", askedPlan)
        .eq("user_id", user.id)
        .is("deleted_at", null)
        .maybeSingle()
    : await supabase
        .from("workout_plans")
        .select("id")
        .eq("user_id", user.id)
        .eq("active", true)
        .is("deleted_at", null)
        .maybeSingle();
  if (!active) redirect("/entrenamiento");
  const [state, focus] = await Promise.all([
    getRoutineChat({ planId: active.id }),
    askedPlan ? focusFor(user.id, active.id, askedExercise) : null,
  ]);
  const phone = await isPhone();
  const back = safeBack(params.volver, "/entrenamiento");

  if ("error" in state)
    return (
      <div className="mx-auto max-w-xl p-6">
        <p>{state.error}</p>
        <Link href="/entrenamiento">Volver a la rutina</Link>
      </div>
    );

  if (phone)
    return (
      <RoutineChat
        initial={state}
        phone
        autoRecalculate={autoRecalculate}
        focus={focus}
        back={back}
      />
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
          focus={focus}
          back={back}
        />
      </div>
    </>
  );
}
