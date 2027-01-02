"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  Flame,
  Moon,
  Plane,
  Play,
  SlidersHorizontal,
  Sparkles,
  Utensils,
  Wine,
} from "lucide-react";
import { triggerHaptic } from "@/lib/haptics";
import { Bar, Ring } from "@/mobile/ui/display";
import { Haptic } from "@/mobile/ui/haptic";
import { Sheet } from "@/mobile/ui/sheet";
import { kcal, litros } from "@/mobile/screens/nutrition/format";
import { WeekStrip } from "@/mobile/screens/training/week";
import {
  COMIDAS,
  EJERCICIOS,
  HOY,
  METAS,
  PESO,
  RUTINA,
  SEMANA,
  USUARIO,
} from "../datos";
import { usePrototipo, type PasoId } from "../estado";
import { P } from "../rutas";
import { Bisel, Comparador, Isla } from "../piezas";
import { ComoFunciona, Ir, Pista, Seccion } from "../ui";
import { HojaPeso } from "./progreso";
import { HoyEstilo } from "./hoy-estilos";

const MACROS_HOY = [
  {
    label: "Proteína",
    meta: METAS.proteina,
    color: "var(--m-protein)",
    key: "p",
  },
  {
    label: "Carbohidratos",
    meta: METAS.carbohidratos,
    color: "var(--m-carbs)",
    key: "c",
  },
  { label: "Grasas", meta: METAS.grasas, color: "var(--m-fat)", key: "g" },
] as const;

const PASOS: { id: PasoId; texto: string; href: string }[] = [
  { id: "perfil", texto: "Completar tu perfil", href: P.cuestionario },
  {
    id: "rutina",
    texto: "Elegir tu rutina",
    href: `${P.entrenar}?vista=rutinas`,
  },
  {
    id: "plan",
    texto: "Crear tu plan de comidas",
    href: `${P.nutricion}?vista=plan`,
  },
  { id: "peso", texto: "Registrar tu peso", href: P.progreso },
  { id: "sesion", texto: "Hacer tu primera sesión", href: P.entrenar },
];

/** «Primeros pasos»: desaparece al completarse (Zeigarnik: se ve cuánto falta). */
function PrimerosPasos() {
  const { pasos } = usePrototipo();
  const hechos = PASOS.filter((p) => pasos[p.id]).length;
  if (hechos === PASOS.length) return null;
  return (
    <section className="m-card" aria-labelledby="p-pasos">
      <div className="m-home-row">
        <span id="p-pasos" className="m-home-card-title">
          Primeros pasos
        </span>
        <span className="m-sub m-num">
          {hechos} de {PASOS.length}
        </span>
      </div>
      <Bar value={hechos / PASOS.length} color="var(--m-accent)" />
      <ol className="p-pasos">
        {PASOS.map((p) => (
          <li key={p.id}>
            <Ir
              href={p.href}
              className="p-paso m-press"
              data-done={pasos[p.id] ? "" : undefined}
            >
              <span className="p-paso-dot" aria-hidden="true">
                {pasos[p.id] && <Check size={14} strokeWidth={3} />}
              </span>
              <span className="p-paso-text">
                {p.texto}
                <span className="sr-only">{pasos[p.id] ? " (hecho)" : ""}</span>
              </span>
              {!pasos[p.id] && (
                <ChevronRight
                  size={18}
                  className="m-chevron"
                  aria-hidden="true"
                />
              )}
            </Ir>
          </li>
        ))}
      </ol>
    </section>
  );
}

const CAMBIOS = [
  {
    id: "deporte",
    label: "Hice deporte extra",
    corto: "+300 kcal",
    icon: Flame,
    antes: "2.091 kcal",
    despues: "2.391 kcal",
    nota: "+300 kcal solo hoy, en carbohidratos.",
  },
  {
    id: "alcohol",
    label: "Voy a tomar alcohol",
    corto: "Menos grasa",
    icon: Wine,
    antes: "56 g de grasa",
    despues: "36 g de grasa",
    nota: "Se descuenta de grasas y carbohidratos; la proteína no se toca.",
  },
  {
    id: "sueno",
    label: "Dormí mal",
    corto: "Una serie menos",
    icon: Moon,
    antes: "Día A · 10 series",
    despues: "Día A · 7 series",
    nota: "Mismos ejercicios, una serie menos en cada uno.",
  },
  {
    id: "viaje",
    label: "Estoy de viaje",
    corto: "Rutina de hotel",
    icon: Plane,
    antes: "Full body 3 días",
    despues: "Hotel sin equipo",
    nota: "Tu rutina de viaje hasta que vuelvas.",
  },
  {
    id: "fuera",
    label: "Como fuera",
    corto: "Qué pedir",
    icon: Utensils,
    antes: "Arroz con pollo · 610 kcal",
    despues: "Plato de restaurante · ~650 kcal",
    nota: "Te sugerimos qué pedir para mantener tu proteína.",
  },
];

