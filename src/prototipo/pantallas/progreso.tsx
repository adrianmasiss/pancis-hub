"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  Camera,
  ChevronRight,
  PencilLine,
  Plus,
  Scale,
  ScanLine,
} from "lucide-react";
import { triggerHaptic } from "@/lib/haptics";
import { ModuleTabs } from "@/mobile/shell/module-tabs";
import { Sheet } from "@/mobile/ui/sheet";
import { Stepper } from "@/mobile/ui/controls";
import { Haptic } from "@/mobile/ui/haptic";
import { Fab } from "@/mobile/ui/fab";
import { ESCANEOS, PESO, PESOS } from "../datos";
import { usePrototipo } from "../estado";
import { P } from "../rutas";
import { Encabezado, Pista, Seccion } from "../ui";

/** «Registrar peso»: un campo con el último valor ya puesto (Parkinson). */
export function HojaPeso({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const p = usePrototipo();
  const [kg, setKg] = useState(p.peso ?? PESO.kg);
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Registrar peso"
      description="En ayunas, después de ir al baño. Empieza con tu último registro."
    >
      <div style={{ display: "grid", placeItems: "center" }}>
        <Stepper
          label="Peso"
          value={kg}
          step={0.1}
          min={30}
          max={250}
          unit="kg"
          onChange={(v) => setKg(Math.round(v * 10) / 10)}
        />
      </div>
      <button
        type="button"
        className="m-btn m-press"
        data-variant="primary"
        data-block=""
        onClick={() => {
          triggerHaptic("medium");
          p.registrar();
          const antes = p.peso;
          p.set({ peso: kg });
          p.marcarPaso("peso");
          onOpenChange(false);
          toast(`Peso guardado: ${kg.toLocaleString("es-CR")} kg`, {
            action: {
              label: "Deshacer",
              onClick: () => p.set({ peso: antes }),
            },
          });
        }}
      >
        Guardar
      </button>
    </Sheet>
  );
}

const PREGUNTAS = [
  {
    id: "pasos",
    titulo: "Pasos y sueño",
    texto: "¿Cuántos pasos y cuántas horas dormiste, en promedio?",
  },
  {
    id: "comida",
    titulo: "Tu comida",
    texto: "¿Cumpliste tu plan esta semana?",
  },
  {
    id: "animo",
    titulo: "Hambre y estrés",
    texto: "Del 1 (poco) al 5 (mucho).",
  },
] as const;

/** Check-in semanal por pasos, con valores por defecto (Miller, Zeigarnik). */
function HojaCheckin({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { registrar } = usePrototipo();
  const [paso, setPaso] = useState(0);
  const [pasos, setPasos] = useState(8000);
  const [sueno, setSueno] = useState(7);
  const [cumplio, setCumplio] = useState("Casi siempre");
  const [hambre, setHambre] = useState(3);
  const [estres, setEstres] = useState(3);
  const q = PREGUNTAS[paso]!;
  const cerrar = (o: boolean) => {
    onOpenChange(o);
    if (!o) setPaso(0);
  };
  const escala = (valor: number, set: (n: number) => void, label: string) => (
    <div className="m-chips" role="group" aria-label={label}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          className="m-chip-toggle m-press"
          aria-pressed={valor === n}
          style={{ width: 48, height: 48, padding: 0 }}
          onClick={() => set(n)}
        >
          {n}
        </button>
      ))}
    </div>
  );
  return (
    <Sheet
      open={open}
      onOpenChange={cerrar}
      title={`Paso ${paso + 1} de 3 · ${q.titulo}`}
      description={q.texto}
    >
      <div className="p-check-steps" aria-hidden="true">
        {PREGUNTAS.map((x, i) => (
          <i key={x.id} data-on={i <= paso ? "" : undefined} />
        ))}
      </div>
      {paso === 0 && (
        <div className="m-stack" style={{ alignItems: "center", gap: 12 }}>
          <Stepper
            label="Pasos por día"
            value={pasos}
            step={500}
            min={0}
            max={40000}
            unit="pasos"
            onChange={setPasos}
          />
          <Stepper
            label="Horas de sueño"
            value={sueno}
            step={0.5}
            min={0}
            max={14}
            unit="h"
            onChange={setSueno}
          />
        </div>
      )}
      {paso === 1 && (
        <div
          className="m-chips"
          role="group"
          aria-label="Cumplimiento del plan"
        >
          {["Siempre", "Casi siempre", "A medias", "Poco"].map((o) => (
            <button
              key={o}
              type="button"
              className="m-chip-toggle m-press"
              aria-pressed={cumplio === o}
              style={{ height: 48 }}
              onClick={() => setCumplio(o)}
            >
              {o}
            </button>
          ))}
        </div>
      )}
      {paso === 2 && (
        <div className="m-stack">
          <span className="m-list-row-sub">Hambre</span>
          {escala(hambre, setHambre, "Hambre")}
          <span className="m-list-row-sub">Estrés</span>
          {escala(estres, setEstres, "Estrés")}
        </div>
      )}
      <div className="m-row" style={{ gap: 8 }}>
        {paso > 0 && (
          <button
            type="button"
            className="m-btn m-press"
            style={{ height: 48 }}
            onClick={() => setPaso(paso - 1)}
          >
            Atrás
          </button>
        )}
        <button
          type="button"
          className="m-btn m-press"
          data-variant="primary"
          style={{ flex: 1 }}
          onClick={() => {
            if (paso < 2) setPaso(paso + 1);
            else {
              registrar();
              cerrar(false);
              toast("Check-in de la semana guardado");
            }
          }}
        >
          {paso < 2 ? "Siguiente" : "Guardar check-in"}
        </button>
      </div>
    </Sheet>
  );
}

