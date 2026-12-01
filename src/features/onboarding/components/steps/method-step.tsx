"use client";

import { useState } from "react";
import { MethodQuestionnaire } from "@/features/method/components/method-questionnaire";
import type { MethodProfile } from "@/features/method/lib/profile";
import {
  QUESTION_SECTIONS,
  missingRequired,
} from "@/features/method/lib/questionnaire";
import { StepNavigation } from "@/features/onboarding/components/step-navigation";
import type { OnboardingData } from "@/features/onboarding/schemas";

/** Lo que el paso de objetivo ya preguntó no se repite aquí. */
const ASKED_IN_GOAL = new Set(["justFinishedDeficit", "macrosTracking"]);
const SECTIONS = QUESTION_SECTIONS.map((s) => ({
  ...s,
  questions: s.questions.filter((q) => !ASKED_IN_GOAL.has(q.key)),
}));

/**
 * El cuestionario del Método AMS dentro del alta (Guía §2). Sin las
 * obligatorias no se sigue: son las que deciden la fase y el factor.
 */
export function MethodStep({
  defaultValues,
  onNext,
  onBack,
}: {
  defaultValues: Partial<OnboardingData>;
  onNext: (data: Partial<OnboardingData>) => void;
  onBack: () => void;
}) {
  const [value, setValue] = useState<MethodProfile>(() => ({
    ...defaultValues.method,
    justFinishedDeficit: defaultValues.justFinishedDeficit ?? false,
    macrosTracking: defaultValues.tracksMacros ? "si" : "no",
  }));
  const [showMissing, setShowMissing] = useState(false);

  return (
    <form
      className="space-y-6"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (missingRequired(value).length > 0) {
          setShowMissing(true);
          return;
        }
        onNext({ method: value });
      }}
    >
      <MethodQuestionnaire
        value={value}
        onChange={setValue}
        sections={SECTIONS}
        showMissing={showMissing}
      />
      {showMissing && missingRequired(value).length > 0 ? (
        <p role="alert" className="text-caution text-sm">
          Faltan {missingRequired(value).length} respuestas. Son las que deciden
          tu fase y tus calorías.
        </p>
      ) : null}
      <StepNavigation onBack={onBack} />
    </form>
  );
}
