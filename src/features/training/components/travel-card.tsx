"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  endTravel,
  previewTravel,
  startTravel,
  type TravelPreview,
} from "@/features/training/travel-actions";
import reglas from "@/features/method/reglas.json";

const T = reglas.valores.viaje;
const n = (x: number) => x.toLocaleString("es-ES");

/** El equipo del hotel, con los preajustes del inventario (equipment.ts). */
const HOTEL = [
  { id: "gimnasio_completo", label: "Gimnasio completo" },
  { id: "gimnasio_basico", label: "Peso libre y poleas" },
  { id: "casa_mancuernas", label: "Solo mancuernas" },
  { id: "peso_corporal_bandas", label: "Sin pesas" },
] as const;

function fecha(iso: string) {
  return new Date(`${iso}T12:00:00`).toLocaleDateString("es-ES", {
    day: "numeric",
    month: "long",
  });
}

function plusDays(iso: string, days: number) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export type TravelState = {
  today: string;
  active: {
    startsOn: string;
    endsOn: string;
    ended: boolean;
    gapWarning: string | null;
    previousPlanName: string | null;
  } | null;
};

/**
 * Modo viaje (VIAJE-01): fechas y equipo del hotel → el antes y el después
 * (calorías y rutina) → confirmar. Con un viaje activo: hasta cuándo, el
 * aviso de días sin entrenar (VIAJE-AVISO-01) y «Volver a mi plan».
 */