const TABS = [
  { id: "resumen", label: "Resumen", href: P.progreso },
  { id: "escaneos", label: "Escaneos", href: `${P.progreso}?vista=escaneos` },
  { id: "fotos", label: "Fotos", href: `${P.progreso}?vista=fotos` },
] as const;

function Tendencia({ vacio }: { vacio: boolean }) {
  const p = usePrototipo();
  const serie = p.peso && !vacio ? [...PESOS, p.peso] : PESOS;
  const W = 320;
  const H = 120;
  const min = Math.min(...serie);
  const max = Math.max(...serie);
  const pts = serie.map(
    (v, i) =>
      [
        (i / (serie.length - 1)) * W,
        8 + ((max - v) / (max - min || 1)) * (H - 16),
      ] as const,
  );
  const linea = pts
    .map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");
  const fin = pts.at(-1)!;
  return (
    <section
      className="m-card m-prog-trend"
      style={{ "--metric": "var(--m-accent)" } as React.CSSProperties}
      aria-label="Tendencia del peso"
    >
      <div className="m-prog-trend-head">
        <div style={{ minWidth: 0 }}>
          <span className="m-eyebrow">Peso · tendencia</span>
          <div className="m-prog-trend-value m-num">
            {vacio
              ? (p.peso ?? "—").toLocaleString("es-CR")
              : (p.peso ?? PESO.kg).toLocaleString("es-CR")}
            <small>kg</small>
          </div>
          <span
            className="m-prog-trend-delta m-num"
            data-tone={vacio ? undefined : "good"}
          >
            {vacio
              ? "Con 7 días de pesos verás la tendencia"
              : `−${Math.abs(PESO.cambio).toLocaleString("es-CR")} kg ${PESO.lapso} · vas bien`}
          </span>
        </div>
      </div>
      {!vacio && (
        <>
          <svg
            className="m-chart m-prog-chart"
            viewBox={`0 0 ${W} ${H}`}
            preserveAspectRatio="none"
            role="img"
            aria-label="Peso de 69,6 a 65,1 kg en 4 semanas"
          >
            <defs>
              <linearGradient id="p-grad" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor="var(--m-accent)"
                  stopOpacity="0.32"
                />
                <stop
                  offset="100%"
                  stopColor="var(--m-accent)"
                  stopOpacity="0"
                />
              </linearGradient>
            </defs>
            <path
              className="m-prog-chart-area"
              d={`${linea} L${W},${H} L0,${H} Z`}
              fill="url(#p-grad)"
            />
            <path d={linea} className="m-chart-line" pathLength={1} />
            <circle cx={fin[0]} cy={fin[1]} r="4.5" className="m-chart-dot" />
          </svg>
          <div className="m-prog-trend-axis m-num">
            <span>{PESO.desde}</span>
            <span>hoy</span>
          </div>
        </>
      )}
    </section>
  );
}