/** La entrada a «Cambiar hoy» en Hoy, según el diseño elegido en el panel. */
function EntradaCambiarHoy({
  onElegir,
}: {
  onElegir: (id: string | null) => void;
}) {
  const { disenos } = usePrototipo();
  if (disenos.cambiar === "a")
    return (
      <Bisel glow>
        <div className="m-stack" style={{ gap: 4 }}>
          <span className="m-eyebrow" data-tone="accent">
            ¿Cambió algo hoy?
          </span>
          <h2 className="m-card-title">Ajusta solo este día</h2>
          <p className="m-sub">Tu plan no cambia. Ves el antes y el después.</p>
        </div>
        <div className="p-razones" role="group" aria-label="Qué cambió hoy">
          {CAMBIOS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className="p-razon m-press"
              onClick={() => onElegir(id)}
            >
              <Haptic />
              <span aria-hidden="true">
                <Icon size={18} />
              </span>
              {label}
            </button>
          ))}
        </div>
      </Bisel>
    );
  if (disenos.cambiar === "b")
    return (
      <Isla
        icon={<SlidersHorizontal size={20} />}
        titulo="Cambiar hoy"
        sub="Solo este día"
        iconos={CAMBIOS.map(({ id, icon: Icon }) => (
          <Icon key={id} size={13} />
        ))}
        onClick={() => onElegir(null)}
      />
    );
  return (
    <button
      type="button"
      className="m-btn m-press"
      data-block=""
      style={{ height: 48 }}
      onClick={() => onElegir(null)}
    >
      <Haptic />
      <SlidersHorizontal size={16} aria-hidden="true" />
      Cambiar hoy
    </button>
  );
}

