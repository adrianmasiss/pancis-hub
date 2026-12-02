"use client";

import { useState, useTransition } from "react";
import type { RoutineDefaults } from "@/features/method/lib/routine";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ChoicePills, FormGroup } from "@/components/shared/form-kit";
import { startRoutineGeneration } from "@/features/training/generate-actions";
import { setRoutineJob } from "@/features/training/generation/job-store";
import { GENERATING_HREF } from "@/features/training/generation/routine-job-watcher";
import { GRUPOS_MUSCULARES } from "@/features/training/lib/library-groups";
import {
  EQUIPOS,
  NIVELES,
  type Questionnaire,
} from "@/features/training/lib/routine-generation";
import { LAGGING, SPORTS } from "@/features/method/lib/profile";
import type { NotesAnalysis } from "@/features/method/lib/notes";
import { MethodNotesEditor } from "@/features/method/components/method-notes";
import { AiNotice } from "./ai-notice";
import "./generate-routine.css";

/** El Método AMS no pasa de 4 días de pesas; 2 es la semana complicada. */
const DIAS = ["2", "3", "4"] as const;
const MINUTOS = ["45", "60"] as const;

/** Un grupo de pastillas que se encienden y apagan (selección múltiple). */
function Chips<T extends string>({
  label,
  options,
  value,
  onChange,
  max,
  hideLegend,
}: {
  label: string;
  hideLegend?: boolean;
  options: readonly { id: T; label: string }[];
  value: T[];
  onChange: (next: T[]) => void;
  max?: number;
}) {
  return (
    <fieldset className="generate-chips">
      <legend className={hideLegend ? "sr-only" : undefined}>{label}</legend>
      <div>
        {options.map((o) => {
          const on = value.includes(o.id);
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={on}
              disabled={!on && max !== undefined && value.length >= max}
              onClick={() =>
                onChange(
                  on ? value.filter((v) => v !== o.id) : [...value, o.id],
                )
              }
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/**
 * Cuestionario para que la IA arme una rutina con el Método AMS: días,
 * minutos, nivel, deporte, equipo, lesiones y grupo rezagado deciden la
 * plantilla (R1–R17) y la IA la adapta. Se puede usar aunque haya coach: la
 * rutina queda en «Creadas por IA» y no reemplaza a la activa.
 */
export function GenerateRoutineDialog({
  aiEnabled,
  savedNotes,
  defaults,
}: {
  aiEnabled: boolean;
  /** Lo que el perfil del método ya sabe (equipo, lesiones, minutos…). */
  defaults?: RoutineDefaults;
  /** Las «Notas para la IA» ya guardadas: el último paso parte de ellas. */
  savedNotes: { notes: string; analysis: NotesAnalysis | null };
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState<Questionnaire>({
    goal: "hipertrofia",
    daysPerWeek: 4,
    sessionMinutes:
      defaults?.sessionMinutes && defaults.sessionMinutes <= 45 ? 45 : 60,
    sport: defaults?.sport ?? "ninguno",
    lagging: defaults?.lagging ?? "ninguno",
    level: "intermedio",
    equipment: defaults?.equipment ?? ["gimnasio"],
    limitations: defaults?.limitations ?? "",
    emphasis: [],
    notes: savedNotes.notes,
  });
  const [analysis, setAnalysis] = useState(savedNotes.analysis);

  const generate = () =>
    startTransition(async () => {
      const result = await startRoutineGeneration(q);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      // Corre en el servidor: la pantalla de avance la muestra y se puede
      // salir de ella sin detenerla.
      setRoutineJob(result.job);
      setOpen(false);
      router.push(GENERATING_HREF);
    });

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
      <DialogTrigger asChild>
        <Button variant="outline" disabled={!aiEnabled}>
          <Sparkles className="size-4" aria-hidden="true" />
          Generar con IA
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Generar una rutina con IA</DialogTitle>
          <DialogDescription>
            Cuéntanos cómo entrenas. La rutina queda en «Creadas por IA» y
            puedes editarla o activarla cuando quieras.
          </DialogDescription>
        </DialogHeader>

        <div className="generate-form">
          <FormGroup
            title="Tu semana"
            hint="El método usa 3–4 días de pesas; si te sobra tiempo, va a cardio o deporte"
          >
            <ChoicePills
              label="Días de pesas por semana"
              options={DIAS.map((d) => ({ value: d, label: `${d} días` }))}
              value={String(q.daysPerWeek) as (typeof DIAS)[number]}
              onChange={(d) => setQ({ ...q, daysPerWeek: Number(d) })}
            />
            <ChoicePills
              label="Minutos por sesión"
              options={MINUTOS.map((m) => ({ value: m, label: `${m} min` }))}
              value={String(q.sessionMinutes) as (typeof MINUTOS)[number]}
              onChange={(m) => setQ({ ...q, sessionMinutes: Number(m) })}
            />
            <ChoicePills
              label="Además de pesas"
              options={SPORTS.map((o) => ({ value: o.id, label: o.label }))}
              value={q.sport}
              onChange={(sport) => setQ({ ...q, sport })}
            />
            <ChoicePills
              label="Nivel"
              options={NIVELES.map((n) => ({ value: n.id, label: n.label }))}
              value={q.level}
              onChange={(level) => setQ({ ...q, level })}
            />
          </FormGroup>

          <FormGroup title="Dónde y cómo entrenas">
            <Chips
              label="Equipo disponible"
              options={EQUIPOS}
              value={q.equipment}
              onChange={(equipment) => setQ({ ...q, equipment })}
            />
            <div className="pc-metric">
              <label htmlFor="generate-limitations">
                Lesiones o limitaciones
              </label>
              <textarea
                id="generate-limitations"
                className="pc-textarea"
                rows={2}
                maxLength={300}
                placeholder="Ej.: me duele el hombro derecho al empujar por encima de la cabeza"
                value={q.limitations}
                onChange={(event) =>
                  setQ({ ...q, limitations: event.target.value })
                }
              />
            </div>
          </FormGroup>

          <FormGroup title="¿Algún grupo rezagado?">
            <ChoicePills
              label="Grupo rezagado"
              options={LAGGING.map((o) => ({ value: o.id, label: o.label }))}
              value={q.lagging}
              onChange={(lagging) => setQ({ ...q, lagging })}
            />
          </FormGroup>

          <FormGroup
            collapsible
            defaultOpen={false}
            filled={q.emphasis.length}
            title="Músculos a enfatizar"
            hint="Opcional · hasta 4"
          >
            <Chips
              label="Músculos a enfatizar"
              hideLegend
              options={GRUPOS_MUSCULARES}
              value={q.emphasis}
              onChange={(emphasis) => setQ({ ...q, emphasis })}
              max={4}
            />
          </FormGroup>

          {/* Último paso: lo que la IA debe saber de ti, con tus palabras. Se
              analiza contra el método y se guarda para el copiloto. */}
          <FormGroup
            title="Notas para la IA"
            hint="Opcional · gustos, horarios, lo que te acomoda"
          >
            <label htmlFor="generate-notes" className="sr-only">
              Notas para la IA
            </label>
            <MethodNotesEditor
              id="generate-notes"
              notes={q.notes ?? ""}
              onNotesChange={(notes) => setQ({ ...q, notes })}
              analysis={analysis}
              onAnalysis={setAnalysis}
              aiEnabled={aiEnabled}
            />
          </FormGroup>
        </div>

        {/* El aviso va en el pie fijo: visible siempre, no al final del
            desplazamiento. */}
        <DialogFooter className="flex-col sm:flex-col">
          <AiNotice className="ai-notice-compact" />
          <Button
            type="button"
            className="w-full"
            disabled={pending}
            aria-busy={pending}
            onClick={generate}
          >
            <Sparkles className="size-4" aria-hidden="true" />
            {pending ? "Empezando…" : "Generar rutina"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
