"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  applyWeeklyAdjustment,
  saveDailyMethodLog,
} from "@/features/method/checkin-actions";
import type { WeeklyCheckin } from "@/features/method/checkin";

const fmt = (n: number, d = 1) =>
  n.toLocaleString("es-ES", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });

const APPLICABLE = new Set([
  "subir_kcal",
  "bajar_kcal",
  "subir_gasto",
  "transicion",
]);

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

  const apply = () =>
    start(async () => {
      const r = await applyWeeklyAdjustment({ rule: a.rule });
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
      {c.appliedRecently ? null : APPLICABLE.has(a.action) ? (
        <button
          type="button"
          className="wk-apply"
          disabled={pending}
          onClick={apply}
        >
          {pending ? "Aplicando…" : "Aplicar el ajuste"}
        </button>
      ) : null}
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
        <button type="submit" className="wk-save" disabled={pending}>
          Guardar
        </button>
      </form>
    </section>
  );
}
