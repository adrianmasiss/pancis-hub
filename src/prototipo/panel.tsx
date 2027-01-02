"use client";

import { ArrowUpRight, RotateCcw } from "lucide-react";
import { Sheet } from "@/mobile/ui/sheet";
import { Segmented, Switch } from "@/mobile/ui/controls";
import {
  SECCIONES,
  usePrototipo,
  type Acabado,
  type EstadoSeccion,
} from "./estado";
import { P } from "./rutas";
import { ACABADOS, DISENOS, MOVS, PIELES, PIEZAS_ACABADO } from "./variantes";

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
  const valores = Object.values(p.acabados);
  const todas = valores.every((v) => v === valores[0]) ? valores[0] : null;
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
        <section className="m-stack" aria-labelledby="p-panel-acabado">
          <h3 id="p-panel-acabado" className="m-eyebrow">
            Rediseño de lo elegido
          </h3>
          <div className="m-stack p-panel-diseno">
            <span className="m-list-row-sub">Las cinco piezas a la vez</span>
            <Segmented
              label="Rediseño de las cinco piezas"
              value={todas ?? ("" as Acabado)}
              onChange={(x) =>
                p.set({
                  acabados: {
                    cambiar: x,
                    cardio: x,
                    opciones: x,
                    explorar: x,
                    primeruso: x,
                  },
                })
              }
              options={ACABADOS.map((o) => ({
                value: o.value,
                label: o.label,
              }))}
            />
            <span className="m-sub">
              {ACABADOS.find((o) => o.value === (todas ?? "elegido"))?.idea}.
            </span>
          </div>
          {PIEZAS_ACABADO.map((d) => (
            <div key={d.id} className="m-stack p-panel-diseno">
              <div className="m-row" style={{ gap: 8 }}>
                <span className="m-list-row-title" style={{ flex: 1 }}>
                  {d.nombre}
                </span>
                <button
                  type="button"
                  className="m-chip-toggle m-press p-chip-ico"
                  onClick={() => onIr(d.href)}
                >
                  Ver
                  <ArrowUpRight size={14} aria-hidden="true" />
                </button>
              </div>
              <Segmented
                label={`Rediseño de ${d.nombre}`}
                value={p.acabados[d.id]}
                onChange={(x) =>
                  p.set((s) => ({ acabados: { ...s.acabados, [d.id]: x } }))
                }
                options={ACABADOS.map((o) => ({
                  value: o.value,
                  label: o.label,
                }))}
              />
            </div>
          ))}
        </section>

        <section className="m-stack" aria-labelledby="p-panel-mov">
          <h3 id="p-panel-mov" className="m-eyebrow">
            Movimiento y detalle
          </h3>
          <div className="m-stack p-panel-diseno">
            <Segmented
              label="Movimiento y detalle"
              value={p.mov}
              onChange={(x) => p.set({ mov: x })}
              options={MOVS.map((o) => ({ value: o.value, label: o.label }))}
            />
            <span className="m-sub">
              {MOVS.find((o) => o.value === p.mov)?.idea}. Se combina con
              cualquier piel.
            </span>
            <span className="m-list-row-sub">Cámara lenta</span>
            <Segmented
              label="Cámara lenta"
              value={p.lento}
              onChange={(x) => p.set({ lento: x })}
              options={[
                { value: "1", label: "Normal" },
                { value: "0.5", label: "½ velocidad" },
                { value: "0.25", label: "¼ velocidad" },
              ]}
            />
          </div>
        </section>

        <section className="m-stack" aria-labelledby="p-panel-piel">
          <h3 id="p-panel-piel" className="m-eyebrow">
            Piel de los componentes
          </h3>
          <div className="m-stack p-panel-diseno">
            <Segmented
              label="Piel de los componentes"
              value={p.piel}
              onChange={(x) => p.set({ piel: x })}
              options={PIELES.map((o) => ({ value: o.value, label: o.label }))}
            />
            <span className="m-sub">
              {PIELES.find((o) => o.value === p.piel)?.idea}. Cambia toda la
              app; el orden de las pantallas es el mismo.
            </span>
          </div>
        </section>

        <section className="m-stack" aria-labelledby="p-panel-disenos">
          <h3 id="p-panel-disenos" className="m-eyebrow">
            Diseños para elegir
          </h3>
          {DISENOS.map((d) => {
            const v = p.disenos[d.id];
            const idea = d.opciones.find((o) => o.value === v)?.idea;
            return (
              <div key={d.id} className="m-stack p-panel-diseno">
                <div className="m-row" style={{ gap: 8 }}>
                  <span className="m-list-row-title" style={{ flex: 1 }}>
                    {d.nombre}
                    <small
                      className="m-list-row-sub"
                      style={{ display: "block" }}
                    >
                      {d.donde}
                    </small>
                  </span>
                  <button
                    type="button"
                    className="m-chip-toggle m-press p-chip-ico"
                    onClick={() => {
                      onIr(d.href);
                      if (d.id === "copiloto")
                        window.setTimeout(
                          () => p.abrir({ tipo: "preguntar", seccion: "hoy" }),
                          400,
                        );
                    }}
                  >
                    Ver
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </button>
                </div>
                <Segmented
                  label={`Diseño de ${d.nombre}`}
                  value={v}
                  onChange={(x) =>
                    p.set((s) => ({ disenos: { ...s.disenos, [d.id]: x } }))
                  }
                  options={d.opciones.map((o) => ({
                    value: o.value,
                    label: o.label,
                  }))}
                />
                {idea && <span className="m-sub">{idea}</span>}
              </div>
            );
          })}
        </section>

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
