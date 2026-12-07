"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  RoutineQuestionnaire,
  type RoutineQuestionnaireData,
} from "./routine-questionnaire";

/**
 * Crear rutina con IA en la computadora: el mismo cuestionario de rutina del
 * método que en el teléfono (§3, §11.2), dentro de un diálogo. La rutina
 * queda en «Creadas por IA» y no reemplaza a la activa.
 */
export function GenerateRoutineDialog({
  aiEnabled,
  savedNotes,
  data,
}: {
  aiEnabled: boolean;
  savedNotes: string;
  data: RoutineQuestionnaireData;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Sparkles className="size-4" aria-hidden="true" />
          Generar con IA
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-xl overflow-hidden p-0">
        <DialogTitle className="sr-only">Crear rutina con IA</DialogTitle>
        <DialogDescription className="sr-only">
          Cuestionario de rutina del Método AMS, precargado con lo que ya
          respondiste.
        </DialogDescription>
        {open && (
          <RoutineQuestionnaire
            data={data}
            aiEnabled={aiEnabled}
            savedNotes={savedNotes}
            embedded
            onExit={() => setOpen(false)}
            onStarted={() => setOpen(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
