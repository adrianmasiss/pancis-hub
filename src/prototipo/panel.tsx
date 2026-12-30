"use client";

import { RotateCcw } from "lucide-react";
import { Sheet } from "@/mobile/ui/sheet";
import { Segmented, Switch } from "@/mobile/ui/controls";
import { SECCIONES, usePrototipo, type EstadoSeccion } from "./estado";
import { P } from "./rutas";

const ESTADOS: { value: EstadoSeccion; label: string }[] = [
  { value: "normal", label: "Normal" },
  { value: "cargando", label: "Cargando" },
  { value: "error", label: "Error" },
  { value: "vacio", label: "Vacío" },
];

/** Panel de prueba: solo existe en el prototipo. */
export function PanelPrueba({
  open,
  onOpenChange,
  onIr,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onIr: (href: string) => void;
}) {
  const p = usePrototipo();
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Panel de prueba"
      description="Solo en el prototipo. Nada de esto toca la base."
    >
      <div
        className="m-stack"
        style={{ gap: 14, maxHeight: "60svh", overflowY: "auto" }}
      >
        <section className="m-stack">
          <h3 className="m-eyebrow">Cuenta</h3>
          <Segmented
            label="Cuenta"
            value={p.cuenta}
            onChange={p.ponerCuenta}
            options={[
              { value: "datos", label: "Con datos" },
              { value: "nueva", label: "Nueva" },
            ]}
          />
        </section>

        <div className="m-pref-card">
          <div className="m-pref-row">
            <span className="m-pref-label">
              Sin conexión
              <small className="m-list-row-sub" style={{ display: "block" }}>
                Muestra «Sin conexión · 2 por enviar»
              </small>
            </span>
            <Switch
              label="Sin conexión"
              checked={p.sinConexion}
              onCheckedChange={p.ponerConexion}
            />
          </div>
        </div>

        <section className="m-stack">
          <h3 className="m-eyebrow">Estado de cada sección</h3>
          {SECCIONES.map((s) => (
            <div key={s.id} className="m-stack" style={{ gap: 6 }}>
              <span className="m-list-row-sub">{s.nombre}</span>
              <Segmented
                label={`Estado de ${s.nombre}`}
                value={p.secciones[s.id]}
                onChange={(v) => p.ponerSeccion(s.id, v)}
                options={ESTADOS}
              />
            </div>
          ))}
        </section>

        <section className="m-stack">
          <h3 className="m-eyebrow">Primer uso</h3>
          <button
            type="button"
            className="m-btn m-press"
            data-block=""
            onClick={() => {
              p.reiniciarPrimerUso();
              onIr(P.registro);
            }}
          >
            <RotateCcw size={16} aria-hidden="true" />
            Reiniciar primer uso
          </button>
          <div className="m-row" style={{ gap: 8, flexWrap: "wrap" }}>
            {[
              ["Registro", P.registro],
              ["Recorrido", P.recorrido],
              ["Cuestionario", P.cuestionario],
              ["Bienvenida", P.bienvenida],
            ].map(([label, href]) => (
              <button
                key={href}
                type="button"
                className="m-chip-toggle m-press"
                onClick={() => onIr(href!)}
              >
                {label}
              </button>
            ))}
          </div>
        </section>
      </div>
    </Sheet>
  );
}
