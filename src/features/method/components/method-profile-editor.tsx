"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { saveMethodAnswers } from "@/features/method/profile-actions";
import type { MethodProfile } from "@/features/method/lib/profile";
import {
  missingRequired,
  requiredProgress,
} from "@/features/method/lib/questionnaire";
import { MethodQuestionnaire } from "./method-questionnaire";
import { FormScreen } from "@/mobile/ui/form-screen";

/**
 * Editar las respuestas del método. Se puede guardar a medias (lo que falte
 * se marca), pero sin las obligatorias la app no genera planes (Guía §2).
 */
export function MethodProfileEditor({
  initial,
  phone,
}: {
  initial: MethodProfile;
  phone: boolean;
}) {
  const [value, setValue] = useState<MethodProfile>(initial);
  const [showMissing, setShowMissing] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  const { done, total } = requiredProgress(value);

  const save = () =>
    start(async () => {
      const r = await saveMethodAnswers({
        currentPhase: value.currentPhase,
        phaseSinceMonths: value.phaseSinceMonths,
        justFinishedDeficit: value.justFinishedDeficit,
        macrosTracking: value.macrosTracking,
        weightTrend: value.weightTrend,
        sessionMinutes: value.sessionMinutes,
        equipment: value.equipment,
        injuries: value.injuries ?? "",
        sport: value.sport,
        sportDetail: value.sportDetail,
        stepsCommitment: value.stepsCommitment,
        sleepHours: value.sleepHours,
        stress: value.stress,
        cooking: value.cooking,
        eatingOut: value.eatingOut,
        budget: value.budget,
        eventLabel: value.eventLabel,
        eventDate: value.eventDate,
        medical: value.medical,
      });
      if ("error" in r) {
        toast.error(r.error);
        return;
      }
      if (r.missing > 0) {
        setShowMissing(true);
        toast(`Guardado. Faltan ${r.missing} respuestas para armar tu plan.`);
        return;
      }
      toast.success("Listo. Tus respuestas ya cuentan en tu plan.");
      router.refresh();
    });

  const intro = (
    <p className="mq-hint" style={{ fontSize: 14 }}>
      Con esto la app decide tu fase, tu factor de actividad y cómo armar tu
      dieta y tu rutina, como en una consulta 1 a 1.{" "}
      <strong>
        {done === total
          ? "Todo respondido."
          : `Llevas ${done} de ${total} obligatorias.`}
      </strong>
    </p>
  );

  const button = (
    <button
      type="submit"
      className={phone ? "m-btn m-press" : "mq-save"}
      data-variant="primary"
      data-block=""
      disabled={pending}
    >
      {pending ? "Guardando…" : "Guardar"}
    </button>
  );

  const form = (
    <>
      {intro}
      <MethodQuestionnaire
        value={value}
        onChange={setValue}
        showMissing={showMissing || missingRequired(initial).length === 0}
      />
    </>
  );

  if (phone)
    return (
      <FormScreen
        title="Tu perfil del método"
        back="/configuracion"
        backLabel="Volver a Perfil"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
        footer={button}
      >
        {form}
      </FormScreen>
    );

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      {form}
      <div>{button}</div>
    </form>
  );
}
