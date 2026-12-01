"use client";

import { useState, useTransition } from "react";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Section } from "@/components/shared/section";
import { saveMethodNotes } from "@/features/method/notes-actions";
import {
  NOTE_FIT,
  NOTES_MAX_LENGTH,
  cleanNotes,
  type NotesAnalysis,
} from "@/features/method/lib/notes";
import "./method-notes.css";

export const NOTES_PLACEHOLDER =
  "Ej.: me gusta desayunar avena, no como cerdo, entreno a las 6 a. m., juego fútbol los sábados, me cuesta comer mucho de noche…";

/** Cómo aplica el método cada nota, con la sección que lo respalda. */
export function NotesInsights({ analysis }: { analysis: NotesAnalysis }) {
  if (!analysis.items.length)
    return (
      <p className="text-muted-foreground text-sm">
        No encontramos nada en tus notas que cambie tu plan.
      </p>
    );
  return (
    <ul className="notes-insights" aria-label="Cómo aplica el método tus notas">
      {analysis.items.map((item, i) => (
        <li key={i} className="notes-insight">
          <div className="notes-insight-head">
            <span className="notes-insight-note">{item.nota}</span>
            <span className="notes-fit" data-fit={item.encaje}>
              {NOTE_FIT.find((f) => f.id === item.encaje)?.label}
            </span>
          </div>
          <p className="notes-insight-text">{item.aplicacion}</p>
          {item.fuentes.length ? (
            <p className="notes-insight-source">
              Método AMS — {item.fuentes.join(" · ")}
            </p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

/**
 * Editor controlado: el texto vive en quien lo usa (el cuestionario lo manda
 * con la rutina). «Ver cómo lo aplica» guarda y analiza en el momento.
 */
export function MethodNotesEditor({
  id,
  notes,
  onNotesChange,
  analysis,
  onAnalysis,
  aiEnabled,
}: {
  id: string;
  notes: string;
  onNotesChange: (notes: string) => void;
  analysis: NotesAnalysis | null;
  onAnalysis: (analysis: NotesAnalysis | null) => void;
  aiEnabled: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const fresh = analysis !== null && analysis.forNotes === cleanNotes(notes);

  const analyze = () =>
    startTransition(async () => {
      const result = await saveMethodNotes(notes);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      onAnalysis(result.analysis);
      if (result.notes && !result.analysis)
        toast.error(
          "Guardamos tus notas, pero la IA no pudo analizarlas ahora. Las usará igual.",
        );
    });

  return (
    <div className="notes-editor">
      <textarea
        id={id}
        className="pc-textarea"
        rows={4}
        maxLength={NOTES_MAX_LENGTH}
        placeholder={NOTES_PLACEHOLDER}
        value={notes}
        onChange={(event) => onNotesChange(event.target.value)}
      />
      <div className="notes-editor-foot">
        <span>
          {fresh
            ? "Así las aplica el método:"
            : "La IA las adapta al método, nunca al revés."}
        </span>
        {aiEnabled && cleanNotes(notes) && !fresh ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pending}
            aria-busy={pending}
            onClick={analyze}
          >
            <Sparkles className="size-4" aria-hidden="true" />
            {pending ? "Analizando…" : "Ver cómo lo aplica"}
          </Button>
        ) : null}
      </div>
      {fresh ? <NotesInsights analysis={analysis} /> : null}
    </div>
  );
}

/** Tarjeta de Configuración: las notas se editan cuando sea. */
export function MethodNotesCard({
  initialNotes,
  initialAnalysis,
  aiEnabled,
}: {
  initialNotes: string;
  initialAnalysis: NotesAnalysis | null;
  aiEnabled: boolean;
}) {
  const [notes, setNotes] = useState(initialNotes);
  const [analysis, setAnalysis] = useState(initialAnalysis);
  const [saving, startSaving] = useTransition();
  const changed = cleanNotes(notes) !== cleanNotes(initialNotes);

  return (
    <Section
      title="Notas para la IA"
      description="Tus gustos, horarios y lo que debe saber de ti. El copiloto y las rutinas las adaptan al Método AMS."
      action={
        // Con IA se guarda al analizar; sin IA, o al borrarlas, con este botón.
        changed && (!aiEnabled || !cleanNotes(notes)) ? (
          <Button
            size="sm"
            disabled={saving}
            onClick={() =>
              startSaving(async () => {
                const result = await saveMethodNotes(notes);
                if ("error" in result) toast.error(result.error);
                else toast.success("Notas guardadas.");
              })
            }
          >
            Guardar
          </Button>
        ) : undefined
      }
    >
      <label htmlFor="method-notes" className="sr-only">
        Notas para la IA
      </label>
      <MethodNotesEditor
        id="method-notes"
        notes={notes}
        onNotesChange={setNotes}
        analysis={analysis}
        onAnalysis={setAnalysis}
        aiEnabled={aiEnabled}
      />
    </Section>
  );
}
