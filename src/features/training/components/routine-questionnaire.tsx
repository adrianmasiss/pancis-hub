"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { startRoutineGeneration } from "@/features/training/generate-actions";
import { setRoutineJob } from "@/features/training/generation/job-store";
import { GENERATING_HREF } from "@/features/training/generation/routine-job-watcher";
import { QuestionFlow } from "@/features/method/components/question-flow";
import { confirmMedicalClearance } from "@/features/method/questionnaire-actions";
import type { ProfileAnswers } from "@/features/method/lib/answers";
import type { EquipmentItem, Inventory } from "@/features/method/lib/equipment";
import { NOTES_MAX_LENGTH } from "@/features/method/lib/notes";
import { NOTES_PLACEHOLDER } from "@/features/method/components/method-notes";
import { routineRequestFrom } from "@/features/method/lib/routine-request";
import { clearanceAfter, safetyStatus } from "@/features/method/lib/safety";

export type RoutineQuestionnaireData = {
  answers: ProfileAnswers;
  inventories: Inventory[];
  catalog: EquipmentItem[];
  hasDiet: boolean;
};

/**
 * Crear rutina con IA (§11.2): cuestionario de rutina precargado, resumen
 * «Esto entendí de ti», y después la generación de siempre. Si la persona
 * marcó S3, S4 o S5 y no confirmó su aprobación médica, no se genera (§9.2).
 * El mismo componente sirve en el teléfono y dentro del diálogo de la
 * computadora (`embedded`).
 */
