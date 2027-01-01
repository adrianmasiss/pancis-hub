"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  Barcode,
  Camera,
  ChevronDown,
  ChevronRight,
  Copy,
  Droplet,
  FileDown,
  History,
  MapPin,
  MessageCircle,
  Search,
  Sparkles,
  Undo2,
  Upload,
} from "lucide-react";
import { triggerHaptic } from "@/lib/haptics";
import { ModuleTabs } from "@/mobile/shell/module-tabs";
import { CheckCircle } from "@/mobile/ui/controls";
import { Bar } from "@/mobile/ui/display";
import { Fab } from "@/mobile/ui/fab";
import { FoodThumb } from "@/mobile/ui/food-thumb";
import { Haptic } from "@/mobile/ui/haptic";
import { gramos, kcal, litros } from "@/mobile/screens/nutrition/format";
import { TRES } from "@/mobile/screens/nutrition/macro-split";
import { MacroRing } from "@/mobile/screens/nutrition/macro-ring";
import {
  ALIMENTOS,
  COMIDAS,
  HISTORIAL_COMIDA,
  METAS,
  type EjemploAlimento,
} from "../datos";
import { usePrototipo } from "../estado";
import { P } from "../rutas";
import { Encabezado, Pista, Seccion } from "../ui";
import { ExplorarInicio, HerramientaExplorar } from "./explorar";

