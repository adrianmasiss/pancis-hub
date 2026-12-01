"use client";

import { useMemo, useState, useTransition } from "react";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { completeOnboarding } from "@/features/onboarding/actions";
import { calculateAge } from "@/features/onboarding/lib/nutrition-targets";
import {
  PHASE_LABELS,
  calculateMethodTargets,
} from "@/features/method/lib/targets";
import { StepNavigation } from "@/features/onboarding/components/step-navigation";
import {
  parseCommaList,
  type OnboardingData,
} from "@/features/onboarding/schemas";
import { messages } from "@/i18n/es-419";
import { NOTES_MAX_LENGTH } from "@/features/method/lib/notes";
import { phaseAnswers } from "@/features/method/lib/profile";
import { MethodCalculation } from "@/features/method/components/method-calculation";

const s = messages.onboarding.summary;
const f = messages.onboarding.fields;

const GOAL_LABELS: Record<OnboardingData["primaryGoal"], string> = {
  recomposicion: f.goalRecomposition,
  perdida_grasa: f.goalFatLoss,
  ganancia_muscular: f.goalMuscleGain,
  mantenimiento: f.goalMaintenance,
};

type ConfirmStepProps = {
  data: OnboardingData;
  onBack: () => void;
};

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}

export function ConfirmStep({ data, onBack }: ConfirmStepProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [notes, setNotes] = useState(data.notes ?? "");

  const targets = useMemo(
    () =>
      calculateMethodTargets({
        biologicalSex: data.biologicalSex,
        weightKg: data.weightKg,
        heightCm: data.heightCm,
        ageYears: calculateAge(new Date(`${data.birthDate}T00:00:00`)),
        activityLevel: data.activityLevel,
        dailySteps: data.dailySteps ?? null,
        trainingDaysPerWeek: data.trainingDaysPerWeek,
        primaryGoal: data.primaryGoal,
        bodyFatPercentage: data.bodyFatPercentage ?? null,
        mealsPerDay: data.mealsPerDay,
        answers: phaseAnswers({
          ...data.method,
          macrosTracking: data.tracksMacros ? "si" : "no",
          phaseAnsweredAt: new Date().toISOString(),
          justFinishedDeficit: data.justFinishedDeficit,
          tracksMacros: data.tracksMacros,
        }),
      }),
    [data],
  );

  const preferences = [
    ...parseCommaList(data.allergies),
    ...parseCommaList(data.restrictions),
    ...parseCommaList(data.dislikedFoods),
  ];

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setServerError(null);
    startTransition(async () => {
      const result = await completeOnboarding({ ...data, notes });
      if (result && "error" in result) {
        setServerError(result.error);
      }
    });
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <dl className="space-y-2">
        <SummaryRow label={s.profile} value={data.displayName} />
        <SummaryRow label={s.goal} value={GOAL_LABELS[data.primaryGoal]} />
        <SummaryRow
          label={s.activity}
          value={`${data.trainingDaysPerWeek} d/sem`}
        />
        <SummaryRow
          label={s.nutrition}
          value={preferences.length > 0 ? preferences.join(", ") : s.none}
        />
        <SummaryRow label={s.baseline} value={`${data.weightKg} kg`} />
      </dl>

      {/* Sub-superficie, no otra tarjeta: esto vive dentro de la tarjeta del
          asistente de alta, y apilar `surface-card` sobre `surface-card` es la
          doble caja que el sistema quita. `surface-raised` es justo el escalon
          de tono para un bloque dentro de otro. */}
      <div className="surface-raised p-4">
        <h3 className="mb-1 text-[0.9375rem] font-semibold">{s.targets}</h3>
        {/* La fase la decide el Método AMS; si corrige el objetivo elegido,
            la persona tiene que ver por qué antes de confirmar. */}
        <p className="mb-1 text-sm font-medium">
          {PHASE_LABELS[targets.decision.phase]}
        </p>
        <p className="text-muted-foreground mb-3 text-xs text-balance">
          {targets.decision.reason}
          {targets.decision.notes.length > 0
            ? ` ${targets.decision.notes.join(" ")}`
            : null}
        </p>
        <div>
          <dl className="space-y-2">
            <SummaryRow
              label={s.calories}
              value={`${targets.calories} kcal ${s.perDay}`}
            />
            <SummaryRow label={s.protein} value={`${targets.proteinG} g`} />
            <SummaryRow label={s.carbs} value={`${targets.carbohydrateG} g`} />
            <SummaryRow label={s.fat} value={`${targets.fatG} g`} />
            <SummaryRow
              label={s.fiber}
              value={`${targets.fiberRangeG.min}–${targets.fiberRangeG.max} g`}
            />
            <SummaryRow label={s.water} value={`${targets.waterMl} ml`} />
          </dl>
          <Separator className="my-3" />
          {/*
            NUT-008: el piso de seguridad deja de aplicarse en silencio. Es un
            aviso, no un error: el objetivo es valido, pero el usuario tiene
            que saber que se le subio y por que la guarda es imperfecta.
          */}
          {targets.safetyFloorApplied ? (
            <p className="text-caution mb-2 text-xs text-balance">
              {s.safetyFloorApplied}
            </p>
          ) : null}
          <p className="text-muted-foreground text-xs text-balance">
            {messages.onboarding.estimateNotice}
          </p>
          <MethodCalculation targets={targets} />
        </div>
      </div>

      {/* Último paso: lo que la IA debe saber de ti. Se analiza contra el
          método al terminar y se puede cambiar en Configuración. */}
      <div className="space-y-1.5">
        <label htmlFor="onboarding-notes" className="text-sm font-medium">
          Notas para la IA{" "}
          <span className="text-muted-foreground">(opcional)</span>
        </label>
        <p className="text-muted-foreground text-xs text-balance">
          Tus gustos, horarios y lo que te acomoda. La IA los adapta al Método
          AMS, nunca al revés.
        </p>
        <Textarea
          id="onboarding-notes"
          rows={3}
          maxLength={NOTES_MAX_LENGTH}
          placeholder="Ej.: me gusta desayunar avena, entreno a las 6 a. m., no como cerdo…"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
        />
      </div>

      {serverError ? (
        <p role="alert" className="text-destructive text-sm">
          {serverError}
        </p>
      ) : null}
      <StepNavigation
        confirm
        onBack={onBack}
        submitLabel={messages.onboarding.finish}
        pending={pending}
      />
    </form>
  );
}
