"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  Activity,
  Bike,
  Footprints,
  HeartPulse,
  Plus,
  Waves,
} from "lucide-react";
import { triggerHaptic } from "@/lib/haptics";
import { Stepper } from "@/mobile/ui/controls";
import { Ring } from "@/mobile/ui/display";
import { Haptic } from "@/mobile/ui/haptic";
import { Sheet } from "@/mobile/ui/sheet";
import { usePrototipo } from "../estado";
import { Bisel } from "../piezas";

/** La meta del Método AMS que ya muestra la app: 2–3 sesiones por semana. */
const META = { min: 2, max: 3 };

const TIPOS = [
  { id: "Caminar", icon: Footprints },
  { id: "Correr", icon: Activity },
  { id: "Bici", icon: Bike },
  { id: "Nadar", icon: Waves },
  { id: "Otro", icon: HeartPulse },
] as const;

function faltan(n: number) {
  const f = Math.max(0, META.min - n);
  return f === 0
    ? "Meta cumplida esta semana"
    : `Te ${f === 1 ? "falta 1 sesión" : `faltan ${f} sesiones`} para la meta`;
}

/** Registrar cardio: tipo y minutos. No cambia el plan; se puede deshacer. */
function HojaCardio({
  open,
  onOpenChange,
  tipo,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  tipo: string;
}) {
  const p = usePrototipo();
  const [elegido, setElegido] = useState(tipo);
  const [min, setMin] = useState(30);
  const [abierto, setAbierto] = useState(open);
  if (open !== abierto) {
    setAbierto(open);
    if (open) setElegido(tipo);
  }
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Registrar cardio"
      description="Cuenta para la meta de la semana."
    >
      <div className="m-chips" role="group" aria-label="Tipo de cardio">
        {TIPOS.map(({ id, icon: Icon }) => (
          <button
            key={id}
            type="button"
            className="m-chip-toggle m-press p-chip-ico"
            aria-pressed={elegido === id}
            style={{ height: 44 }}
            onClick={() => setElegido(id)}
          >
            <Icon size={16} aria-hidden="true" />
            {id}
          </button>
        ))}
      </div>
      <div className="m-pref-card">
        <div className="m-pref-row">
          <span className="m-pref-label">Duración</span>
          <Stepper
            label="Duración"
            value={min}
            onChange={setMin}
            step={5}
            min={5}
            max={240}
            unit="min"
          />
        </div>
      </div>
      <button
        type="button"
        className="m-btn m-press"
        data-variant="primary"
        data-block=""
        onClick={() => {
          triggerHaptic("success");
          p.registrar();
          p.set((d) => ({ cardio: [...d.cardio, { tipo: elegido, min }] }));
          onOpenChange(false);
          toast(`${elegido} · ${min} min registrado`, {
            action: {
              label: "Deshacer",
              onClick: () => p.set((d) => ({ cardio: d.cardio.slice(0, -1) })),
            },
          });
        }}
      >
        Guardar
      </button>
    </Sheet>
  );
}

export function Cardio() {
  const p = usePrototipo();
  const [hoja, setHoja] = useState(false);
  const [tipo, setTipo] = useState<string>("Caminar");
  const n = p.cardio.length;
  const abrir = (t = "Caminar") => {
    setTipo(t);
    setHoja(true);
  };
  const ultimo = p.cardio.at(-1);

  let tarjeta;
  if (p.disenos.cardio === "a") {
    tarjeta = (
      <Bisel>
        <div className="p-cardio-anillo">
          <Ring
            value={n / META.max}
            size={64}
            stroke={6}
            label={`${n} de ${META.min}–${META.max} sesiones`}
          >
            <span className="p-cardio-num">
              {n}
              <small>/{META.max}</small>
            </span>
          </Ring>
          <div className="m-stack" style={{ gap: 4, minWidth: 0 }}>
            <span className="m-eyebrow" data-tone="accent">
              Cardio · esta semana
            </span>
            <h2 className="m-card-title" style={{ fontSize: 17 }}>
              Meta: {META.min}–{META.max} sesiones
            </h2>
            <p className="m-sub">{faltan(n)}</p>
          </div>
          <button
            type="button"
            className="p-mas m-press"
            aria-label="Registrar cardio"
            onClick={() => abrir()}
          >
            <Haptic />
            <Plus size={22} aria-hidden="true" />
          </button>
        </div>
        {ultimo && (
          <p className="m-sub m-num">
            Último: {ultimo.tipo} · {ultimo.min} min
          </p>
        )}
      </Bisel>
    );
  } else if (p.disenos.cardio === "b") {
    tarjeta = (
      <section className="m-card p-cardio-toque" aria-labelledby="p-cardio">
        <div
          className="m-row"
          style={{ justifyContent: "space-between", alignItems: "baseline" }}
        >
          <h2 id="p-cardio" className="m-card-title" style={{ fontSize: 17 }}>
            Cardio
          </h2>
          <span className="m-sub m-num">
            {n} de {META.min}–{META.max} esta semana
          </span>
        </div>
        <div className="p-tramos" aria-hidden="true">
          {Array.from({ length: META.max }, (_, i) => (
            <i key={i} data-on={i < n ? "" : undefined} />
          ))}
        </div>
        <div className="p-tipos" role="group" aria-label="Agregar cardio">
          {TIPOS.filter((t) => t.id !== "Nadar").map(({ id, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className="p-tipo m-press"
              onClick={() => abrir(id)}
            >
              <Haptic />
              <Icon size={20} aria-hidden="true" />
              {id}
            </button>
          ))}
        </div>
        <p className="m-sub">{faltan(n)}</p>
      </section>
    );
  } else {
    tarjeta = (
      <section className="m-card" aria-labelledby="p-cardio">
        <div
          className="m-row"
          style={{ justifyContent: "space-between", alignItems: "flex-start" }}
        >
          <div className="m-stack" style={{ gap: 4 }}>
            <span className="m-eyebrow" data-tone="accent">
              Cardio · esta semana
            </span>
            <h2 id="p-cardio" className="m-card-title">
              {p.vacio("entrenar")
                ? `Meta: ${META.min}–${META.max} sesiones`
                : `${n} de ${META.min}–${META.max} sesiones`}
            </h2>
            <p className="m-sub">{faltan(n)}</p>
          </div>
          <HeartPulse size={26} aria-hidden="true" />
        </div>
        <button
          type="button"
          className="m-btn m-press"
          data-block=""
          onClick={() => abrir()}
        >
          <Plus size={16} aria-hidden="true" />
          Registrar cardio
        </button>
      </section>
    );
  }

  return (
    <>
      {tarjeta}
      <HojaCardio open={hoja} onOpenChange={setHoja} tipo={tipo} />
    </>
  );
}
