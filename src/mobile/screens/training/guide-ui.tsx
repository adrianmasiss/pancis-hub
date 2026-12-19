"use client";

import { AlertTriangle, Check, Clock, Dumbbell, Star } from "lucide-react";
import reglas from "@/features/method/reglas.json";
import type {
  GroupStatus,
  RoutineGuide,
} from "@/features/method/lib/routine-guide";
import type { GuideComparison } from "@/features/training/routine-guide-actions";
import "./guide.css";

const V = reglas.valores;
const n1 = (x: number) =>
  x.toLocaleString("es-CR", { maximumFractionDigits: 1 });
const cap = (s: string) => (s ? `${s[0]!.toUpperCase()}${s.slice(1)}` : s);

/**
 * La imagen o animación del ejercicio en un cuadro redondeado. Las del
 * dataset de dibujos van enteras sobre blanco; sin imagen, la pesa.
 */
export function ExerciseThumb({
  src,
  size = 56,
}: {
  src?: string | null;
  size?: number;
}) {
  return (
    <span
      className="m-ex-thumb"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- foto del catalogo
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          data-contain={src.includes("exercises-dataset") ? "" : undefined}
        />
      ) : (
        <Dumbbell size={Math.round(size / 3)} strokeWidth={2} />
      )}
    </span>
  );
}

export const STATUS_LABEL: Record<GroupStatus, string> = {
  sin: "Sin series",
  bajo: "Bajo la meta",
  ok: "En rango",
  alto: "Sobre el rango",
  tope: "Pasa el tope",
};

function rangeText(target: number | null, max: number | null) {
  if (target === null) return "sin meta de series";
  return max !== null && max !== target ? `${target}–${max}` : `${target}`;
}

/** Una fila de «Series por músculo»: la de la guía o la de un cambio. */
export type FillRow = {
  group: string;
  label: string;
  sets: number;
  /** En el antes y después: lo que había. */
  before?: number;
  target: number | null;
  max: number | null;
  status: GroupStatus;
  priority?: boolean;
  days?: number;
};

const TOPE = V.series_semanales_max_prudente;

/** Lo que dice cada fila, en palabras (falta, en rango, se pasa). */
function fillState(r: FillRow): string {
  if (r.status === "sin")
    return r.target !== null ? `Sin series · meta ${r.target}` : "Sin series";
  if (r.status === "bajo" && r.target !== null)
    return `Faltan ${n1(Math.max(0, r.target - r.sets))}`;
  if (r.status === "ok")
    return r.target === null ? "Sin meta propia" : "En rango";
  if (r.status === "alto" && r.max !== null)
    return `${n1(r.sets - r.max)} sobre el rango`;
  if (r.status === "tope") return `Pasa el tope prudente (${TOPE})`;
  return STATUS_LABEL[r.status];
}

/**
 * «Series por músculo» como algo que se llena: cada músculo con su barra
 * hacia la meta, la franja de su rango y la marca del tope prudente. Al
 * agregar, quitar o cambiar un ejercicio la barra corre a su nuevo valor
 * (transición CSS, que retoma desde donde va si se cambia otra vez); en el
 * antes y después arranca en «antes» y llega a «después». Nunca bloquea:
 * pasar la meta o el tope solo se avisa. Con «reducir movimiento», sin
 * desplazamiento.
 *
 * El mismo componente en el armador, el editor y el antes y después.
 */