/** Agua en una fila: la tarjeta de agua de la app (water.tsx). */
export function AguaFila() {
  const p = usePrototipo();
  const ratio = Math.min(1, p.aguaMl / METAS.aguaMl);
  const add = (n: number) => {
    triggerHaptic("light");
    p.registrar();
    p.set((d) => ({ aguaMl: d.aguaMl + n }));
  };
  return (
    <section className="m-card" aria-label="Agua">
      <div className="m-water">
        <div className="m-water-row">
          <span className="m-water-icon" aria-hidden="true">
            <Droplet size={17} fill="currentColor" />
          </span>
          <div className="m-water-text">
            <span className="m-water-label">Agua</span>
            <span className="m-water-amount m-num">
              {litros(p.aguaMl)}
              <small> / {litros(METAS.aguaMl)} L</small>
            </span>
          </div>
          {p.aguaMl > 0 && (
            <button
              type="button"
              className="m-water-undo m-press"
              aria-label="Quitar el último registro de agua"
              onClick={() =>
                p.set((d) => ({ aguaMl: Math.max(0, d.aguaMl - 250) }))
              }
            >
              <Haptic />
              <Undo2 size={15} aria-hidden="true" />
            </button>
          )}
          {[250, 500].map((n) => (
            <button
              key={n}
              type="button"
              className="m-water-add m-press"
              data-variant={n === 250 ? "fill" : "line"}
              aria-label={`Agregar ${n} ml de agua`}
              onClick={() => add(n)}
            >
              <Haptic />+{n}
            </button>
          ))}
        </div>
        <div
          className="m-water-tank"
          role="progressbar"
          aria-label="Agua del día"
          aria-valuemin={0}
          aria-valuemax={METAS.aguaMl}
          aria-valuenow={p.aguaMl}
        >
          <div className="m-water-fill" style={{ width: `${ratio * 100}%` }}>
            <svg
              className="m-water-wave"
              viewBox="0 0 40 48"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path d="M0 0 H20 C28 6 12 12 20 18 C28 24 12 30 20 36 C28 42 12 46 20 48 H0 Z" />
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
}

const TABS = [
  { id: "hoy", label: "Hoy", href: P.nutricion },
  { id: "plan", label: "Mi plan", href: `${P.nutricion}?vista=plan` },
  { id: "explorar", label: "Explorar", href: `${P.nutricion}?vista=explorar` },
  {
    id: "historial",
    label: "Historial",
    href: `${P.nutricion}?vista=historial`,
  },
] as const;

const MACROS4 = [
  { label: "Proteína", meta: METAS.proteina, color: "var(--m-protein)" },
  {
    label: "Carbohidratos",
    meta: METAS.carbohidratos,
    color: "var(--m-carbs)",
  },
  { label: "Grasas", meta: METAS.grasas, color: "var(--m-fat)" },
  { label: "Fibra", meta: METAS.fibra, color: "var(--m-fiber)" },
];

/**
 * Los alimentos de la comida con sus kcal y un anillo por macro: la tabla
 * que la app muestra al abrir una comida (m-ing), con su total.
 */
function TablaAlimentos({ id }: { id: string }) {
  const filas = ALIMENTOS[id] ?? [];
  const metas = {
    proteinG: METAS.proteina,
    carbohydrateG: METAS.carbohidratos,
    fatG: METAS.grasas,
  };
  const valor = (a: EjemploAlimento) => ({
    proteinG: a.p,
    carbohydrateG: a.c,
    fatG: a.gr,
  });
  const total = filas.reduce(
    (t, a) => ({
      kcal: t.kcal + a.kcal,
      proteinG: t.proteinG + a.p,
      carbohydrateG: t.carbohydrateG + a.c,
      fatG: t.fatG + a.gr,
    }),
    { kcal: 0, proteinG: 0, carbohydrateG: 0, fatG: 0 },
  );
  return (
    <>
      <div className="m-ing m-ing-head" aria-hidden="true">
        <span>Ingrediente</span>
        <span>kcal</span>
        {TRES.map((m) => (
          <span key={m.key} style={{ color: m.color }}>
            {m.short.charAt(0)}
          </span>
        ))}
      </div>
      <ul className="m-ing-list">
        {filas.map((a) => (
          <li key={a.nombre} className="m-ing">
            <span className="m-ing-name">
              <FoodThumb foodGroup={a.grupo} size={34} />
              <span className="m-ing-text">
                <span>{a.nombre}</span>
                <small>
                  <span className="m-num">{gramos(a.g)}</span> g
                </small>
              </span>
            </span>
            <span className="m-num">{kcal(a.kcal)}</span>
            {TRES.map((m) => (
              <MacroRing
                key={m.key}
                value={valor(a)[m.key as keyof typeof metas]}
                goal={metas[m.key as keyof typeof metas]}
                color={m.color}
                label={m.label}
              />
            ))}
          </li>
        ))}
      </ul>
      <div className="m-ing m-ing-total">
        <span>Total</span>
        <span className="m-num">{kcal(total.kcal)}</span>
        {TRES.map((m) => (
          <span key={m.key} className="m-num" style={{ color: m.color }}>
            {gramos(total[m.key as keyof typeof metas])}
          </span>
        ))}
      </div>
    </>
  );
}

function SinPlan() {
  const p = usePrototipo();
  return (
    <div className="m-body m-stagger">
      <section className="m-card" data-glow="">
        <div className="m-eyebrow" data-tone="accent">
          Sin plan todavía
        </div>
        <h2 className="m-card-title">Tu plan de comidas</h2>
        <p className="m-sheet-text">
          Te recomendamos crearlo con el Método AMS: 5 preguntas sobre tu
          objetivo, tus comidas y tu horario. Si ya tienes el de tu
          nutricionista, súbelo.
        </p>
        <button
          type="button"
          className="m-btn m-press"
          data-variant="primary"
          data-block=""
          onClick={() => {
            p.marcarPaso("plan");
            p.pendiente(
              "Crear mi plan",
              "El cuestionario del plan con el Método AMS, sin cambios. Al terminar vuelves a Mi plan con tu plan listo.",
            );
          }}
        >
          <Sparkles size={18} aria-hidden="true" />
          Crear mi plan
        </button>
        <button
          type="button"
          className="m-btn m-press"
          data-variant="ghost"
          data-block=""
          onClick={() =>
            p.pendiente(
              "Subir el plan de mi nutricionista",
              "Subir un PDF o una foto del plan, sin cambios.",
            )
          }
        >
          <Upload size={16} aria-hidden="true" />
          Subir el de mi nutricionista
        </button>
      </section>
      <AguaFila />
    </div>
  );
}

function Comidas() {
  const p = usePrototipo();
  const [abierta, setAbierta] = useState<string | null>(null);
  if (p.vacio("nutricion")) return <SinPlan />;
  const hechas = COMIDAS.filter((c) => p.comidas.includes(c.id));
  const consumido = hechas.reduce((t, c) => t + c.kcal, 0);
  const restantes = Math.max(0, METAS.kcal - consumido);
  const fr = consumido / METAS.kcal;
  const toggle = (id: string, nombre: string) => {
    const hecha = p.comidas.includes(id);
    p.registrar();
    p.set((d) => ({
      comidas: hecha ? d.comidas.filter((x) => x !== id) : [...d.comidas, id],
    }));
    if (!hecha)
      toast(`${nombre}: marcada`, {
        action: {
          label: "Deshacer",
          onClick: () =>
            p.set((d) => ({ comidas: d.comidas.filter((x) => x !== id) })),
        },
      });
  };
  return (
    <div className="m-body m-stagger">
      <section
        className="m-card m-nutri-sum"
        data-glow=""
        aria-label="Resumen del día"
        data-numeros=""
      >
        <div className="m-nutri-sum-big">
          <span className="m-num">{kcal(restantes)}</span>
          <small>kcal restantes</small>
        </div>
        <Bar value={fr} color="var(--m-accent)" />
        <div className="m-nutri-sum-foot">
          <span>
            <strong className="m-num">{kcal(consumido)}</strong> consumidas
          </span>
          <span>
            Meta <strong className="m-num">{kcal(METAS.kcal)}</strong> kcal
          </span>
        </div>
        <dl className="m-nutri-sum-macros">
          {MACROS4.map((m) => (
            <div key={m.label} className="m-nutri-sum-macro">
              <dt>
                <span
                  className="m-dot"
                  style={{ background: m.color }}
                  aria-hidden="true"
                />
                {m.label}
              </dt>
              <dd className="m-nutri-sum-value m-num">
                <strong>{Math.round(m.meta * fr)}</strong>
                <small> / {m.meta} g</small>
              </dd>
              <dd className="m-nutri-sum-bar">
                <Bar value={fr} color={m.color} />
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="m-stack" aria-labelledby="p-plan-title">
        <div className="m-row m-plan-head">
          <div className="m-plan-head-text">
            <h2 id="p-plan-title" className="m-section">
              Comidas de hoy
            </h2>
            <p className="m-plan-sum">
              <strong className="m-num">{kcal(restantes)}</strong> kcal por
              comer · <strong className="m-num">{hechas.length}</strong> de{" "}
              {COMIDAS.length} hechas
            </p>
          </div>
        </div>
        <ul className="m-day-list">
          {COMIDAS.map((c, i) => {
            const hecha = p.comidas.includes(c.id);
            const head = (
              <div className="m-plan-meal-head">
                <button
                  type="button"
                  className="m-plan-meal-toggle m-press"
                  aria-expanded={abierta === c.id}
                  onClick={() => setAbierta(abierta === c.id ? null : c.id)}
                >
                  <FoodThumb foodGroup={c.grupo} size={52} />
                  <span className="m-plan-meal-main">
                    <span className="m-meal-meta">
                      <span className="m-num">{c.hora}</span> · {c.tipo}
                    </span>
                    <span className="m-plan-meal-title">{c.nombre}</span>
                    <span className="m-plan-meal-kcal">
                      <span className="m-num">{kcal(c.kcal)}</span>
                      <small>kcal</small>
                      <ChevronDown
                        className="m-chevron m-disclosure-chevron"
                        size={15}
                        aria-hidden="true"
                      />
                    </span>
                  </span>
                </button>
                <CheckCircle
                  checked={hecha}
                  label={
                    hecha
                      ? `Desmarcar ${c.nombre}`
                      : `Marcar ${c.nombre} como comida`
                  }
                  onToggle={() => toggle(c.id, c.nombre)}
                />
              </div>
            );
            return (
              <li key={c.id} className="m-day-item">
                <div
                  className="m-plan-meal"
                  data-open={abierta === c.id ? "" : undefined}
                  data-done={hecha ? "" : undefined}
                >
                  {i === 0 ? <Pista seccion="nutricion">{head}</Pista> : head}
                  <div className="m-disclosure-body" inert={abierta !== c.id}>
                    <div>
                      <div className="m-plan-meal-body">
                        <TablaAlimentos id={c.id} />
                        <div className="m-meal-tools">
                          <button
                            type="button"
                            className="m-btn m-press"
                            onClick={() =>
                              p.pendiente(
                                "Cambiar solo hoy",
                                "Sustituir un alimento solo por hoy, con el antes y el después: la hoja actual de la comida, sin cambios.",
                              )
                            }
                          >
                            Cambiar solo hoy
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <AguaFila />

      <Fab
        label="Agregar comida al día"
        actions={[
          {
            label: "Buscar alimento",
            sub: "De tu biblioteca, para hoy.",
            icon: Search,
            onClick: () => p.pendiente("Buscar alimento"),
          },
          {
            label: "Escanear código",
            sub: "El código de barras del empaque.",
            icon: Barcode,
            onClick: () => p.pendiente("Escanear código"),
          },
          {
            label: "Foto del plato",
            sub: "La IA estima lo que hay.",
            icon: Camera,
            tone: "ia",
            onClick: () => p.pendiente("Foto del plato"),
          },
          {
            label: "Comer fuera",
            sub: "Platos de restaurantes.",
            icon: MapPin,
            onClick: () => p.pendiente("Comer fuera"),
          },
        ]}
      />
    </div>
  );
}

function MiPlan() {
  const p = usePrototipo();
  if (p.vacio("nutricion")) return <SinPlan />;
  const filas = [
    {
      icon: MessageCircle,
      label: "Cambiar algo del plan",
      sub: "Pídelo en el chat; ves el antes y el después",
      onClick: () => p.abrir({ tipo: "preguntar", seccion: "nutricion" }),
    },
    {
      icon: FileDown,
      label: "Descargar PDF",
      sub: "Para imprimir o compartir",
      onClick: () => p.pendiente("Descargar PDF"),
    },
    {
      icon: History,
      label: "Versiones",
      sub: "3 versiones · la actual desde el 12 dic",
      onClick: () => p.pendiente("Versiones del plan"),
    },
    {
      icon: Upload,
      label: "Crear otro o subir el de tu nutricionista",
      sub: "El plan actual queda guardado",
      onClick: () => p.pendiente("Crear o subir un plan"),
    },
  ];
  return (
    <div className="m-body m-stagger">
      <section className="m-card" data-glow="">
        <span className="m-eyebrow" data-tone="accent">
          Plan activo · Método AMS
        </span>
        <h2 className="m-card-title">
          Recomposición · {kcal(METAS.kcal)} kcal
        </h2>
        <p className="m-sub">
          {COMIDAS.length} comidas · {METAS.proteina} g de proteína · versión 3
        </p>
      </section>
      <ul
        className="m-stack"
        style={{ listStyle: "none", margin: 0, padding: 0 }}
        aria-label="Comidas del plan"
      >
        {COMIDAS.map((c) => (
          <li key={c.id}>
            <button
              type="button"
              className="m-list-row m-press"
              onClick={() =>
                p.pendiente(
                  c.nombre,
                  "La comida con sus alimentos y gramos: la ficha actual del plan, sin cambios.",
                )
              }
            >
              <span className="m-list-row-lead m-num">{c.hora}</span>
              <span className="m-list-row-main">
                <span className="m-list-row-title">{c.nombre}</span>
                <span className="m-list-row-sub">{c.tipo}</span>
              </span>
              <span className="m-list-row-trail m-num">
                {kcal(c.kcal)} kcal
              </span>
            </button>
          </li>
        ))}
      </ul>
      <section className="m-pref-group" aria-labelledby="p-plan-mas">
        <h2 id="p-plan-mas" className="m-eyebrow m-pref-title">
          Tu plan
        </h2>
        <div className="m-pref-card">
          {filas.map(({ icon: Icon, label, sub, onClick }) => (
            <button
              key={label}
              type="button"
              className="m-pref-row m-press"
              onClick={onClick}
              style={{ width: "100%", textAlign: "left" }}
            >
              <Icon size={18} aria-hidden="true" style={{ flex: "none" }} />
              <span className="m-pref-label" style={{ flex: 1 }}>
                {label}
                <small className="m-list-row-sub" style={{ display: "block" }}>
                  {sub}
                </small>
              </span>
              <ChevronRight
                size={18}
                className="m-chevron"
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

function Historial() {
  const p = usePrototipo();
  if (p.vacio("nutricion"))
    return (
      <div className="m-body">
        <section className="m-card">
          <p className="m-sheet-text">Aquí verás lo que comiste cada día.</p>
        </section>
      </div>
    );
  return (
    <div className="m-body m-stagger">
      {HISTORIAL_COMIDA.map((d) => (
        <button
          key={d.id}
          type="button"
          className="m-list-row m-press"
          onClick={() =>
            p.pendiente(d.fecha, "El día completo del historial, sin cambios.")
          }
        >
          <span className="m-list-row-main">
            <span className="m-list-row-title">{d.fecha}</span>
            <span className="m-list-row-sub m-num">{d.detalle}</span>
          </span>
          <ChevronRight size={18} className="m-chevron" aria-hidden="true" />
        </button>
      ))}
      <button
        type="button"
        className="m-btn m-press"
        data-block=""
        style={{ height: 48 }}
        onClick={() =>
          p.pendiente(
            "Copiar un día",
            "Copiar las comidas de un día pasado a hoy, sin cambios.",
          )
        }
      >
        <Copy size={16} aria-hidden="true" />
        Copiar un día a hoy
      </button>
    </div>
  );
}

function NutricionDatos() {
  const params = useSearchParams();
  const vista = params.get("vista") ?? "hoy";
  const p = usePrototipo();
  if (vista === "explorar" && params.get("h"))
    return <HerramientaExplorar params={new URLSearchParams(params)} />;
  const tab =
    vista === "plan" || vista === "explorar" || vista === "historial"
      ? vista
      : "hoy";
  const hechas = p.comidas.length;
  return (
    <div className="m-screen">
      <Encabezado
        titulo="Nutrición"
        subtitulo={
          p.vacio("nutricion")
            ? "Sin plan"
            : `${hechas} de ${COMIDAS.length} comidas`
        }
        seccion="nutricion"
      />
      <ModuleTabs label="Secciones de Nutrición" tabs={TABS} active={tab} />
      {tab === "plan" ? (
        <MiPlan />
      ) : tab === "explorar" ? (
        <ExplorarInicio />
      ) : tab === "historial" ? (
        <Historial />
      ) : (
        <Comidas />
      )}
    </div>
  );
}

export function PantallaNutricion() {
  return (
    <Seccion id="nutricion">
      <NutricionDatos />
    </Seccion>
  );
}
