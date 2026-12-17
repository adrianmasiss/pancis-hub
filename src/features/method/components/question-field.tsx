"use client";

import { Check, Plus, X } from "lucide-react";
import type { ProfileAnswers } from "@/features/method/lib/answers";
import type { EquipmentItem, Inventory } from "@/features/method/lib/equipment";
import { WEEKDAYS } from "@/features/method/lib/profile";
import {
  BODY_FAT_METHOD_LABELS,
  isAnswered,
  isRequired,
  valueOf,
  type Question,
} from "@/features/method/lib/questionnaire";
import type { SafetyKey } from "@/features/method/lib/safety";
import { InventoryEditor } from "./inventory-editor";

export type FieldContext = {
  catalog: EquipmentItem[];
  inventories: Inventory[];
  setInventories: (next: Inventory[]) => void;
};

/**
 * Una pregunta del cuestionario (§3), controlada. Toma el color del texto
 * que la rodea y el acento del tema (`.qf-*` en globals.css): sirve igual en
 * el registro, en el teléfono y en la computadora.
 */
export function QuestionField({
  q,
  answers,
  set,
  ctx,
  error,
  warning,
  showMissing,
}: {
  q: Question;
  answers: ProfileAnswers;
  /** `undefined` borra la respuesta. */
  set: (key: Question["key"], value: unknown) => void;
  ctx: FieldContext;
  error?: string | null;
  warning?: string | null;
  showMissing?: boolean;
}) {
  const id = `qf-${q.key}`;
  const value = valueOf(q, answers);
  const missing =
    showMissing &&
    isRequired(q, answers) &&
    !isAnswered(q, answers, {
      inventoryLocations: ctx.inventories.map((i) => i.location),
    });
  const optional = !isRequired(q, answers) && q.input.type !== "yesno";

  const head = (
    <div className="qf-head">
      <span className="qf-label" id={`${id}-label`}>
        {q.label}
        {optional && <small className="qf-optional"> · opcional</small>}
      </span>
      {q.hint && <small className="qf-hint">{q.hint}</small>}
    </div>
  );
  const foot = (
    <>
      {error ? (
        <small className="qf-error" role="alert">
          {error}
        </small>
      ) : missing ? (
        <small className="qf-error">Falta esta respuesta</small>
      ) : warning ? (
        <small className="qf-warning">{warning}</small>
      ) : null}
    </>
  );

  const input = q.input;
  switch (input.type) {
    case "choice": {
      return (
        <div
          className="qf-q"
          role="radiogroup"
          aria-labelledby={`${id}-label`}
          data-missing={missing ? "" : undefined}
        >
          {head}
          <div className={input.grid ? "qf-grid" : "qf-options"}>
            {input.options.map((o) => {
              const on = value === o.value;
              return (
                <button
                  key={String(o.value)}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  className={input.grid ? "qf-chip" : "qf-option"}
                  onClick={() =>
                    set(q.key, on && optional ? undefined : o.value)
                  }
                >
                  {input.grid ? (
                    o.label
                  ) : (
                    <>
                      <span className="qf-option-text">
                        <span className="qf-option-title">{o.label}</span>
                        {o.sub && (
                          <span className="qf-option-sub">{o.sub}</span>
                        )}
                      </span>
                      <Tick on={on} />
                    </>
                  )}
                </button>
              );
            })}
          </div>
          {foot}
        </div>
      );
    }

    case "multi": {
      const list = Array.isArray(value) ? (value as string[]) : undefined;
      const full = input.max !== undefined && (list?.length ?? 0) >= input.max;
      return (
        <div
          className="qf-q"
          role="group"
          aria-labelledby={`${id}-label`}
          data-missing={missing ? "" : undefined}
        >
          {head}
          <div className="qf-grid" data-wide="">
            {input.none && (
              <button
                type="button"
                aria-pressed={list !== undefined && list.length === 0}
                className="qf-chip"
                data-span=""
                onClick={() => set(q.key, [])}
              >
                {input.none}
              </button>
            )}
            {input.options.map((o) => {
              const v = String(o.value);
              const on = list?.includes(v) ?? false;
              return (
                <button
                  key={v}
                  type="button"
                  aria-pressed={on}
                  className="qf-chip"
                  disabled={!on && full}
                  onClick={() =>
                    set(
                      q.key,
                      on
                        ? (list ?? []).filter((x) => x !== v)
                        : [...(list ?? []), v],
                    )
                  }
                >
                  {o.label}
                </button>
              );
            })}
          </div>
          {input.max && (
            <small className="qf-hint">
              {list?.length ?? 0} de {input.max}
            </small>
          )}
          {foot}
        </div>
      );
    }

    case "number":
      return (
        <label className="qf-q" data-missing={missing ? "" : undefined}>
          {head}
          <span className="qf-input-row">
            <input
              id={id}
              className="qf-input"
              type="number"
              inputMode="decimal"
              min={input.min}
              max={input.max}
              step={input.step ?? 1}
              placeholder={input.placeholder}
              value={typeof value === "number" ? value : ""}
              onChange={(e) => {
                const raw = e.target.value;
                if (raw === "") return set(q.key, undefined);
                const n = Number(raw);
                if (!Number.isNaN(n)) set(q.key, n);
              }}
              onBlur={(e) => {
                const n = Number(e.target.value);
                if (e.target.value !== "" && !Number.isNaN(n))
                  set(q.key, Math.min(input.max, Math.max(input.min, n)));
              }}
            />
            {input.unit && <span className="qf-unit">{input.unit}</span>}
          </span>
          {foot}
        </label>
      );

    case "text":
      return (
        <label className="qf-q" data-missing={missing ? "" : undefined}>
          {head}
          {input.multiline ? (
            <textarea
              id={id}
              className="qf-input"
              data-multiline=""
              rows={3}
              maxLength={input.maxLength}
              placeholder={input.placeholder}
              value={typeof value === "string" ? value : ""}
              onChange={(e) => set(q.key, e.target.value)}
            />
          ) : (
            <input
              id={id}
              className="qf-input"
              type="text"
              maxLength={input.maxLength}
              placeholder={input.placeholder}
              value={typeof value === "string" ? value : ""}
              onChange={(e) => set(q.key, e.target.value)}
            />
          )}
          {foot}
        </label>
      );

    case "date":
      return (
        <label className="qf-q" data-missing={missing ? "" : undefined}>
          {head}
          <input
            id={id}
            className="qf-input"
            type="date"
            value={typeof value === "string" ? value : ""}
            onChange={(e) => set(q.key, e.target.value || undefined)}
          />
          {foot}
        </label>
      );

    case "days": {
      const key = q.key as "trainingDays" | "sportWeekdays";
      const days = answers[key] ?? [];
      const need =
        key === "trainingDays" ? answers.trainingDaysPerWeek : undefined;
      return (
        <div
          className="qf-q"
          role="group"
          aria-labelledby={`${id}-label`}
          data-missing={missing ? "" : undefined}
        >
          {head}
          <div className="qf-days">
            {WEEKDAYS.map((d) => {
              const on = days.includes(d.id);
              return (
                <button
                  key={d.id}
                  type="button"
                  aria-pressed={on}
                  aria-label={d.label}
                  className="qf-day"
                  onClick={() =>
                    set(
                      key,
                      on
                        ? days.filter((x) => x !== d.id)
                        : WEEKDAYS.map((w) => w.id).filter(
                            (w) => w === d.id || days.includes(w),
                          ),
                    )
                  }
                >
                  {d.short}
                </button>
              );
            })}
          </div>
          {need ? (
            <small className="qf-hint">
              {days.length} elegidos · necesitas al menos {need}
            </small>
          ) : null}
          {foot}
        </div>
      );
    }

    case "schedule": {
      const s = answers.schedule ?? {};
      const row = (k: "wake" | "train" | "sleep", label: string) => (
        <label className="qf-time">
          <span>{label}</span>
          <input
            className="qf-input"
            type="time"
            value={s[k] ?? ""}
            onChange={(e) =>
              set("schedule", { ...s, [k]: e.target.value || undefined })
            }
          />
        </label>
      );
      return (
        <div
          className="qf-q"
          role="group"
          aria-labelledby={`${id}-label`}
          data-missing={missing ? "" : undefined}
        >
          {head}
          <div className="qf-times">
            {row("wake", "Te levantas")}
            {row("train", "Entrenas")}
            {row("sleep", "Te acuestas")}
          </div>
          {foot}
        </div>
      );
    }

    case "yesno": {
      const v = answers.safety?.[q.key as SafetyKey];
      return (
        <div
          className="qf-yesno"
          role="radiogroup"
          aria-labelledby={`${id}-label`}
          data-missing={missing ? "" : undefined}
        >
          {head}
          <div className="qf-seg">
            {[
              { v: false, label: "No" },
              { v: true, label: "Sí" },
            ].map((o) => (
              <button
                key={o.label}
                type="button"
                role="radio"
                aria-checked={v === o.v}
                className="qf-seg-btn"
                onClick={() => set(q.key, o.v)}
              >
                {o.label}
              </button>
            ))}
          </div>
          {foot}
        </div>
      );
    }

    case "bodyfat": {
      const mode =
        answers.bodyFatUnknown && answers.bodyFatPct === undefined
          ? "no_se"
          : answers.bodyFatSource === "inbody"
            ? "inbody"
            : answers.bodyFatPct !== undefined || answers.bodyFatSource
              ? "manual"
              : null;
      return (
        <div
          className="qf-q"
          role="group"
          aria-labelledby={`${id}-label`}
          data-missing={missing ? "" : undefined}
        >
          {head}
          <div className="qf-seg" role="radiogroup">
            {(
              [
                ["manual", "Lo sé"],
                ["inbody", "De un InBody"],
                ["no_se", "No sé"],
              ] as const
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={mode === m}
                className="qf-seg-btn"
                onClick={() => {
                  if (m === "no_se") {
                    set("bodyFatPct", undefined);
                    set("bodyFatSource", undefined);
                    set("bodyFatMethod", undefined);
                    set("bodyFatUnknown", true);
                  } else {
                    set("bodyFatUnknown", false);
                    set("bodyFatSource", m);
                    // InBody es bioimpedancia; «Lo sé» pregunta de dónde sale.
                    set(
                      "bodyFatMethod",
                      m === "inbody"
                        ? "bia"
                        : answers.bodyFatMethod === "bia" &&
                            answers.bodyFatSource === "inbody"
                          ? undefined
                          : answers.bodyFatMethod,
                    );
                  }
                }}
              >
                {label}
              </button>
            ))}
          </div>
          {mode === "manual" || mode === "inbody" ? (
            <span className="qf-input-row">
              <input
                className="qf-input"
                type="number"
                inputMode="decimal"
                aria-label="% de grasa"
                min={3}
                max={60}
                step={0.1}
                value={answers.bodyFatPct ?? ""}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  set(
                    "bodyFatPct",
                    e.target.value === "" || Number.isNaN(n) ? undefined : n,
                  );
                }}
              />
              <span className="qf-unit">%</span>
            </span>
          ) : null}
          {mode === "manual" && (
            <div
              className="qf-grid"
              role="radiogroup"
              aria-label="¿De dónde sale?"
            >
              {(
                Object.entries(BODY_FAT_METHOD_LABELS) as [
                  keyof typeof BODY_FAT_METHOD_LABELS,
                  string,
                ][]
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={answers.bodyFatMethod === k}
                  className="qf-chip"
                  onClick={() => set("bodyFatMethod", k)}
                >
                  {k === "otro"
                    ? "Otro o a ojo"
                    : label[0]!.toUpperCase() + label.slice(1)}
                </button>
              ))}
            </div>
          )}
          {mode === "manual" && answers.bodyFatMethod !== "dexa" && (
            <small className="qf-hint">
              Salvo DEXA, el % es una estimación: cerca de un umbral se elige la
              fase más prudente.
            </small>
          )}
          {mode === "inbody" && (
            <small className="qf-hint">
              El informe completo lo puedes subir después en Progreso.
            </small>
          )}
          {mode === "no_se" && (
            <small className="qf-hint">
              Se estima con tu cintura y cuello (en la dieta) y queda marcado
              como aproximado.
            </small>
          )}
          {foot}
        </div>
      );
    }

    case "marks": {
      const marks = answers.marks ?? [];
      const update = (i: number, patch: Partial<(typeof marks)[number]>) =>
        set(
          "marks",
          marks.map((m, j) => (j === i ? { ...m, ...patch } : m)),
        );
      return (
        <div className="qf-q" role="group" aria-labelledby={`${id}-label`}>
          {head}
          {marks.map((m, i) => (
            <div key={i} className="qf-mark">
              <input
                className="qf-input"
                aria-label="Ejercicio"
                placeholder="Ejercicio"
                maxLength={60}
                value={m.exercise}
                onChange={(e) => update(i, { exercise: e.target.value })}
              />
              <span className="qf-input-row">
                <input
                  className="qf-input"
                  type="number"
                  inputMode="decimal"
                  aria-label="Peso en kg"
                  min={0}
                  max={500}
                  step={0.5}
                  value={Number.isFinite(m.kg) ? m.kg : ""}
                  onChange={(e) => update(i, { kg: Number(e.target.value) })}
                />
                <span className="qf-unit">kg ×</span>
                <input
                  className="qf-input"
                  type="number"
                  inputMode="numeric"
                  aria-label="Repeticiones"
                  min={1}
                  max={50}
                  value={Number.isFinite(m.reps) ? m.reps : ""}
                  onChange={(e) => update(i, { reps: Number(e.target.value) })}
                />
                <button
                  type="button"
                  className="qf-icon-btn"
                  aria-label="Quitar marca"
                  onClick={() =>
                    set(
                      "marks",
                      marks.length > 1
                        ? marks.filter((_, j) => j !== i)
                        : undefined,
                    )
                  }
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </span>
            </div>
          ))}
          {marks.length < 3 && (
            <button
              type="button"
              className="qf-add"
              onClick={() =>
                set("marks", [...marks, { exercise: "", kg: NaN, reps: NaN }])
              }
            >
              <Plus size={16} aria-hidden="true" />
              Agregar marca
            </button>
          )}
          {foot}
        </div>
      );
    }

    case "inventory":
      return (
        <div className="qf-q" role="group" aria-labelledby={`${id}-label`}>
          {head}
          <InventoryEditor
            location={answers.location}
            catalog={ctx.catalog}
            inventories={ctx.inventories}
            onChange={ctx.setInventories}
          />
          {foot}
        </div>
      );
  }
}

function Tick({ on }: { on: boolean }) {
  return (
    <span className="qf-tick" aria-hidden="true">
      {on && <Check size={14} strokeWidth={3} />}
    </span>
  );
}

/** Las marcas a medio escribir no se guardan. */
export function cleanMarks(a: ProfileAnswers): ProfileAnswers["marks"] {
  const ok = (a.marks ?? []).filter(
    (m) =>
      m.exercise.trim() &&
      Number.isFinite(m.kg) &&
      Number.isInteger(m.reps) &&
      m.reps >= 1,
  );
  return ok.length ? ok : undefined;
}
