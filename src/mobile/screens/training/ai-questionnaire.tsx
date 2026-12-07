"use client";

import { useRouter } from "next/navigation";
import {
  RoutineQuestionnaire,
  type RoutineQuestionnaireData,
} from "@/features/training/components/routine-questionnaire";
import { goBack } from "@/mobile/ui/back-button";

/**
 * Crear rutina con IA en el teléfono: el cuestionario de rutina del método
 * (§3, §11.2) a pantalla completa, sin la barra inferior.
 */
export function AiQuestionnaire({
  aiEnabled,
  savedNotes,
  data,
}: {
  aiEnabled: boolean;
  savedNotes: string;
  data: RoutineQuestionnaireData;
}) {
  const router = useRouter();
  return (
    <div className="m-screen" data-m-fullscreen="">
      <RoutineQuestionnaire
        data={data}
        aiEnabled={aiEnabled}
        savedNotes={savedNotes}
        onExit={() => goBack(router, "/entrenamiento?vista=rutinas")}
      />
    </div>
  );
}
