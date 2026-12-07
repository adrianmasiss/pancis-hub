"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { ProfileAnswers } from "@/features/method/lib/answers";
import { QuestionFlow } from "./question-flow";

/**
 * Crear dieta (§11.3): primero el cuestionario de dieta precargado con
 * «¿algo cambió?» y «Esto entendí de ti»; después, el generador de siempre.
 * Si la cuenta todavía no tenía objetivos, el guardado calcula la
 * estimación inicial. Si ya tenía, nada cambia solo: el recálculo se
 * propone aparte con el antes y el después.
 */
export function DietQuestionnaireGate({
  answers,
  hasRoutine,
  hasDiet,
  phone,
  exitHref,
  children,
}: {
  answers: ProfileAnswers;
  hasRoutine: boolean;
  hasDiet: boolean;
  phone: boolean;
  exitHref: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const [done, setDone] = useState(false);
  if (done) return <>{children}</>;

  const flow = (
    <QuestionFlow
      kind="dieta"
      title="Crear dieta"
      submitLabel="Seguir"
      initial={answers}
      hasOther={hasRoutine}
      embedded={!phone}
      onExit={() => router.push(exitHref)}
      onSaved={() => {
        if (!hasDiet)
          toast.success("Listo: calculamos tus objetivos con el método.");
        else
          toast(
            "Guardado. Si tu cálculo cambia, te lo proponemos en Perfil con el antes y el después.",
          );
        setDone(true);
        router.refresh();
      }}
      summaryNote={(a) =>
        a.safety?.s6 || a.safety?.s3 ? (
          <p className="qf-note">
            Por lo que marcaste en «Tu salud», el plan no lleva déficit y te
            sugerimos revisarlo con un profesional.
          </p>
        ) : null
      }
    />
  );

  return phone ? (
    <div className="m-screen" data-m-fullscreen="">
      {flow}
    </div>
  ) : (
    flow
  );
}