export function TravelCard({ state }: { state: TravelState }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [startsOn, setStartsOn] = useState(state.today);
  const [endsOn, setEndsOn] = useState(plusDays(state.today, 6));
  const [preset, setPreset] =
    useState<(typeof HOTEL)[number]["id"]>("gimnasio_basico");
  const [preview, setPreview] = useState<TravelPreview | null>(null);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const a = state.active;

  const input = { startsOn, endsOn, preset };
  const ver = () =>
    start(async () => {
      const r = await previewTravel(input);
      if ("error" in r) toast.error(r.error);
      else setPreview(r.preview);
    });
  const activar = () =>
    start(async () => {
      const r = await startTravel(input);
      if ("error" in r) toast.error(r.error);
      else {
        toast.success(r.message);
        setOpen(false);
        setPreview(null);
        router.refresh();
      }
    });
  const volver = () =>
    start(async () => {
      const r = await endTravel();
      if ("error" in r) toast.error(r.error);
      else {
        toast.success(r.message);
        setConfirmEnd(false);
        router.refresh();
      }
    });

  if (a)
    return (
      <section className="wk" aria-labelledby="viaje-title" data-testid="travel-card">
        <p className="wk-eyebrow">Modo viaje · VIAJE-01</p>
        <h2 id="viaje-title" className="wk-title">
          {a.ended
            ? "Tu viaje terminó"
            : `De viaje hasta el ${fecha(a.endsOn)}`}
        </h2>
        <p className="wk-text">
          {a.ended
            ? "Toca volver a tu rutina de siempre y, en tu check-in, a tus calorías de antes."
            : `Cuerpo completo ${T.dias_por_semana} veces por semana y calorías en mantenimiento. Tu rutina de siempre${a.previousPlanName ? ` («${a.previousPlanName}»)` : ""} queda guardada.`}
        </p>
        {a.gapWarning && !a.ended && (
          <p className="wk-text wk-blocked" role="note">
            {a.gapWarning} <small>(VIAJE-AVISO-01)</small>
          </p>
        )}
        {confirmEnd ? (
          <>
            <dl className="wk-change" aria-label="Lo que cambia al volver">
              <div>
                <dt>Rutina</dt>
                <dd>
                  Viaje <span aria-hidden="true">→</span>
                  <span className="sr-only">pasa a</span>{" "}
                  <b>{a.previousPlanName ?? "sin rutina activa"}</b>
                </dd>
              </div>
              <div>
                <dt>Calorías</dt>
                <dd>se proponen en tu check-in</dd>
              </div>
            </dl>
            <button
              type="button"
              className="wk-apply"
              disabled={pending}
              onClick={volver}
            >
              {pending ? "Volviendo…" : "Confirmar y volver"}
            </button>
            <button
              type="button"
              className="wk-decline"
              onClick={() => setConfirmEnd(false)}
            >
              Seguir de viaje
            </button>
          </>
        ) : (
          <button
            type="button"
            className="wk-apply"
            onClick={() => setConfirmEnd(true)}
          >
            Volver a mi plan
          </button>
        )}
      </section>
    );

  if (!open)
    return (
      <section className="wk" aria-labelledby="viaje-title" data-testid="travel-card">
        <p className="wk-eyebrow">Modo viaje</p>
        <h2 id="viaje-title" className="wk-title">
          ¿Te vas de viaje o de vacaciones?
        </h2>
        <p className="wk-text">
          Hasta {T.semanas_max} semanas: cuerpo completo {T.dias_por_semana}{" "}
          veces por semana con lo que haya en el hotel, calorías en
          mantenimiento, y tu plan queda guardado para cuando vuelvas.
        </p>
        <button
          type="button"
          className="wk-save"
          onClick={() => setOpen(true)}
        >
          Preparar modo viaje
        </button>
      </section>
    );

  return (
    <section className="wk" aria-labelledby="viaje-title" data-testid="travel-card">
      <p className="wk-eyebrow">Modo viaje</p>
      <h2 id="viaje-title" className="wk-title">
        Prepara tu viaje
      </h2>
      <div className="wk-today-row mq" style={{ gap: 12 }}>
        <label>
          <span>Salida</span>
          <input
            type="date"
            className="mq-input"
            value={startsOn}
            min={state.today}
            onChange={(e) => {
              setStartsOn(e.target.value);
              setPreview(null);
            }}
          />
        </label>
        <label>
          <span>Vuelta</span>
          <input
            type="date"
            className="mq-input"
            value={endsOn}
            min={startsOn}
            max={plusDays(startsOn, T.semanas_max * 7 - 1)}
            onChange={(e) => {
              setEndsOn(e.target.value);
              setPreview(null);
            }}
          />
        </label>
      </div>
      <div className="wk-weeks" role="radiogroup" aria-label="Equipo del hotel">
        <span className="wk-eyebrow">Equipo del hotel</span>
        <div className="wk-weeks-row" style={{ flexWrap: "wrap" }}>
          {HOTEL.map((h) => (
            <button
              key={h.id}
              type="button"
              role="radio"
              aria-checked={preset === h.id}
              className="wk-chip"
              data-on={preset === h.id ? "" : undefined}
              onClick={() => {
                setPreset(h.id);
                setPreview(null);
              }}
            >
              {h.label}
            </button>
          ))}
        </div>
      </div>

      {preview ? (
        <>
          <dl className="wk-change" aria-label="El antes y el después">
            {preview.nutrition &&
              (
                [
                  ["Calorías", "calories", "kcal"],
                  ["Proteína", "proteinG", "g"],
                  ["Carbohidratos", "carbohydrateG", "g"],
                  ["Grasa", "fatG", "g"],
                ] as const
              )
                .filter(
                  ([, k]) =>
                    preview.nutrition!.before[k] !== preview.nutrition!.after[k],
                )
                .map(([label, k, unit]) => (
                  <div key={k}>
                    <dt>{label}</dt>
                    <dd>
                      {n(preview.nutrition!.before[k])}{" "}
                      <span aria-hidden="true">→</span>
                      <span className="sr-only">pasa a</span>{" "}
                      <b>
                        {n(preview.nutrition!.after[k])} {unit}
                      </b>
                    </dd>
                  </div>
                ))}
            <div>
              <dt>Rutina</dt>
              <dd>
                {preview.previousPlanName ?? "sin rutina"}{" "}
                <span aria-hidden="true">→</span>
                <span className="sr-only">pasa a</span>{" "}
                <b>{preview.label}</b>
              </dd>
            </div>
          </dl>
          {preview.days.map((d) => (
            <div key={d.name}>
              <p className="wk-eyebrow">
                {d.name} · ~{d.minutes} min
              </p>
              <ul className="wk-facts">
                {d.exercises.map((e) => (
                  <li key={e.name}>
                    {e.name}: {e.sets} × {e.repsMin}–{e.repsMax}, RIR{" "}
                    {e.rirMin === e.rirMax
                      ? e.rirMin
                      : `${e.rirMin}–${e.rirMax}`}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <ul className="wk-facts">
            {preview.notes.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          <p className="wk-text">
            Del {fecha(preview.startsOn)} al {fecha(preview.endsOn)}. Tu rutina
            de siempre queda guardada y vuelve cuando confirmes el regreso.
          </p>
          <button
            type="button"
            className="wk-apply"
            disabled={pending}
            onClick={activar}
          >
            {pending ? "Activando…" : "Activar modo viaje"}
          </button>
        </>
      ) : (
        <button
          type="button"
          className="wk-apply"
          disabled={pending}
          onClick={ver}
        >
          {pending ? "Armando…" : "Ver el antes y el después"}
        </button>
      )}
      <button
        type="button"
        className="wk-decline"
        onClick={() => {
          setOpen(false);
          setPreview(null);
        }}
      >
        Cancelar
      </button>
    </section>
  );
}
