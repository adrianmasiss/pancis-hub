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

/**
 * Series por músculo de la semana contra la meta de la §5.2: la barra llega
 * a las series, la franja marca el rango (meta → alto) y el color dice cómo
 * va. Nunca bloquea: guía.
 */
export function VolumeBars({ guide }: { guide: RoutineGuide }) {
  const rows = guide.groups.filter(
    (g) => g.target !== null || g.sets > 0 || g.status === "sin",
  );
  const scale = Math.max(
    V.series_semanales_max_prudente,
    ...rows.map((g) => g.sets),
  );
  const pct = (x: number) => `${Math.min(100, (x / scale) * 100)}%`;
  return (
    <ul className="m-guide-bars" aria-label="Series por músculo esta semana">
      {rows.map((g) => (
        <li key={g.group} data-status={g.status}>
          <span className="m-guide-bar-label">
            {cap(g.label)}
            {g.priority && (
              <Star
                size={11}
                strokeWidth={2.4}
                aria-label="Prioridad"
                className="m-guide-prio"
              />
            )}
          </span>
          <span className="m-guide-bar" aria-hidden="true">
            {g.target !== null && (
              <span
                className="m-guide-band"
                style={{
                  left: pct(g.target),
                  width: `calc(${pct(g.max ?? g.target)} - ${pct(g.target)})`,
                }}
              />
            )}
            <span className="m-guide-fill" style={{ width: pct(g.sets) }} />
          </span>
          <span className="m-guide-bar-value">
            <span className="m-num">{n1(g.sets)}</span>
            <small>
              {g.target !== null ? `/${rangeText(g.target, g.max)}` : ""}
            </small>
          </span>
          <span className="sr-only">
            {`${cap(g.label)}: ${n1(g.sets)} series, ${rangeText(g.target, g.max)}. ${STATUS_LABEL[g.status]}. ${g.days} ${g.days === 1 ? "día" : "días"} por semana.`}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Leyenda corta de los colores de las barras. */
function Legend() {
  return (
    <p className="m-guide-legend" aria-hidden="true">
      <span data-status="ok">En rango</span>
      <span data-status="bajo">Bajo</span>
      <span data-status="alto">Alto</span>
      <span data-status="tope">Tope</span>
      <span className="m-guide-legend-band">Franja: tu rango</span>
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
          meta sale de tu experiencia y tus prioridades.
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
        <table className="m-vdelta-table">
          <thead>
            <tr>
              <th scope="col">Músculo</th>
              <th scope="col">Antes</th>
              <th scope="col">Después</th>
              <th scope="col">Meta</th>
            </tr>
          </thead>
          <tbody>
            {changes.map((c) => (
              <tr key={c.group} data-status={c.status}>
                <th scope="row">{cap(c.label)}</th>
                <td className="m-num">{n1(c.before)}</td>
                <td className="m-num">
                  <strong>{n1(c.after)}</strong>
                  <span className="m-vdelta-arrow" aria-hidden="true">
                    {c.after > c.before ? "▲" : "▼"}
                  </span>
                </td>
                <td className="m-num">{rangeText(c.target, c.max)}</td>
              </tr>
            ))}
          </tbody>
        </table>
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