function Resumen() {
  const p = usePrototipo();
  const vacio = p.vacio("progreso");
  const [peso, setPeso] = useState(false);
  const [checkin, setCheckin] = useState(false);
  const pesos = vacio ? (p.peso ? 1 : 0) : 3;
  return (
    <div className="m-body m-stagger">
      <Tendencia vacio={vacio} />
      <Pista seccion="progreso" lado="above">
        <button
          type="button"
          className="m-btn m-press"
          data-variant="primary"
          data-block=""
          style={{ height: 48 }}
          onClick={() => setPeso(true)}
        >
          <Haptic />
          <Scale size={18} aria-hidden="true" />
          Registrar peso
        </button>
      </Pista>

      <section className="m-card" aria-labelledby="p-checkin">
        <span className="m-eyebrow">Check-in de la semana</span>
        <h2 id="p-checkin" className="m-card-title">
          {pesos >= 7
            ? "Listo para decidir"
            : `Te faltan ${7 - pesos} pesos esta semana`}
        </h2>
        <p className="m-sheet-text">
          Con 7 pesos comparamos tu promedio con el de la semana pasada y vemos
          si tu plan se ajusta. Son 3 preguntas cortas.
        </p>
        <div
          className="p-check-steps"
          aria-label={`${pesos} de 7 pesos`}
          role="img"
        >
          {Array.from({ length: 7 }, (_, i) => (
            <i key={i} data-on={i < pesos ? "" : undefined} />
          ))}
        </div>
        <button
          type="button"
          className="m-btn m-press"
          data-block=""
          style={{ height: 48 }}
          onClick={() => setCheckin(true)}
        >
          Hacer check-in · 2 min
        </button>
      </section>

      {!vacio && (
        <section className="m-card" aria-labelledby="p-comovas">
          <span id="p-comovas" className="m-eyebrow">
            Cómo vas · Método AMS
          </span>
          <div className="m-stack">
            <strong>21 semanas de progreso constante</strong>
            <p className="m-sheet-text">
              Es buen momento para rotar 1–2 ejercicios por sesión. Mantén los
              que mejor te funcionan.
            </p>
          </div>
        </section>
      )}
      <HojaPeso open={peso} onOpenChange={setPeso} />
      <HojaCheckin open={checkin} onOpenChange={setCheckin} />
    </div>
  );
}

function Escaneos() {
  const { vacio, pendiente } = usePrototipo();
  if (vacio("progreso"))
    return (
      <div className="m-body">
        <section className="m-card">
          <p className="m-sheet-text">
            Aún no hay escaneos. Toca «+» para importar tu InBody o anotar tus
            medidas.
          </p>
        </section>
      </div>
    );
  return (
    <div className="m-body m-stagger">
      {ESCANEOS.map((m) => (
        <button
          key={m.id}
          type="button"
          className="m-list-row m-press"
          onClick={() =>
            pendiente(
              `Escaneo del ${m.fecha}`,
              "El detalle del escaneo (cuerpo por segmentos, grasa y músculo) es la pantalla actual de Progreso › Escaneos, sin cambios.",
            )
          }
        >
          <span className="m-list-row-lead" aria-hidden="true">
            {m.fuente === "A mano" ? (
              <PencilLine size={18} />
            ) : (
              <ScanLine size={18} />
            )}
          </span>
          <span className="m-list-row-main">
            <span className="m-list-row-title">{m.fecha}</span>
            <span className="m-list-row-sub">
              {m.fuente} · {m.detalle}
            </span>
          </span>
          <ChevronRight size={18} className="m-chevron" aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}

function Fotos() {
  const { vacio, pendiente } = usePrototipo();
  return (
    <div className="m-body">
      <section className="m-card">
        <p className="m-sheet-text">
          {vacio("progreso")
            ? "Tus fotos son privadas: solo tú las ves. Toca «+» para subir la primera."
            : "4 fotos · última el 20 ago. Tus fotos son privadas: solo tú las ves."}
        </p>
        <button
          type="button"
          className="m-btn m-press"
          data-block=""
          onClick={() =>
            pendiente(
              "Comparar fotos",
              "El comparador de fotos es el de Progreso › Fotos, sin cambios.",
            )
          }
        >
          <Camera size={16} aria-hidden="true" />
          {vacio("progreso") ? "Subir una foto" : "Comparar fotos"}
        </button>
      </section>
    </div>
  );
}

function ProgresoDatos() {
  const vista = useSearchParams().get("vista") ?? "resumen";
  const { pendiente } = usePrototipo();
  const tab = vista === "escaneos" || vista === "fotos" ? vista : "resumen";
  return (
    <div className="m-screen">
      <Encabezado titulo="Progreso" subtitulo="Cómo vas" seccion="progreso" />
      <ModuleTabs label="Secciones de Progreso" tabs={TABS} active={tab} />
      {tab === "escaneos" ? (
        <Escaneos />
      ) : tab === "fotos" ? (
        <Fotos />
      ) : (
        <Resumen />
      )}
      {tab !== "resumen" && (
        <Fab
          label="Agregar a Progreso"
          actions={[
            {
              label: "Importar InBody",
              sub: "Foto o PDF del escaneo.",
              icon: Plus,
              onClick: () => pendiente("Importar InBody"),
            },
            {
              label: "Anotar medidas",
              sub: "Cintura, pecho, brazo…",
              icon: Scale,
              onClick: () => pendiente("Anotar medidas"),
            },
            {
              label: "Foto de progreso",
              sub: "Solo tú la ves.",
              icon: Camera,
              onClick: () => pendiente("Foto de progreso"),
            },
          ]}
        />
      )}
    </div>
  );
}

export function PantallaProgreso() {
  return (
    <Seccion id="progreso">
      <ProgresoDatos />
    </Seccion>
  );
}
