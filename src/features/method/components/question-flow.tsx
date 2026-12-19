"use client";

import {
  useMemo,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import type { ProfileAnswers } from "@/features/method/lib/answers";
import type { EquipmentItem, Inventory } from "@/features/method/lib/equipment";
import { GOALS } from "@/features/method/lib/profile";
import {
  completeness,
  errorOf,
  isAnswered,
  isRequired,
  STEPS,
  stepComplete,
  stepsToWalk,
  summaryFor,
  visibleQuestions,
  warningOf,
  type Question,
  type QuestionnaireKind,
  type QuestionStep,
} from "@/features/method/lib/questionnaire";
import {
  saveQuestionnaire,
  type SaveQuestionnaireInput,
  type SaveQuestionnaireResult,
} from "@/features/method/questionnaire-actions";
import { inventorySummary } from "./inventory-editor";
import { cleanMarks, QuestionField } from "./question-field";

type Stage =
  | { t: "walk"; i: number }
  | { t: "edit"; stepId: string }
  | { t: "summary" }
  | { t: "scope" };

const OTHER: Record<string, string> = {
  rutina: "tu dieta",
  dieta: "tu rutina",
};

/**
 * Un cuestionario del método (§3), una pantalla por paso, pensado para el
 * teléfono con una mano (PRODUCT.md): la acción fija abajo, opciones
 * grandes, y solo se pregunta lo que falta. Si no falta nada, abre directo
 * en el resumen con «¿Algo cambió?» (§3.0); tocar una fila la edita.
 *
 * Guarda con `saveQuestionnaire` y después llama `onSaved` (por ejemplo,
 * para empezar a generar la rutina).
 */
export function QuestionFlow({
  kind,
  initial,
  initialInventories = [],
  catalog = [],
  hasOther = false,
  title,
  submitLabel,
  onExit,
  onSaved,
  summaryExtra,
  summaryNote,
  busy = false,
  embedded = false,
  save = saveQuestionnaire,
  only,
}: {
  kind: QuestionnaireKind;
  initial: ProfileAnswers;
  initialInventories?: Inventory[];
  catalog?: EquipmentItem[];
  /** Ya existe el otro plan: si cambia el objetivo, se pregunta (§3.0). */
  hasOther?: boolean;
  title: string;
  submitLabel: string;
  onExit: () => void;
  onSaved: (
    a: ProfileAnswers,
    inventories: Inventory[],
  ) => void | Promise<void>;
  /** Campos propios del momento (nombre de la rutina, notas). */
  summaryExtra?: ReactNode;
  /** Aviso sobre el resumen (por ejemplo, la seguridad). */
  summaryNote?: (a: ProfileAnswers) => ReactNode;
  busy?: boolean;
  /** Dentro de un diálogo o tarjeta (computadora): alto fijo y scroll propio. */
  embedded?: boolean;
  save?: (input: SaveQuestionnaireInput) => Promise<SaveQuestionnaireResult>;
  /**
   * Un solo paso, guardado aparte (por ejemplo «Dónde y con qué» desde
   * Perfil): sin recorrer el resto del cuestionario.
   */
  only?: {
    stepId: string;
    save: (
      a: ProfileAnswers,
      inventories: Inventory[],
    ) => Promise<{ error: string } | { success: true }>;
  };
}) {
  const [answers, setAnswers] = useState<ProfileAnswers>(initial);
  const [inventories, setInventories] =
    useState<Inventory[]>(initialInventories);
  const [cleared, setCleared] = useState<Set<string>>(new Set());
  const [showMissing, setShowMissing] = useState(false);
  const [pending, start] = useTransition();
  const bodyRef = useRef<HTMLDivElement>(null);

  const ctx = { inventoryLocations: inventories.map((i) => i.location) };
  const [walk] = useState<QuestionStep[]>(() =>
    only
      ? STEPS[kind].filter((s) => s.id === only.stepId)
      : stepsToWalk(kind, initial, {
          inventoryLocations: initialInventories.map((i) => i.location),
        }),
  );
  const nothingMissing = walk.length === 0;
  const [stage, setStage] = useState<Stage>(
    nothingMissing ? { t: "summary" } : { t: "walk", i: 0 },
  );

  const step: QuestionStep | null =
    stage.t === "walk"
      ? walk[stage.i]!
      : stage.t === "edit"
        ? STEPS[kind].find((s) => s.id === stage.stepId)!
        : null;

  const go = (next: Stage) => {
    setShowMissing(false);
    setStage(next);
    bodyRef.current?.scrollTo({ top: 0 });
  };

  const set = (key: Question["key"], value: unknown) => {
    setAnswers((prev) => {
      if (/^s[1-6]$/.test(key)) {
        return { ...prev, safety: { ...prev.safety, [key]: value as boolean } };
      }
      const next = { ...prev } as Record<string, unknown>;
      if (value === undefined) delete next[key];
      else next[key] = value;
      return next as ProfileAnswers;
    });
    setCleared((prev) => {
      const s = new Set(prev);
      if (value === undefined) s.add(key);
      else s.delete(key);
      return s;
    });
  };

  const goalChanged =
    initial.goal !== undefined && answers.goal !== initial.goal;

  const submit = (goalScope?: "ambos" | "solo_este") =>
    start(async () => {
      const payload: ProfileAnswers = {
        ...answers,
        marks: cleanMarks(answers),
      };
      if (!payload.marks) delete payload.marks;
      const r = await save({
        kind,
        answers: payload as SaveQuestionnaireInput["answers"],
        clear: [...cleared],
        inventories:
          kind === "rutina"
            ? inventories.map((i) => ({
                location: i.location,
                preset: i.preset,
                items: i.items,
                maxDumbbellKg: i.maxDumbbellKg ?? null,
                maxKettlebellKg: i.maxKettlebellKg ?? null,
                dumbbellsAdjustable: i.dumbbellsAdjustable ?? null,
              }))
            : undefined,
        goalScope,
        timezone:
          kind === "registro"
            ? Intl.DateTimeFormat().resolvedOptions().timeZone
            : undefined,
      });
      if ("error" in r) {
        toast.error(r.error);
        return;
      }
      await onSaved(payload, inventories);
    });

  const confirm = () => {
    const incomplete = STEPS[kind].find(
      (s) => !s.optional && !stepComplete(s, answers, ctx),
    );
    if (incomplete) {
      go({ t: "edit", stepId: incomplete.id });
      setShowMissing(true);
      return;
    }
    if (goalChanged && hasOther && (kind === "rutina" || kind === "dieta"))
      go({ t: "scope" });
    else submit();
  };

  const next = () => {
    if (!step) return;
    if (!stepComplete(step, answers, ctx)) {
      setShowMissing(true);
      bodyRef.current
        ?.querySelector("[data-missing], .qf-error")
        ?.scrollIntoView({ block: "center", behavior: "smooth" });
      return;
    }
    if (only) {
      start(async () => {
        const r = await only.save(answers, inventories);
        if ("error" in r) {
          toast.error(r.error);
          return;
        }
        await onSaved(answers, inventories);
      });
      return;
    }
    if (stage.t === "edit") return go({ t: "summary" });
    if (stage.t === "walk" && stage.i < walk.length - 1)
      return go({ t: "walk", i: stage.i + 1 });
    go({ t: "summary" });
  };

  const back = () => {
    if (stage.t === "walk")
      return stage.i === 0 ? onExit() : go({ t: "walk", i: stage.i - 1 });
    if (stage.t === "edit" || stage.t === "scope") return go({ t: "summary" });
    // Desde el resumen: al último paso recorrido, o salir.
    return nothingMissing ? onExit() : go({ t: "walk", i: walk.length - 1 });
  };

  const total = walk.length + 1;
  const position = only
    ? null
    : stage.t === "walk"
      ? stage.i + 1
      : stage.t === "edit"
        ? null
        : total;
  const working = pending || busy;

  const rows = useMemo(
    () =>
      summaryFor(kind, answers, {
        ...ctx,
        inventorySummary: inventorySummary(answers.location, inventories),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [kind, answers, inventories],
  );
  const profile = completeness(answers);

  let body: ReactNode;
  let footer: ReactNode;

  if (step) {
    const qs = visibleQuestions(step, answers);
    body = (
      <div className="qf-step" key={step.id}>
        <h2 className="qf-title">{step.title}</h2>
        {step.help && <p className="qf-help">{step.help}</p>}
        <div className="qf-questions">
          {qs.map((q) => (
            <QuestionField
              key={q.key}
              q={q}
              answers={answers}
              set={set}
              ctx={{ catalog, inventories, setInventories }}
              error={isAnswered(q, answers, ctx) ? errorOf(q, answers) : null}
              warning={warningOf(q, answers)}
              showMissing={showMissing}
            />
          ))}
        </div>
      </div>
    );
    const empty = qs.every(
      (q) => !isRequired(q, answers) && !isAnswered(q, answers, ctx),
    );
    footer = (
      <>
        {step.optional && stage.t === "walk" && empty ? (
          <button
            type="button"
            className="qf-btn"
            onClick={() => go(nextOf(stage, walk))}
          >
            Saltar
          </button>
        ) : null}
        <button
          type="button"
          className="qf-btn"
          data-variant="primary"
          disabled={working}
          onClick={next}
        >
          {only
            ? working
              ? "Guardando…"
              : submitLabel
            : stage.t === "edit"
              ? "Listo"
              : "Siguiente"}
        </button>
      </>
    );
  } else if (stage.t === "scope") {
    const goalLabel = GOALS.find((g) => g.id === answers.goal)?.label ?? "";
    body = (
      <div className="qf-step" key="scope">
        <h2 className="qf-title">¿Cambiamos también {OTHER[kind]}?</h2>
        <p className="qf-help">
          Tu objetivo ahora es «{goalLabel}». Es el mismo para la rutina y la
          dieta, salvo que prefieras separarlos.
          {kind === "rutina"
            ? " Si lo aplicas a la dieta, la app te propone recalcular tus calorías con el antes y el después; nada cambia sin tu confirmación."
            : ""}
        </p>
      </div>
    );
    footer = (
      <>
        <button
          type="button"
          className="qf-btn"
          disabled={working}
          onClick={() => submit("solo_este")}
        >
          Solo {kind === "rutina" ? "la rutina" : "la dieta"}
        </button>
        <button
          type="button"
          className="qf-btn"
          data-variant="primary"
          disabled={working}
          onClick={() => submit("ambos")}
        >
          {working ? "Guardando…" : "Las dos"}
        </button>
      </>
    );
  } else {
    body = (
      <div className="qf-step" key="summary">
        <h2 className="qf-title">
          {nothingMissing ? "¿Algo cambió?" : "Esto entendí de ti"}
        </h2>
        <p className="qf-help">
          {nothingMissing
            ? "Esto es lo que ya sabemos. Si todo sigue igual, continúa; si no, toca lo que cambió."
            : "Revísalo antes de seguir. Toca una fila para cambiarla."}
        </p>
        {summaryNote?.(answers)}
        <ul className="qf-summary">
          {rows.map((r) => (
            <li key={r.stepId}>
              <button
                type="button"
                className="qf-summary-row"
                onClick={() => go({ t: "edit", stepId: r.stepId })}
              >
                <span className="qf-summary-text">
                  <span className="qf-summary-title">{r.title}</span>
                  <span className="qf-summary-value">
                    {r.lines.join(" · ")}
                  </span>
                </span>
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        {STEPS[kind]
          .filter((s) => s.optional && !rows.some((r) => r.stepId === s.id))
          .map((s) => (
            <button
              key={s.id}
              type="button"
              className="qf-add"
              onClick={() => go({ t: "edit", stepId: s.id })}
            >
              {s.title} · opcional
            </button>
          ))}
        {summaryExtra}
        {kind !== "registro" && (
          <div className="qf-complete">
            <div className="qf-complete-head">
              <span>Perfil completo</span>
              <span className="qf-complete-pct">{profile.pct} %</span>
            </div>
            <div
              className="qf-bar"
              role="progressbar"
              aria-valuenow={profile.pct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Perfil completo"
            >
              <div style={{ width: `${profile.pct}%` }} />
            </div>
            <small className="qf-hint">
              Opcional. Lo completas cuando quieras en Perfil → Tu perfil del
              método; cada dato afina tus planes.
            </small>
          </div>
        )}
      </div>
    );
    footer = (
      <button
        type="button"
        className="qf-btn"
        data-variant="primary"
        disabled={working}
        aria-busy={working}
        onClick={confirm}
      >
        {working
          ? "Guardando…"
          : nothingMissing
            ? `Todo igual · ${submitLabel}`
            : submitLabel}
      </button>
    );
  }

  return (
    <div className="qf-flow" data-embedded={embedded ? "" : undefined}>
      <header className="qf-bar-top">
        <button
          type="button"
          className="qf-back"
          onClick={back}
          aria-label="Atrás"
          disabled={working}
        >
          <ChevronLeft size={20} aria-hidden="true" />
        </button>
        <div className="qf-top-text">
          <span className="qf-top-title">{title}</span>
          {position !== null && total > 1 ? (
            <span className="qf-top-step">
              {position} de {total}
            </span>
          ) : null}
        </div>
      </header>
      {position !== null && total > 1 ? (
        <div className="qf-progress" aria-hidden="true">
          <div style={{ width: `${(position / total) * 100}%` }} />
        </div>
      ) : null}
      <div className="qf-body" ref={bodyRef}>
        {body}
      </div>
      <footer className="qf-foot">{footer}</footer>
    </div>
  );
}

function nextOf(
  stage: Extract<Stage, { t: "walk" }>,
  walk: QuestionStep[],
): Stage {
  return stage.i < walk.length - 1
    ? { t: "walk", i: stage.i + 1 }
    : { t: "summary" };
}