/** «Cambiar hoy»: propone con el antes y el después y espera tu «sí». */
function HojaCambiarHoy({
  open,
  onOpenChange,
  elegido,
  setElegido,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  elegido: string | null;
  setElegido: (id: string | null) => void;
}) {
  const { registrar, disenos } = usePrototipo();
  const nuevo = disenos.cambiar !== "actual";
  const c = CAMBIOS.find((x) => x.id === elegido);
  const cerrar = (o: boolean) => {
    onOpenChange(o);
    if (!o) setElegido(null);
  };
  return (
    <Sheet
      open={open}
      onOpenChange={cerrar}
      title={c ? c.label : "Cambiar hoy"}
      description={
        c
          ? "Solo este día. Tu plan no cambia."
          : "¿Qué cambió hoy? Ajustamos solo este día."
      }
    >
      {c ? (
        <>
          {disenos.cambiar === "b" ? (
            <Bisel glow>
              <span className="p-isla-cab">
                <span className="p-tile-ico" aria-hidden="true">
                  <c.icon size={20} />
                </span>
                <span className="p-tile-pill m-num">{c.corto}</span>
              </span>
              <Comparador antes={c.antes} despues={c.despues} />
            </Bisel>
          ) : nuevo ? (
            <Comparador antes={c.antes} despues={c.despues} />
          ) : (
            <div className="m-pref-card">
              <div className="m-pref-row">
                <span className="m-pref-label">Antes</span>
                <span className="m-pref-value m-num">{c.antes}</span>
              </div>
              <div className="m-pref-row">
                <span className="m-pref-label">Después</span>
                <span
                  className="m-pref-value m-num"
                  style={{ color: "var(--m-text)" }}
                >
                  {c.despues}
                </span>
              </div>
            </div>
          )}
          <p className="m-sheet-text">{c.nota}</p>
          <button
            type="button"
            className="m-btn m-press"
            data-variant="primary"
            data-block=""
            onClick={() => {
              registrar();
              cerrar(false);
              toast(`${c.label}: aplicado solo hoy`, {
                action: {
                  label: "Deshacer",
                  onClick: () => toast("Hoy vuelve a tu plan."),
                },
              });
            }}
          >
            Aplicar solo hoy
          </button>
          <button
            type="button"
            className="m-btn m-press"
            data-variant="ghost"
            data-block=""
            onClick={() => setElegido(null)}
          >
            Elegir otro
          </button>
        </>
      ) : disenos.cambiar === "b" ? (
        <div
          className="p-mosaico m-stagger"
          role="group"
          aria-label="Qué cambió hoy"
        >
          {CAMBIOS.map(({ id, label, corto, icon: Icon }, i) => (
            <button
              key={id}
              type="button"
              className="p-tile m-press"
              data-premium=""
              data-ancho={i === CAMBIOS.length - 1 ? "" : undefined}
              onClick={() => setElegido(id)}
            >
              <Haptic />
              <span className="p-tile-ico" aria-hidden="true">
                <Icon size={20} />
              </span>
              <span className="m-stack" style={{ gap: 6 }}>
                <span className="p-tile-label">{label}</span>
                <span className="p-tile-pill m-num">{corto}</span>
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className="m-chips" role="group" aria-label="Qué cambió hoy">
          {CAMBIOS.map((x) => (
            <button
              key={x.id}
              type="button"
              className="m-chip-toggle m-press"
              style={{ height: 48 }}
              onClick={() => setElegido(x.id)}
            >
              {x.label}
            </button>
          ))}
        </div>
      )}
    </Sheet>
  );
}

function HoyDatos() {
  const p = usePrototipo();
  const [cambiar, setCambiar] = useState(false);
  const [cambio, setCambio] = useState<string | null>(null);
  const [peso, setPeso] = useState(false);
  const vacio = p.vacio("hoy");
  const comidas = vacio ? [] : COMIDAS;
  const hechas = comidas.filter((c) => p.comidas.includes(c.id));
  const siguiente = comidas.find((c) => !p.comidas.includes(c.id)) ?? null;
  const consumido = hechas.reduce((t, c) => t + c.kcal, 0);
  const restantes = Math.max(0, METAS.kcal - consumido);
  const fraccion = consumido / METAS.kcal;
  const pesoActual = p.peso ?? (vacio ? null : PESO.kg);
  const llenos = Math.min(10, Math.floor((p.aguaMl / METAS.aguaMl) * 10));

  const yaComi = (id: string, nombre: string) => {
    triggerHaptic("medium");
    p.registrar();
    p.set((d) => ({ comidas: [...d.comidas, id] }));
    toast(`${nombre}: marcada`, {
      action: {
        label: "Deshacer",
        onClick: () =>
          p.set((d) => ({ comidas: d.comidas.filter((x) => x !== id) })),
      },
    });
  };

  const hojas = (
    <>
      <HojaCambiarHoy
        open={cambiar}
        onOpenChange={setCambiar}
        elegido={cambio}
        setElegido={setCambio}
      />
      <HojaPeso open={peso} onOpenChange={setPeso} />
    </>
  );
  const abrirCambio = (id: string | null) => {
    setCambio(id);
    setCambiar(true);
  };

  // Paso 4: estilos inspirados en streaming (con cuenta nueva, el de siempre).
  if (p.estilo !== "actual" && !vacio)
    return (
      <div className="m-screen p-est" data-estilo={p.estilo}>
        <HoyEstilo
          estilo={p.estilo}
          ctx={{
            hechas: hechas.map((c) => c.id),
            siguiente,
            restantes,
            fraccion,
            aguaMl: p.aguaMl,
            peso: pesoActual,
            yaComi,
            agua: () => {
              triggerHaptic("light");
              p.registrar();
              p.set((d) => ({ aguaMl: d.aguaMl + 250 }));
            },
            abrirPeso: () => setPeso(true),
            copiloto: () => p.abrir({ tipo: "preguntar", seccion: "hoy" }),
            abrirCambiar: () => abrirCambio(null),
            cambiar: <EntradaCambiarHoy onElegir={abrirCambio} />,
          }}
        />
        {hojas}
      </div>
    );

  return (
    <div className="m-screen m-home">
      <div className="m-home-glow" aria-hidden="true" />
      <header className="m-home-head">
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="m-home-date">
            {HOY.corto} · <ComoFunciona seccion="hoy" />
          </div>
          <h1 className="m-home-hello">Hola, {USUARIO.nombre}</h1>
        </div>
      </header>

      {/* El copiloto, a mano en Hoy: la barra de vidrio del chat. */}
      <div className="p-hoy-copi">
        <button
          type="button"
          className="m-composer m-press"
          onClick={() => p.abrir({ tipo: "preguntar", seccion: "hoy" })}
        >
          <Haptic />
          <span className="m-icon-btn m-composer-attach" aria-hidden="true">
            <Sparkles size={20} />
          </span>
          <span className="p-hoy-copi-text">Pregúntale algo a tu copiloto</span>
        </button>
      </div>

      <div className="m-body m-stagger m-home-body">
        {vacio && <PrimerosPasos />}

        {/* 1 · Entrenar hoy */}
        <section
          className="m-card m-home-train"
          data-glow=""
          aria-labelledby="p-home-train"
        >
          <div className="m-home-row">
            <span className="m-eyebrow">
              {vacio ? "Entreno" : "Entreno de hoy · Día 1"}
            </span>
            <Ir href={P.entrenar} className="m-home-link">
              {vacio ? "Entrenar" : "Ver rutina"}
              <ArrowUpRight size={14} strokeWidth={2.4} aria-hidden="true" />
            </Ir>
          </div>
          {vacio ? (
            <>
              <div>
                <h2 id="p-home-train" className="m-home-title">
                  Sin rutina todavía
                </h2>
                <p className="m-home-sub">
                  Te armamos una con tus días y tu equipo en 1 minuto.
                </p>
              </div>
              <Ir
                href={`${P.entrenar}?vista=rutinas`}
                className="m-home-go m-press"
              >
                Elegir mi rutina
                <span className="m-home-go-disc" aria-hidden="true">
                  <ArrowUpRight size={16} strokeWidth={2.4} />
                </span>
              </Ir>
            </>
          ) : (
            <>
              <div>
                <h2 id="p-home-train" className="m-home-title">
                  {RUTINA.dias[0]!.nombre}
                </h2>
                <p className="m-home-sub">
                  {EJERCICIOS.length} ejercicios · ~26 min
                </p>
              </div>
              <WeekStrip week={SEMANA} />
              <Pista seccion="hoy" lado="above">
                <Ir href={P.sesion} className="m-home-go m-press">
                  Empezar entreno
                  <span className="m-home-go-disc" aria-hidden="true">
                    <Play size={14} fill="currentColor" />
                  </span>
                </Ir>
              </Pista>
            </>
          )}
        </section>

        {/* 2 · Comer según el plan y marcarlo */}
        {vacio ? (
          <section
            className="m-card m-home-nutri"
            aria-labelledby="p-home-nutri"
          >
            <span className="m-home-card-title">Nutrición</span>
            <div>
              <h2 id="p-home-nutri" className="m-home-title">
                Tu plan de comidas
              </h2>
              <p className="m-home-sub">
                Créalo con el Método AMS o sube el de tu nutricionista.
              </p>
            </div>
            <Ir
              href={`${P.nutricion}?vista=plan`}
              className="m-btn m-press"
              data-block=""
            >
              Crear mi plan
            </Ir>
          </section>
        ) : (
          <section
            className="m-card m-home-nutri"
            aria-labelledby="p-home-nutri"
          >
            <span className="m-home-row">
              <h2
                id="p-home-nutri"
                className="m-home-card-title"
                style={{ margin: 0 }}
              >
                Nutrición
              </h2>
              <Ir
                href={`${P.nutricion}?vista=plan`}
                className="m-home-arrow m-press"
                aria-label="Abrir mi plan"
              >
                <ArrowUpRight size={16} strokeWidth={2.2} aria-hidden="true" />
              </Ir>
            </span>
            <span className="m-row" style={{ gap: 18 }}>
              <Ring value={fraccion} size={116} stroke={10}>
                <span className="m-num m-home-ring-value">
                  {kcal(restantes)}
                </span>
                <span className="m-home-ring-label">kcal restantes</span>
              </Ring>
              <span className="m-stack" style={{ flex: 1, gap: 10 }}>
                {MACROS_HOY.map((m) => {
                  const g = Math.round(m.meta * fraccion);
                  return (
                    <span key={m.key} className="m-stack" style={{ gap: 5 }}>
                      <span className="m-home-macro">
                        <span>{m.label}</span>
                        <span className="m-num">
                          {g}
                          <small> / {m.meta} g</small>
                        </span>
                      </span>
                      <Bar value={fraccion} color={m.color} />
                    </span>
                  );
                })}
              </span>
            </span>
            {siguiente ? (
              <span className="m-home-next">
                <span className="m-home-next-text">
                  <span className="m-home-next-label">
                    Siguiente <span className="m-num">· {siguiente.hora}</span>{" "}
                    · <span className="m-num">{kcal(siguiente.kcal)}</span> kcal
                  </span>
                  <span className="m-home-next-name">{siguiente.nombre}</span>
                </span>
                <button
                  type="button"
                  className="m-home-next-kcal m-press"
                  style={{
                    height: 48,
                    padding: "0 16px",
                    background: "var(--m-surface)",
                    color: "var(--m-text)",
                    boxShadow: "var(--m-card-edge)",
                  }}
                  onClick={() => yaComi(siguiente.id, siguiente.nombre)}
                >
                  <Haptic />
                  <Check
                    size={16}
                    strokeWidth={3}
                    aria-hidden="true"
                    style={{ marginRight: 4 }}
                  />
                  Ya comí
                </button>
              </span>
            ) : (
              <span className="m-home-next">
                <span className="m-home-next-text">
                  <span className="m-home-next-label">Plan del día</span>
                  <span className="m-home-next-name">Completo</span>
                </span>
                <span className="m-home-next-kcal" aria-hidden="true">
                  <Check size={14} strokeWidth={3} />
                </span>
              </span>
            )}
            <Ir
              href={`${P.nutricion}?vista=plan`}
              className="m-home-link"
              style={{ margin: "-8px 0" }}
            >
              Ver mi plan
              <ChevronRight size={14} strokeWidth={2.4} aria-hidden="true" />
            </Ir>
          </section>
        )}

        {/* 3 · Agua y peso: las dos tarjetas de la app, sin cambios */}
        <div className="m-home-pair">
          <section
            className="m-card m-home-water"
            aria-labelledby="p-home-water"
          >
            <h2 id="p-home-water" className="m-home-small-label">
              Agua
            </h2>
            <div className="m-home-big m-num">
              {litros(p.aguaMl)}
              <small> / {litros(METAS.aguaMl)} L</small>
            </div>
            <div className="m-home-drops" aria-hidden="true">
              {Array.from({ length: 10 }, (_, i) => (
                <span key={i} data-on={i < llenos ? "" : undefined} />
              ))}
            </div>
            <button
              type="button"
              className="m-btn m-press"
              data-variant="soft"
              onClick={() => {
                triggerHaptic("light");
                p.registrar();
                p.set((d) => ({ aguaMl: d.aguaMl + 250 }));
              }}
            >
              <Haptic />+ 250 ml
            </button>
          </section>

          <section
            className="m-card m-home-weight"
            aria-labelledby="p-home-weight"
            data-numeros=""
          >
            <h2 id="p-home-weight" className="m-home-small-label">
              Peso
            </h2>
            {pesoActual !== null ? (
              <>
                <div className="m-home-big m-num">
                  {pesoActual.toLocaleString("es-CR")}
                  <small> kg</small>
                </div>
                <span
                  className="m-home-change"
                  data-tone={vacio ? undefined : "positive"}
                >
                  {vacio
                    ? "Último registro"
                    : `−${Math.abs(PESO.cambio).toLocaleString("es-CR")} kg ${PESO.lapso}`}
                </span>
              </>
            ) : (
              <span className="m-home-change">Sin medidas recientes</span>
            )}
            <button
              type="button"
              className="m-btn m-press"
              data-variant="soft"
              onClick={() => setPeso(true)}
            >
              <Haptic />
              Registrar
            </button>
          </section>
        </div>

        <EntradaCambiarHoy
          onElegir={(id) => {
            setCambio(id);
            setCambiar(true);
          }}
        />
      </div>

      {hojas}
    </div>
  );
}

export function PantallaHoy() {
  return (
    <Seccion id="hoy">
      <HoyDatos />
    </Seccion>
  );
}