export function MuscleFill({
  rows,
  label,
  delta = false,
}: {
  rows: FillRow[];
  label: string;
  /** Antes y después: muestra lo que había y anima desde ahí. */
  delta?: boolean;
}) {
  const scale = Math.max(
    TOPE * 1.15,
    ...rows.map((r) => Math.max(r.sets, r.before ?? 0) * 1.05),
  );
  const frac = (x: number) => Math.min(1, Math.max(0, x / scale));
  return (
    <ul
      className="m-fill"
      aria-label={label}
      data-delta={delta ? "" : undefined}
    >
      {rows.map((r) => (
        <li
          key={r.group}
          data-status={r.status}
          data-free={r.target === null && r.status === "ok" ? "" : undefined}
        >
          <span className="m-fill-head">
            <span className="m-fill-label">
              {cap(r.label)}
              {r.priority && (
                <Star
                  size={11}
                  strokeWidth={2.4}
                  aria-hidden="true"
                  className="m-guide-prio"
                />
              )}
            </span>
            <span className="m-fill-state" aria-hidden="true">
              {r.status === "ok" && r.target !== null && (
                <Check size={12} strokeWidth={3} aria-hidden="true" />
              )}
              {fillState(r)}
            </span>
            <span className="m-fill-value" aria-hidden="true">
              {delta && r.before !== undefined && (
                <span className="m-fill-before m-num">{n1(r.before)} → </span>
              )}
              <span className="m-num">{n1(r.sets)}</span>
              {r.target !== null && (
                <small className="m-num">/{rangeText(r.target, r.max)}</small>
              )}
            </span>
          </span>
          <span
            className="m-fill-track"
            aria-hidden="true"
            style={
              {
                "--fill": frac(r.sets),
                "--from": frac(delta ? (r.before ?? 0) : 0),
              } as React.CSSProperties
            }
          >
            {r.target !== null && (
              <span
                className="m-fill-band"
                style={{
                  left: `${frac(r.target) * 100}%`,
                  width: `${(frac(r.max ?? r.target) - frac(r.target)) * 100}%`,
                }}
              />
            )}
            {delta && r.before !== undefined && (
              <span
                className="m-fill-ghost"
                style={{ width: `${frac(r.before) * 100}%` }}
              />
            )}
            <span className="m-fill-bar" />
            <span
              className="m-fill-cap"
              style={{ left: `${frac(TOPE) * 100}%` }}
            />
          </span>
          <span className="sr-only">
            {`${cap(r.label)}: ${delta && r.before !== undefined ? `de ${n1(r.before)} a ` : ""}${n1(r.sets)} series, meta ${rangeText(r.target, r.max)}. ${fillState(r)}.${r.days !== undefined ? ` ${r.days} ${r.days === 1 ? "día" : "días"} por semana.` : ""}`}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Series por músculo de la semana contra la meta de la §5.2. */
export function VolumeBars({ guide }: { guide: RoutineGuide }) {
  const rows = guide.groups.filter(
    (g) => g.target !== null || g.sets > 0 || g.status === "sin",
  );
  return <MuscleFill rows={rows} label="Series por músculo esta semana" />;
}

/** Leyenda corta de la barra. */
function Legend() {
  return (
    <p className="m-guide-legend" aria-hidden="true">
      <span data-status="bajo">Falta</span>
      <span data-status="ok">En rango</span>
      <span data-status="alto">Sobre el rango</span>
      <span className="m-guide-legend-band">Tu rango</span>
      <span className="m-guide-legend-cap">Tope prudente</span>
    </p>
  );
}

/**
 * La guía entera: series por músculo, lo que falta, el tiempo de cada día,
 * el énfasis y la lista 5.7. `responsibility` agrega la nota de que la
 * rutina armada a mano es decisión de la persona.
 */
export function GuidePanel({
  guide,
  dayNames,
  responsibility = false,
}: {
  guide: RoutineGuide;
  dayNames: string[];
  responsibility?: boolean;
}) {
  const tol = V.sesion_tolerancia_pct;
  const failed = guide.checks.filter((c) => !c.ok);
  const passed = guide.checks.filter((c) => c.ok);
  return (
    <div className="m-guide">
      <section className="m-guide-sec" aria-labelledby="m-guide-vol">
        <h3 id="m-guide-vol" className="m-section">
          Series por músculo esta semana
        </h3>
        <VolumeBars guide={guide} />
        <Legend />
        <p className="m-guide-note">
          Cuenta 1 por serie directa y 0,5 por la indirecta (RUT-VOLSEM-01). La
          meta sale de tu experiencia y tus prioridades. Si quieres trabajar más
          un músculo, puedes: pasar la meta o el tope solo se avisa.
        </p>
      </section>

      {(guide.emphasis.more.length > 0 || guide.emphasis.less.length > 0) && (
        <section className="m-guide-sec" aria-labelledby="m-guide-emph">
          <h3 id="m-guide-emph" className="m-section">
            Dónde está el énfasis
          </h3>
          {guide.emphasis.more.length > 0 && (
            <p className="m-guide-line">
              <strong>Más carga:</strong> {guide.emphasis.more.join(", ")}
            </p>
          )}
          {guide.emphasis.less.length > 0 && (
            <p className="m-guide-line">
              <strong>Poca carga:</strong> {guide.emphasis.less.join(", ")}
            </p>
          )}
        </section>
      )}

      {guide.uncovered.length > 0 && (
        <section className="m-guide-sec" aria-labelledby="m-guide-miss">
          <h3 id="m-guide-miss" className="m-section">
            Sin cubrir
          </h3>
          <div className="m-row" style={{ flexWrap: "wrap", gap: 6 }}>
            {guide.uncovered.map((u) => (
              <span key={u} className="m-tag" data-tone="warn">
                {cap(u)}
              </span>
            ))}
          </div>
        </section>
      )}

      <section className="m-guide-sec" aria-labelledby="m-guide-time">
        <h3 id="m-guide-time" className="m-section">
          Tiempo por sesión
        </h3>
        <ul className="m-guide-times">
          {guide.minutes.map((m, i) => {
            const long = m > guide.maxMinutes * (1 + tol);
            return (
              <li key={i} data-long={long ? "" : undefined}>
                <span>{dayNames[i] || `Día ${i + 1}`}</span>
                <span className="m-num">
                  {m > 0 ? (
                    <>
                      <Clock size={13} aria-hidden="true" /> ~{m} min
                    </>
                  ) : (
                    "Sin ejercicios"
                  )}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="m-guide-note">
          Tu sesión: {guide.maxMinutes} min (±{Math.round(tol * 100)} %). ~
          {n1(V.minutos_por_serie.compuesto)} min por serie de compuesto y ~
          {n1(V.minutos_por_serie.aislado)} de aislado, con el descanso.
        </p>
      </section>

      {guide.checks.length > 0 && (
        <section className="m-guide-sec" aria-labelledby="m-guide-checks">
          <h3 id="m-guide-checks" className="m-section">
            Lista de control del método ·{" "}
            {failed.length ? `${failed.length} por revisar` : "cumple"}
          </h3>
          <ul className="m-guide-checks">
            {[...failed, ...passed].map((c) => (
              <li key={c.id} data-ok={c.ok ? "" : undefined}>
                {c.ok ? (
                  <Check size={15} strokeWidth={2.6} aria-label="Cumple" />
                ) : (
                  <AlertTriangle size={15} aria-label="Por revisar" />
                )}
                <span>
                  <strong>{c.label}</strong>
                  <span className="m-guide-detail">{c.detail}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {responsibility && (
        <p className="m-guide-resp">
          La guía aplica las reglas del Método AMS a lo que eliges y avisa; no
          bloquea. Las decisiones de esta rutina son tuyas y quedan bajo tu
          responsabilidad. Si tienes una lesión o una condición médica, consulta
          a un profesional antes de entrenar.
        </p>
      )}
    </div>
  );
}

/** Una línea de resumen de la guía para la barra de abajo. */
export function guideHeadline(guide: RoutineGuide): string {
  const targeted = guide.groups.filter((g) => g.target !== null);
  const inRange = targeted.filter(
    (g) => g.status === "ok" || g.status === "alto",
  ).length;
  const failed = guide.checks.filter((c) => !c.ok).length;
  const longest = guide.minutes.length ? Math.max(...guide.minutes) : 0;
  return [
    `${inRange}/${targeted.length} músculos en meta`,
    longest ? `hasta ~${longest} min` : null,
    failed ? `${failed} ${failed === 1 ? "aviso" : "avisos"}` : "sin avisos",
  ]
    .filter(Boolean)
    .join(" · ");
}

/**
 * El antes y el después de un cambio: las series por músculo que se mueven,
 * con su meta, y los avisos de lo que queda bajo o pasa el tope.
 */
export function VolumeDelta({
  comparison,
  scope,
}: {
  comparison: GuideComparison;
  /** «esta semana» (solo hoy) o «cada semana» (la rutina). */
  scope: string;
}) {
  const { changes, warnings } = comparison;
  return (
    <div className="m-vdelta">
      <h3 className="m-section">Series por músculo {scope}</h3>
      {changes.length === 0 ? (
        <p className="m-sub">Las series por músculo no cambian.</p>
      ) : (
        <MuscleFill
          delta
          label={`Series por músculo ${scope}: antes y después`}
          rows={changes.map((c) => ({
            group: c.group,
            label: c.label,
            sets: c.after,
            before: c.before,
            target: c.target,
            max: c.max,
            status: c.status,
          }))}
        />
      )}
      {warnings.length > 0 ? (
        <ul className="m-vdelta-warn">
          {warnings.map((w) => (
            <li key={w}>
              <AlertTriangle size={14} aria-hidden="true" />
              {w}
            </li>
          ))}
        </ul>
      ) : (
        changes.length > 0 && (
          <p className="m-vdelta-ok">
            <Check size={14} strokeWidth={2.6} aria-hidden="true" />
            Este cambio no empeora ningún músculo: ninguno baja de su rango ni
            pasa el tope.
          </p>
        )
      )}
    </div>
  );
}
