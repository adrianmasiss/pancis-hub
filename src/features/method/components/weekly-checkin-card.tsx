"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  applyWeeklyAdjustment,
  declineDietBreak,
  saveDailyMethodLog,
} from "@/features/method/checkin-actions";
import reglas from "@/features/method/reglas.json";

const PAUSE_WEEKS = Array.from(
  {
    length:
      reglas.valores.pausa_dieta_semanas_max -
      reglas.valores.pausa_dieta_semanas +
      1,
  },
  (_, k) => reglas.valores.pausa_dieta_semanas + k,
);
/** Las reglas que proponen una pausa de dieta: se elige la duración. */
const isPause = (rule: string) => /^AJ-PAUSA-0[123]$/.test(rule);
/** Las que se proponen sin hambre: se pueden posponer con «Ahora no». */
const canDecline = (rule: string) => /^AJ-PAUSA-0[23]$/.test(rule);
import type { WeeklyCheckin } from "@/features/method/checkin";

const fmt = (n: number, d = 1) =>
  n.toLocaleString("es-ES", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });

const n = (x: number) => x.toLocaleString("es-ES");

/** Las escalas 1–5 del check-in (§7.3), con su extremo en palabras. */
const SCALES = [
  { key: "hunger", label: "Hambre", low: "poca", high: "mucha" },
  { key: "stress", label: "Estrés", low: "bajo", high: "alto" },
] as const;

