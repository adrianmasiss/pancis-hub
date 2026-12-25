"use client";

import { useState, useTransition } from "react";
import { ChevronDown, Flame, HeartPulse, Plus } from "lucide-react";
import { toast } from "sonner";
import {
  deleteCardio,
  logCardio,
  restoreCardio,
} from "@/features/cardio/actions";
import type { CardioWeek } from "@/features/cardio/queries";
import {
  ACTIVIDADES,
  actividad,
  INTENSIDAD,
  INTENSIDADES,
  kcalDe,
  META_SEMANAL,
  nivelDe,
  rankingDeGasto,
  type Intensidad,
} from "@/features/cardio/lib/met";
import { triggerHaptic } from "@/lib/haptics";
import { Segmented, Stepper } from "@/mobile/ui/controls";
import { Sheet } from "@/mobile/ui/sheet";
import { SwipeRow } from "@/mobile/ui/swipe-row";

const DIA = new Intl.DateTimeFormat("es", {
  weekday: "short",
  timeZone: "UTC",
});
const diaCorto = (iso: string) =>
  DIA.format(new Date(`${iso}T00:00:00Z`)).replace(".", "");

/**
 * Cardio de la semana, aparte de la rutina de pesas: cuántas sesiones van
 * contra las 2–3 que pide el método, minutos y kcal estimadas. «Registrar»
 * abre la hoja con actividad, minutos e intensidad y el cálculo en vivo.
 */
export function CardioCard({
  week,
  today,
}: {
  week: CardioWeek;
  today: string;
}) {
  const [open, setOpen] = useState(false);
  const [, startTransition] = useTransition();
  const n = week.sessions.length;
  const meta =
    n >= META_SEMANAL.min
      ? n > META_SEMANAL.max
        ? "Más de lo que pide el método: cuida la fatiga"
        : "Meta de la semana cumplida"
      : `Te ${META_SEMANAL.min - n === 1 ? "falta 1 sesión" : `faltan ${META_SEMANAL.min - n} sesiones`} para la meta`;

  const borrar = (id: string) =>
    startTransition(async () => {
      const r = await deleteCardio({ id });
      if ("error" in r) {
        toast.error(r.error);
        return;
      }
      toast("Cardio borrado", {
        action: {
          label: "Deshacer",
          onClick: () => void restoreCardio({ id }),
        },
      });
    });

  return (
    <section className="m-card" aria-labelledby="m-cardio-title">
      <div className="m-row" style={{ justifyContent: "space-between" }}>
        <div>
          <div className="m-eyebrow" data-tone="accent">
            Cardio · esta semana
          </div>
          <h2 id="m-cardio-title" className="m-card-title">
            {n} de {META_SEMANAL.min}–{META_SEMANAL.max} sesiones
          </h2>
        </div>
        <HeartPulse size={26} strokeWidth={1.8} aria-hidden="true" />
      </div>
      <p className="m-sub">
        {meta}
        {n > 0 && ` · ${week.minutes} min · ~${Math.round(week.kcal)} kcal`}
      </p>

      {n > 0 && (
        <ul className="m-stack" style={{ gap: 6 }}>
          {week.sessions.map((s) => (
            <SwipeRow
              key={s.id}
              className="m-list-row"
              deleteLabel={`Borrar ${actividad(s.activity)?.label ?? "cardio"}`}
              onDelete={() => borrar(s.id)}
            >
              <span className="m-list-row-main">
                <span className="m-list-row-title">
                  {actividad(s.activity)?.label ?? s.activity}
                </span>
                <span className="m-list-row-sub">
                  {diaCorto(s.performedOn)} · {s.minutes} min ·{" "}
                  {INTENSIDAD[s.intensity].label.toLowerCase()}
                </span>
              </span>
              <span className="m-list-row-trail m-num">
                {Math.round(s.kcal)} kcal
              </span>
            </SwipeRow>
          ))}
        </ul>
      )}

      <button
        type="button"
        className="m-btn m-press"
        data-block=""
        onClick={() => setOpen(true)}
      >
        <Plus size={18} aria-hidden="true" />
        Registrar cardio
      </button>

      {open && (
        <CardioSheet week={week} today={today} onClose={() => setOpen(false)} />
      )}
    </section>
  );
}

