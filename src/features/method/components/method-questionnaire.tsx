"use client";

import type { MethodProfile } from "@/features/method/lib/profile";
import {
  MEDICAL_ITEMS,
  QUESTION_SECTIONS,
  type Question,
  type QuestionSection,
} from "@/features/method/lib/questionnaire";

/**
 * Las preguntas del Método AMS (Guía §2), controladas: quien lo usa guarda.
 * Sirve en el onboarding, en el teléfono y en la computadora; los estilos
 * (`.mq-*`, globals.css) toman el color del texto que los rodea.
 */
export function MethodQuestionnaire({
  value,
  onChange,
  sections = QUESTION_SECTIONS,
  showMissing = false,
}: {
  value: MethodProfile;
  onChange: (next: MethodProfile) => void;
  sections?: QuestionSection[];
  /** Marca las obligatorias sin responder (después de intentar guardar). */
  showMissing?: boolean;
}) {
  const set = (key: keyof MethodProfile, v: unknown) =>
    onChange({ ...value, [key]: v });

  return (
    <div className="mq">
      {sections.map((s) => {
        const visible = s.questions.filter((q) => !q.when || q.when(value));
        if (visible.length === 0) return null;
        return (
          <section
            key={s.id}
            className="mq-section"
            aria-labelledby={`mq-${s.id}`}
          >
            <h3 id={`mq-${s.id}`} className="mq-section-title">
              {s.title}
            </h3>
            {visible.map((q) => (
              <QuestionView
                key={q.key}
                q={q}
                value={value}
                set={set}
                missing={
                  showMissing &&
                  Boolean(q.required) &&
                  (value[q.key] === undefined || value[q.key] === "")
                }
              />
            ))}
          </section>
        );
      })}
    </div>
  );
}

function QuestionView({
  q,
  value,
  set,
  missing,
}: {
  q: Question;
  value: MethodProfile;
  set: (key: keyof MethodProfile, v: unknown) => void;
  missing: boolean;
}) {
  const id = `mq-q-${q.key}`;
  const head = (
    <>
      <span className="mq-label" id={`${id}-label`}>
        {q.label}
        {!q.required && q.kind !== "medical" && (
          <small className="mq-optional"> · opcional</small>
        )}
      </span>
      {q.hint && <small className="mq-hint">{q.hint}</small>}
    </>
  );

  if (q.kind === "choice") {
    const current = value[q.key];
    return (
      <div
        className="mq-q"
        role="radiogroup"
        aria-labelledby={`${id}-label`}
        data-missing={missing ? "" : undefined}
      >
        {head}
        <div className="mq-chips">
          {q.options.map((o) => (
            <button
              key={String(o.value)}
              type="button"
              role="radio"
              aria-checked={current === o.value}
              className="mq-chip"
              onClick={() =>
                set(
                  q.key,
                  current === o.value && !q.required ? undefined : o.value,
                )
              }
            >
              {o.label}
            </button>
          ))}
        </div>
        {missing && <small className="mq-error">Falta esta respuesta</small>}
      </div>
    );
  }

  if (q.kind === "medical") {
    const m = value.medical ?? {};
    return (
      <div className="mq-q" role="group" aria-labelledby={`${id}-label`}>
        {head}
        <div className="mq-checks">
          {MEDICAL_ITEMS.map((it) => (
            <label key={it.key} className="mq-check">
              <input
                type="checkbox"
                checked={Boolean(m[it.key])}
                onChange={(e) =>
                  set("medical", { ...m, [it.key]: e.target.checked })
                }
              />
              <span>{it.label}</span>
            </label>
          ))}
        </div>
      </div>
    );
  }

  if (q.kind === "number") {
    const v = value[q.key];
    return (
      <label className="mq-q" data-missing={missing ? "" : undefined}>
        {head}
        <span className="mq-input-row">
          <input
            id={id}
            className="mq-input"
            type="number"
            inputMode="decimal"
            min={q.min}
            max={q.max}
            step={q.step ?? 1}
            value={typeof v === "number" ? v : ""}
            onChange={(e) => {
              const n =
                e.target.value === "" ? undefined : Number(e.target.value);
              set(
                q.key,
                n === undefined || Number.isNaN(n)
                  ? undefined
                  : Math.min(q.max, Math.max(q.min, n)),
              );
            }}
          />
          {q.unit && <span className="mq-unit">{q.unit}</span>}
        </span>
        {missing && <small className="mq-error">Falta esta respuesta</small>}
      </label>
    );
  }

  if (q.kind === "date") {
    const v = value[q.key];
    return (
      <label className="mq-q">
        {head}
        <input
          id={id}
          className="mq-input"
          type="date"
          value={typeof v === "string" ? v : ""}
          onChange={(e) => set(q.key, e.target.value || undefined)}
        />
      </label>
    );
  }

  const v = value[q.key];
  return (
    <label className="mq-q">
      {head}
      <input
        id={id}
        className="mq-input"
        type="text"
        maxLength={q.maxLength}
        placeholder={q.placeholder}
        value={typeof v === "string" ? v : ""}
        onChange={(e) => set(q.key, e.target.value)}
      />
    </label>
  );
}