export function RoutineQuestionnaire({
  data,
  aiEnabled,
  savedNotes,
  embedded = false,
  onExit,
  onStarted,
}: {
  data: RoutineQuestionnaireData;
  aiEnabled: boolean;
  savedNotes: string;
  embedded?: boolean;
  /** Salir sin crear (atrás, «Ahora no»). */
  onExit: () => void;
  /** La generación empezó (en la computadora, cierra el diálogo). */
  onStarted?: () => void;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [notes, setNotes] = useState(savedNotes);
  const [blocked, setBlocked] = useState<{
    answers: ProfileAnswers;
    inventories: Inventory[];
  } | null>(null);
  const [pending, start] = useTransition();
  // Si ya se sabe que hace falta la aprobación médica, se dice antes de las
  // preguntas, no al final.
  const [intro, setIntro] = useState(
    () => safetyStatus(data.answers, data.answers.biologicalSex).routineBlocked,
  );

  const generate = (answers: ProfileAnswers, inventories: Inventory[]) =>
    start(async () => {
      const { request } = routineRequestFrom(
        answers,
        inventories,
        data.catalog,
      );
      const result = await startRoutineGeneration({
        ...request,
        notes,
        name: name.trim() || undefined,
      });
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      // Corre en el servidor: la pantalla de avance la muestra y se puede
      // salir de ella sin detenerla.
      setRoutineJob(result.job);
      onStarted?.();
      router.push(GENERATING_HREF);
    });

  if (intro)
    return (
      <div className="qf-flow" data-embedded={embedded ? "" : undefined}>
        <div className="qf-body">
          <div className="qf-step">
            <h2 className="qf-title">Antes de empezar</h2>
            <div className="qf-callout">
              <strong>Esta rutina necesita el visto bueno de tu médico.</strong>
              <span>
                Por lo que nos contaste de tu salud, al final te vamos a pedir
                confirmar que un médico te autorizó a entrenar. Puedes responder
                las preguntas ahora y confirmarlo cuando lo tengas.
              </span>
            </div>
          </div>
        </div>
        <footer className="qf-foot">
          <button type="button" className="qf-btn" onClick={onExit}>
            Ahora no
          </button>
          <button
            type="button"
            className="qf-btn"
            data-variant="primary"
            onClick={() => setIntro(false)}
          >
            Seguir
          </button>
        </footer>
      </div>
    );

  if (blocked)
    return (
      <div className="qf-flow" data-embedded={embedded ? "" : undefined}>
        <div className="qf-body">
          <div className="qf-step">
            <h2 className="qf-title">Antes de crear tu rutina</h2>
            <div className="qf-callout">
              <strong>Necesitamos el visto bueno de tu médico.</strong>
              <span>
                Por lo que nos contaste de tu salud, la app no arma una rutina
                hasta que un médico te confirme que puedes entrenar. Es una
                regla de seguridad del método, no un juicio sobre ti.
              </span>
              <span>
                Si ya tienes esa aprobación, confírmalo y seguimos. Si durante
                un entreno sientes dolor en el pecho, falta de aire o mareo,
                detente y busca atención médica.
              </span>
            </div>
          </div>
        </div>
        <footer className="qf-foot">
          <button
            type="button"
            className="qf-btn"
            disabled={pending}
            onClick={onExit}
          >
            Ahora no
          </button>
          <button
            type="button"
            className="qf-btn"
            data-variant="primary"
            disabled={pending || !aiEnabled}
            onClick={() =>
              start(async () => {
                const r = await confirmMedicalClearance();
                if ("error" in r) {
                  toast.error(r.error);
                  return;
                }
                generate(blocked.answers, blocked.inventories);
              })
            }
          >
            {pending ? "Empezando…" : "Tengo aprobación médica"}
          </button>
        </footer>
      </div>
    );

  return (
    <QuestionFlow
      kind="rutina"
      title="Crear rutina con IA"
      submitLabel={aiEnabled ? "Crear rutina" : "Guardar respuestas"}
      initial={data.answers}
      initialInventories={data.inventories}
      catalog={data.catalog}
      hasOther={data.hasDiet}
      embedded={embedded}
      busy={pending}
      onExit={onExit}
      summaryNote={(a) => {
        const { notice } = routineRequestFrom(a, [], []);
        const s = safetyStatus(a, a.biologicalSex);
        return (
          <>
            {notice && <p className="qf-note">{notice}</p>}
            {s.routineBlocked && (
              <p className="qf-note">
                Por lo que marcaste en «Tu salud», te vamos a pedir confirmar
                que tienes aprobación médica antes de armar la rutina.
              </p>
            )}
            {!aiEnabled && (
              <p className="qf-note">
                La IA no está disponible ahora: tus respuestas se guardan y
                puedes crear la rutina más tarde.
              </p>
            )}
          </>
        );
      }}
      summaryExtra={
        <div className="qf-extra">
          <label className="qf-q">
            <span className="qf-head">
              <span className="qf-label">
                Nombre de la rutina
                <small className="qf-optional"> · opcional</small>
              </span>
            </span>
            <input
              className="qf-input"
              value={name}
              maxLength={80}
              placeholder="Si lo dejas vacío, la IA le pone uno"
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label className="qf-q">
            <span className="qf-head">
              <span className="qf-label">
                ¿Algo más que la IA deba saber?
                <small className="qf-optional"> · opcional</small>
              </span>
              <small className="qf-hint">
                Gustos, horarios, lo que te acomoda. La IA lo adapta al método,
                nunca al revés, y lo recuerda para el copiloto.
              </small>
            </span>
            <textarea
              className="qf-input"
              data-multiline=""
              rows={4}
              maxLength={NOTES_MAX_LENGTH}
              placeholder={NOTES_PLACEHOLDER}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </label>
        </div>
      }
      onSaved={(answers, inventories) => {
        if (!aiEnabled) {
          toast.success("Tus respuestas quedaron guardadas.");
          onExit();
          return;
        }
        // Marcar S3/S4/S5 de nuevo anula la aprobación anterior (igual que
        // en el servidor, que de todos modos vuelve a revisar).
        const effective = {
          ...answers,
          medicalClearanceAt: clearanceAfter(
            data.answers.safety,
            answers.safety ?? {},
            data.answers.medicalClearanceAt,
          ),
        };
        if (safetyStatus(effective, answers.biologicalSex).routineBlocked) {
          setBlocked({ answers, inventories });
          return;
        }
        generate(answers, inventories);
      }}
    />
  );
}