function CardioSheet({
  week,
  today,
  onClose,
}: {
  week: CardioWeek;
  today: string;
  onClose: () => void;
}) {
  const [activityId, setActivityId] = useState(ACTIVIDADES[0]!.id);
  const [intensity, setIntensity] = useState<Intensidad>("suave");
  const [minutes, setMinutes] = useState(30);
  const [rankOpen, setRankOpen] = useState(false);
  const [saving, startSaving] = useTransition();

  const a = actividad(activityId)!;
  const [usada, nivel] = nivelDe(a, intensity);
  const kcal = kcalDe(nivel.met, week.weightKg, minutes);
  const disponibles = INTENSIDADES.filter((i) => a.niveles[i]);
  const ranking = rankingDeGasto(week.weightKg, { intensidad: usada, minutes });

  const guardar = () =>
    startSaving(async () => {
      const r = await logCardio({
        performedOn: today,
        activity: activityId,
        intensity: usada,
        minutes,
      });
      if ("error" in r) {
        toast.error(r.error);
        return;
      }
      triggerHaptic("success");
      toast.success(`Cardio guardado · ~${r.kcal} kcal`);
      onClose();
    });

  return (
    <Sheet
      open
      onOpenChange={(o) => !o && onClose()}
      title="Registrar cardio"
      description="Va aparte de tu rutina de pesas. El método suma 2–3 sesiones por semana en lo que disfrutes."
    >
      <div className="m-stack" style={{ gap: 14 }}>
        <div className="m-ev-filters" role="group" aria-label="Actividad">
          {ACTIVIDADES.map((x) => (
            <button
              key={x.id}
              type="button"
              className="m-chip-toggle m-press"
              aria-pressed={x.id === activityId}
              onClick={() => setActivityId(x.id)}
            >
              {x.label}
            </button>
          ))}
        </div>

        {disponibles.length > 1 ? (
          <Segmented
            label="Intensidad"
            value={usada}
            onChange={setIntensity}
            options={disponibles.map((i) => ({
              value: i,
              label: INTENSIDAD[i].label,
            }))}
          />
        ) : null}
        <p className="m-sub" style={{ marginTop: -6 }}>
          {INTENSIDAD[usada].hint} · {nivel.detalle}
        </p>

        <div className="m-row" style={{ justifyContent: "space-between" }}>
          <Stepper
            label="Minutos"
            value={minutes}
            onChange={setMinutes}
            step={5}
            min={5}
            max={300}
            unit="min"
          />
          <div className="m-stat" style={{ alignItems: "flex-end" }}>
            <span className="m-stat-value m-num">
              <Flame size={16} aria-hidden="true" /> ~{kcal}
            </span>
            <span className="m-sub">kcal estimadas</span>
          </div>
        </div>
        <p className="m-sub" style={{ fontSize: 12 }}>
          {String(nivel.met).replace(".", ",")} MET × {week.weightKg} kg ×{" "}
          {minutes} min (Compendio de Actividades Físicas 2024, código{" "}
          {nivel.codigo}).
          {!week.weightKnown &&
            " Sin peso registrado: se estima con 70 kg. Regístralo en Progreso para afinarlo."}
        </p>

        <div className="m-more">
          <button
            type="button"
            className="m-more-toggle m-press"
            aria-expanded={rankOpen}
            onClick={() => setRankOpen(!rankOpen)}
          >
            <span className="m-more-title">¿Qué quema más?</span>
            <span className="m-more-hint">
              {minutes} min a intensidad {INTENSIDAD[usada].label.toLowerCase()}
            </span>
            <ChevronDown
              size={18}
              className="m-more-chevron"
              aria-hidden="true"
            />
          </button>
          {rankOpen && (
            <div
              className="m-stack"
              style={{ gap: 8, padding: "0 20px 12px 18px", fontSize: 14 }}
            >
              <ol className="m-stack" style={{ gap: 4 }}>
                {ranking.map((r) => (
                  <li
                    key={r.id}
                    className="m-row"
                    style={{ justifyContent: "space-between" }}
                  >
                    <span>
                      {r.label}
                      {r.intensidad !== usada && (
                        <span className="m-sub">
                          {" "}
                          ({INTENSIDAD[r.intensidad].label.toLowerCase()})
                        </span>
                      )}
                    </span>
                    <span className="m-num">~{r.kcal} kcal</span>
                  </li>
                ))}
              </ol>
              <p className="m-sub" style={{ fontSize: 12 }}>
                Quema más lo que mueve más músculo a la vez (piernas y brazos,
                como la cuerda, el remo o la escaladora) y lo que se hace más
                intenso. Pero lo que más suma es lo que haces seguido: elige lo
                que disfrutes y súbele de a poco.
              </p>
            </div>
          )}
        </div>

        <button
          type="button"
          className="m-btn m-press"
          data-variant="primary"
          data-block=""
          disabled={saving}
          onClick={guardar}
        >
          {saving ? "Guardando…" : `Guardar · ~${kcal} kcal`}
        </button>
      </div>
    </Sheet>
  );
}
