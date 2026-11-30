"use client";

import { useId, useState } from "react";
import type { MeasurementView } from "@/features/progress/queries";
import type { PrimaryGoal } from "@/features/progress/lib/composition";
import {
  TRENDS,
  changeOver,
  changeTone,
  seriesOf,
  trendDef,
  type Point,
  type TrendKey,
} from "@/features/progress/lib/trends-view";
import { triggerHaptic } from "@/lib/haptics";
import { Segmented } from "@/mobile/ui/controls";
import { useCountUp } from "@/mobile/ui/use-count-up";
import { useUnits } from "@/mobile/units";
import { enUnidad, fechaCorta, num, signo, unidadDe } from "./format";

const RANGOS = [
  {
    id: "4s",
    label: "4 sem",
    days: 28,
    texto: "en 4 semanas",
    titulo: "4 semanas",
  },
  { id: "3m", label: "3 m", days: 91, texto: "en 3 meses", titulo: "3 meses" },
  {
    id: "todo",
    label: "Todo",
    days: Infinity,
    texto: "desde el inicio",
    titulo: "todo",
  },
] as const;
type RangoId = (typeof RANGOS)[number]["id"];

/** Las tres del grafico. (La lista «Mediciones» se quito en nov 6: al
 * usuario no le aportaba.) */
const PESTANAS: TrendKey[] = [
  "weightKg",
  "bodyFatPercentage",
  "skeletalMuscleKg",
];

/** Curva suave (Catmull-Rom → Bezier) por los puntos. */
function curva(pts: [number, number][]): string {
  if (pts.length < 2) return "";
  let d = `M${pts[0]![0]},${pts[0]![1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i]!;
    const p1 = pts[i]!;
    const p2 = pts[i + 1]!;
    const p3 = pts[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`;
  }
  return d;
}

function puntos(serie: readonly Point[], W: number, H: number, pad = 8) {
  const vals = serie.map((p) => p.value);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const span = Math.max(0.5, max - min);
  return serie.map(
    (p, i) =>
      [
        serie.length === 1 ? W / 2 : (i / (serie.length - 1)) * W,
        pad + (1 - (p.value - min) / span) * (H - pad * 2),
      ] as [number, number],
  );
}

/**
 * La tendencia: Peso, Grasa o Músculo en pestañas, con su rango, el cambio
 * y el area bajo la curva en el color de la metrica.
 */
export function Trends({
  measurements,
  goal,
}: {
  measurements: MeasurementView[];
  goal: PrimaryGoal | null;
}) {
  const u = useUnits();
  const gradId = useId();
  const [metric, setMetric] = useState<TrendKey>("weightKg");
  const [rangoId, setRangoId] = useState<RangoId>("4s");
  const rango = RANGOS.find((r) => r.id === rangoId)!;

  const filas = TRENDS.flatMap((def) => {
    const toda = seriesOf(measurements, def.key);
    if (toda.length === 0) return [];
    // La misma cuenta que Inicio y Perfil (`changeOver`): el rango se mide
    // hacia atras desde la ultima medicion, contra la que cubre la ventana.
    const cambio = changeOver(toda, rango.days);
    const ultimo = toda.at(-1)!;
    const primero = cambio?.from ?? ultimo;
    // La curva arranca en esa referencia: lo que se ve es lo que se cuenta.
    const serie = toda.filter((p) => p.date >= primero.date);
    return [
      {
        def,
        serie,
        ultimo,
        primero,
        delta: cambio?.delta ?? null,
        full: cambio?.full ?? true,
      },
    ];
  });
  const elegida = filas.find((f) => f.def.key === metric) ?? filas[0];
  // La cifra grande cuenta hasta la nueva al cambiar de metrica o de rango.
  const valor = elegida ? enUnidad(u, elegida.def, elegida.ultimo.value) : 0;
  const mostrado = useCountUp(Math.round(valor * 10)) / 10;
  if (!elegida) return null;

  const actual = elegida;
  const def = actual.def;
  const tone = changeTone(def, actual.delta, goal);

  const W = 320;
  const H = 120;
  const pts = puntos(actual.serie, W, H);
  const linea = curva(pts);
  const fin = pts.at(-1);
  const pestanas = PESTANAS.filter((k) => filas.some((f) => f.def.key === k));

  const elegir = (key: TrendKey) => {
    if (key === metric) return;
    triggerHaptic("selection");
    setMetric(key);
  };

  return (
    <section
      className="m-card m-prog-trend"
      style={{ "--metric": def.color } as React.CSSProperties}
      aria-label={`Tendencia de ${def.label}`}
    >
      {pestanas.length > 1 && (
        <Segmented
          label="Métrica del gráfico"
          value={PESTANAS.includes(metric) ? metric : ("" as TrendKey)}
          onChange={(k) => elegir(k)}
          options={pestanas.map((k) => ({
            value: k,
            label: trendDef(k).short,
          }))}
        />
      )}
      <div className="m-prog-trend-head">
        <div style={{ minWidth: 0 }}>
          <span className="m-eyebrow">{def.label}</span>
          <div className="m-prog-trend-value m-num">
            {num(mostrado)}
            <small>{unidadDe(u, def)}</small>
          </div>
          <span className="m-prog-trend-delta m-num" data-tone={tone}>
            {actual.delta !== null
              ? `${signo(enUnidad(u, def, actual.delta))} ${unidadDe(u, def)} ${actual.full ? rango.texto : `desde el ${fechaCorta(actual.primero.date.slice(0, 10))}`}`
              : "Sin cambio que medir aún"}
          </span>
        </div>
        <div className="m-range" role="group" aria-label="Rango del gráfico">
          {RANGOS.map((r) => (
            <button
              key={r.id}
              type="button"
              aria-pressed={r.id === rangoId}
              onClick={() => {
                if (r.id !== rangoId) triggerHaptic("selection");
                setRangoId(r.id);
              }}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>
      {actual.serie.length > 1 ? (
        <svg
          className="m-chart m-prog-chart"
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          role="img"
          aria-label={`${def.label} de ${num(enUnidad(u, def, actual.primero.value))} a ${num(valor)} ${unidadDe(u, def)}, ${rango.texto}`}
          key={`${metric}-${rangoId}`}
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={def.color} stopOpacity="0.32" />
              <stop offset="100%" stopColor={def.color} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            className="m-prog-chart-area"
            d={`${linea} L${W},${H} L0,${H} Z`}
            fill={`url(#${gradId})`}
          />
          <path d={linea} className="m-chart-line" pathLength={1} />
          {fin && (
            <circle cx={fin[0]} cy={fin[1]} r="4.5" className="m-chart-dot" />
          )}
        </svg>
      ) : (
        <p className="m-sub">
          Hace falta otra medición de {def.label.toLowerCase()} para ver la
          tendencia.
        </p>
      )}
      {actual.serie.length > 1 && (
        <div className="m-prog-trend-axis m-num">
          <span>{fechaCorta(actual.primero.date)}</span>
          <span>{fechaCorta(actual.ultimo.date)}</span>
        </div>
      )}
    </section>
  );
}