function fecha(isoDate: string) {
  return new Date(`${isoDate}T12:00:00`).toLocaleDateString("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

/**
 * Check-in semanal del Método AMS (Guía §8): lo que dice el motor de ajustes
 * con los datos de la semana, las señales de alarma y el registro del día
 * (pasos, sueño, si cumpliste la comida). Sirve en el teléfono y en la
 * computadora (`.wk-*` toma el color del texto que lo rodea).
 */
export function WeeklyCheckinCard({ checkin: c }: { checkin: WeeklyCheckin }) {
  const a = c.adjustment;
  const i = c.input;
  const router = useRouter();
  const [pending, start] = useTransition();
  const [steps, setSteps] = useState(c.todayLog.steps?.toString() ?? "");
  const [sleep, setSleep] = useState(c.todayLog.sleepHours?.toString() ?? "");
  const [ate, setAte] = useState<boolean | null>(c.todayLog.ateToPlan);
  const [scale, setScale] = useState<{
    hunger: number | null;
    stress: number | null;
  }>({ hunger: c.todayLog.hunger, stress: c.todayLog.stress });
  const p = c.proposal;
  const blocked = p?.kind === "kcal" ? p.blocked : undefined;
  const [weeks, setWeeks] = useState(reglas.valores.pausa_dieta_semanas);

  const apply = () =>
    start(async () => {
      const r = await applyWeeklyAdjustment({
        rule: a.rule,
        ...(isPause(a.rule) ? { weeks } : {}),
      });
      if ("error" in r) toast.error(r.error);
      else toast.success(r.message);
      router.refresh();
    });

  const decline = () =>
    start(async () => {
      const r = await declineDietBreak({ rule: a.rule });
      if ("error" in r) toast.error(r.error);
      else toast.success(r.message);
      router.refresh();
    });

  const saveToday = () =>
    start(async () => {
      const num = (v: string) =>
        v.trim() === "" ? null : Number(v.replace(",", "."));
      const r = await saveDailyMethodLog({
        date: c.todayLog.date,
        steps: num(steps) === null ? null : Math.round(num(steps)!),
        sleepHours: num(sleep),
        ateToPlan: ate,
        hunger: scale.hunger,
        stress: scale.stress,
      });
      if ("error" in r) toast.error(r.error);
      else {
        toast.success("Guardado.");
        router.refresh();
      }
    });

  const facts = [
    i.avgCurrent !== null
      ? `Promedio de peso ${fmt(i.avgCurrent)} kg${a.rateKg !== null ? ` (${a.rateKg >= 0 ? "−" : "+"}${fmt(Math.abs(a.rateKg), 2)} kg)` : ""}`
      : null,
    c.waistChange !== null
      ? `Cintura ${c.waistChange <= 0 ? "−" : "+"}${fmt(Math.abs(c.waistChange))} cm en 3 semanas`
      : null,
    `Pasos ${c.stepsAvg !== null ? c.stepsAvg.toLocaleString("es-ES") : "sin datos"} de ${c.stepsGoal.toLocaleString("es-ES")}`,
    i.sleepAvg !== null ? `Sueño ${fmt(i.sleepAvg)} h` : null,
    i.adherence !== null
      ? `Cumpliste la comida ${Math.round(i.adherence * 100)} % de los días`
      : null,
    c.hungerAvg !== null ? `Hambre ${fmt(c.hungerAvg)} de 5` : null,
    c.stressAvg !== null ? `Estrés ${fmt(c.stressAvg)} de 5` : null,
  ].filter(Boolean);

  return (
    <section className="wk" aria-labelledby="wk-title">
      <p className="wk-eyebrow">
        Check-in semanal · semana {i.weekNumber} · {c.phaseLabel}
      </p>
      {c.appliedRecently ? (
        <>
          <h2 id="wk-title" className="wk-title">
            Ya ajustaste tus {c.appliedRecently.what} esta semana
          </h2>
          <p className="wk-text">
            Dale una semana para ver el efecto. El próximo check-in es el{" "}
            {fecha(c.appliedRecently.nextOn)}.
          </p>
        </>
      ) : (
        <>
          <h2 id="wk-title" className="wk-title">
            {a.title}
          </h2>
          <p className="wk-text">{a.message}</p>
          {a.review && (
            <p className="wk-text">Revisa: {a.review.join(", ")}.</p>
          )}
          {a.hunger && <p className="wk-text">{a.hunger}</p>}
          {p && (
            <dl className="wk-change" aria-label="El cambio que se propone">
              {p.kind === "pasos" ? (
                <div>
                  <dt>Pasos al día</dt>
                  <dd>
                    {n(p.before)} <span aria-hidden="true">→</span>
                    <span className="sr-only">pasa a</span> <b>{n(p.after)}</b>
                  </dd>
                </div>
              ) : (
                (
                  [
                    ["Calorías", "calories", "kcal"],
                    ["Carbohidratos", "carbohydrateG", "g"],
                    ["Grasa", "fatG", "g"],
                  ] as const
                )
                  .filter(([, k]) => p.before[k] !== p.after[k])
                  .map(([label, k, unit]) => (
                    <div key={k}>
                      <dt>{label}</dt>
                      <dd>
                        {n(p.before[k])} <span aria-hidden="true">→</span>
                        <span className="sr-only">pasa a</span>{" "}
                        <b>
                          {n(p.after[k])} {unit}
                        </b>
                      </dd>
                    </div>
                  ))
              )}
            </dl>
          )}
          {blocked && (
            <p className="wk-text wk-blocked" role="note">
              {blocked.text} <small>({blocked.rule})</small>
            </p>
          )}
        </>
      )}
      <ul className="wk-facts">
        {facts.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
      {a.alarms.length > 0 && (
        <ul className="wk-alarms" aria-label="Señales de alarma">
          {a.alarms.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      )}
      {c.appliedRecently || !p || blocked || !isPause(a.rule) ? null : (
        <div
          className="wk-weeks"
          role="radiogroup"
          aria-label="Semanas de la pausa"
        >
          <span className="wk-eyebrow">Semanas en mantenimiento</span>
          <div className="wk-weeks-row">
            {PAUSE_WEEKS.map((w) => (
              <button
                key={w}
                type="button"
                role="radio"
                aria-checked={weeks === w}
                className="wk-chip"
                data-on={weeks === w ? "" : undefined}
                onClick={() => setWeeks(w)}
              >
                {w}
              </button>
            ))}
          </div>
        </div>
      )}
      {c.appliedRecently || !p || blocked ? null : (
        <button
          type="button"
          className="wk-apply"
          disabled={pending}
          onClick={apply}
        >
          {pending ? "Aplicando…" : "Confirmar el cambio"}
        </button>
      )}
      {c.appliedRecently || !p || blocked || !canDecline(a.rule) ? null : (
        <button
          type="button"
          className="wk-decline"
          disabled={pending}
          onClick={decline}
        >
          Ahora no
        </button>
      )}
      {!c.appliedRecently && (
        <p className="wk-rule">Regla {a.rule} del Método AMS</p>
      )}

      <form
        className="wk-today mq"
        onSubmit={(e) => {
          e.preventDefault();
          saveToday();
        }}
      >
        <p className="wk-eyebrow">Hoy</p>
        <div className="wk-today-row">
          <label>
            <span>Pasos</span>
            <input
              className="mq-input"
              inputMode="numeric"
              value={steps}
              onChange={(e) => setSteps(e.target.value.replace(/[^\d]/g, ""))}
              placeholder="10000"
            />
          </label>
          <label>
            <span>Sueño (h)</span>
            <input
              className="mq-input"
              inputMode="decimal"
              value={sleep}
              onChange={(e) => setSleep(e.target.value.replace(/[^\d.,]/g, ""))}
              placeholder="7,5"
            />
          </label>
        </div>
        <div
          className="mq-q"
          role="radiogroup"
          aria-label="¿Cumpliste la comida?"
        >
          <span className="mq-label">¿Cumpliste la comida?</span>
          <div className="mq-chips">
            {[
              [true, "Sí"],
              [false, "No"],
            ].map(([v, l]) => (
              <button
                key={String(v)}
                type="button"
                role="radio"
                aria-checked={ate === v}
                className="mq-chip"
                onClick={() => setAte(ate === v ? null : (v as boolean))}
              >
                {l as string}
              </button>
            ))}
          </div>
        </div>
        {SCALES.map((q) => (
          <div
            key={q.key}
            className="mq-q"
            role="radiogroup"
            aria-label={`${q.label} hoy, de 1 (${q.low}) a 5 (${q.high})`}
          >
            <span className="mq-label">
              {q.label}{" "}
              <small>
                1 {q.low} · 5 {q.high}
              </small>
            </span>
            <div className="mq-chips">
              {[1, 2, 3, 4, 5].map((v) => (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={scale[q.key] === v}
                  className="mq-chip"
                  onClick={() =>
                    setScale((x) => ({
                      ...x,
                      [q.key]: x[q.key] === v ? null : v,
                    }))
                  }
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
        ))}
        <button type="submit" className="wk-save" disabled={pending}>
          Guardar
        </button>
      </form>
    </section>
  );
}
