"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  Ellipsis,
  ListOrdered,
  MessageCircleQuestion,
  Pause,
  Plus,
  SkipForward,
  Timer,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { triggerHaptic } from "@/lib/haptics";
import { markNav } from "@/mobile/nav-direction";
import { CheckCircle, Stepper } from "@/mobile/ui/controls";
import { Ring } from "@/mobile/ui/display";
import { Haptic } from "@/mobile/ui/haptic";
import { Sheet } from "@/mobile/ui/sheet";
import { EJERCICIOS } from "../datos";
import { usePrototipo } from "../estado";
import { Bisel, Isla } from "../piezas";
import { P } from "../rutas";

type Serie = { kg: number; reps: number; rir: number };

const ACCIONES = [
  {
    icon: ArrowLeftRight,
    label: "Cambiar solo hoy",
    corto: "Cambiar",
    sub: "Otro ejercicio para los mismos músculos",
  },
  {
    icon: BookOpen,
    label: "Ver la técnica",
    corto: "Técnica",
    sub: "Fotos, pasos y músculos",
  },
  {
    icon: MessageCircleQuestion,
    label: "Preguntar sobre este ejercicio",
    corto: "Preguntar",
    sub: "El copiloto con tu historial",
  },
  {
    icon: Plus,
    label: "Agregar una serie",
    corto: "+1 serie",
    sub: "Una más que la meta",
  },
  {
    icon: SkipForward,
    label: "Saltar este ejercicio",
    corto: "Saltar",
    sub: "No se registra nada de él",
  },
];

const mmss = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
const kgTxt = (n: number) => (n ? n.toLocaleString("es-CR") : "—");

/** La sesión en curso, con la misma pantalla de la app (active-workout.tsx). */
export function PantallaSesion() {
  const router = useRouter();
  const p = usePrototipo();
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [hechas, setHechas] = useState<Serie[][]>(EJERCICIOS.map(() => []));
  const [draft, setDraft] = useState<Serie>({
    kg: EJERCICIOS[0]!.series[0]!.kg,
    reps: EJERCICIOS[0]!.series[0]!.reps,
    rir: 2,
  });
  const [pausa, setPausa] = useState(false);
  const [segundos, setSegundos] = useState(0);
  const [descanso, setDescanso] = useState(0);
  const [hoja, setHoja] = useState<
    null | "opciones" | "lista" | "editar" | "salir" | "fin"
  >(null);

  useEffect(() => {
    if (pausa) return;
    const t = window.setInterval(() => {
      setSegundos((s) => s + 1);
      setDescanso((d) => Math.max(0, d - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [pausa]);

  const e = EJERCICIOS[index]!;
  const done = hechas[index]!;
  const filas = Math.max(e.series.length, done.length);
  const siguiente = EJERCICIOS[index + 1] ?? null;

  const ir = (i: number) => {
    setIndex(i);
    const s =
      EJERCICIOS[i]!.series[hechas[i]!.length] ?? EJERCICIOS[i]!.series.at(-1)!;
    setDraft({ kg: s.kg, reps: s.reps, rir: EJERCICIOS[i]!.rir });
  };

  const completar = () => {
    triggerHaptic("medium");
    p.registrar();
    const nuevas = hechas.map((h, i) => (i === index ? [...h, draft] : h));
    setHechas(nuevas);
    setDescanso(90);
    const s = e.series[nuevas[index]!.length];
    if (s) setDraft({ kg: s.kg, reps: s.reps, rir: e.rir });
  };

  const deshacer = (n: number) => {
    setHechas(
      hechas.map((h, i) => (i === index ? h.filter((_, j) => j !== n) : h)),
    );
  };

  const salir = (href: string) => {
    markNav("back");
    router.push(href);
  };

  const accion = (label: string) => {
    setHoja(null);
    if (label === "Preguntar sobre este ejercicio")
      p.abrir({ tipo: "preguntar", seccion: "sesion" });
    else if (label === "Agregar una serie") toast("Serie agregada");
    else if (label === "Saltar este ejercicio" && siguiente) ir(index + 1);
    else
      p.pendiente(
        label,
        "Es la hoja actual de la sesión, sin cambios: aquí solo se agrupa bajo «⋯».",
      );
  };

  return (
    <div className="m-active" data-m-fullscreen="">
      <div className="m-active-hero">
        {/* eslint-disable-next-line @next/next/no-img-element -- foto del catálogo (CDN público) */}
        <img
          src={e.imagen}
          alt=""
          className="m-active-photo"
          style={{ objectFit: "contain" }}
        />
        <div className="m-active-fade" aria-hidden="true" />
        <div className="m-active-top">
          <button
            type="button"
            aria-label="Salir del entrenamiento"
            className="m-icon-btn m-press"
            data-glass=""
            onClick={() => setHoja("salir")}
          >
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <div className="m-active-clock-wrap">
            <button
              type="button"
              className="m-active-clock m-press"
              data-paused={pausa ? "" : undefined}
              aria-pressed={pausa}
              aria-label={pausa ? "Sesión en pausa. Seguir" : "Pausar sesión"}
              onClick={() => {
                triggerHaptic("selection");
                setPausa(!pausa);
              }}
            >
              {pausa ? (
                <Pause size={16} fill="currentColor" aria-hidden="true" />
              ) : (
                <Timer size={16} aria-hidden="true" />
              )}
              <span className="m-num" role="timer">
                {mmss(segundos * 1000)}
              </span>
              <span className="m-active-day">
                {pausa ? "En pausa" : "Día A"}
              </span>
            </button>
          </div>
          <button
            type="button"
            aria-label="Opciones del ejercicio"
            className="m-icon-btn m-press"
            data-glass=""
            onClick={() => setHoja("opciones")}
          >
            <Ellipsis size={20} aria-hidden="true" />
          </button>
        </div>
        <div className="m-active-title">
          <div className="m-sub">
            Ejercicio {index + 1} de {EJERCICIOS.length}
          </div>
          <h1 className="m-active-name">{e.nombre}</h1>
          <div className="m-row" style={{ gap: 6, flexWrap: "wrap" }}>
            {e.musculos.map((m) => (
              <span key={m} className="m-chip">
                {m}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="m-active-body">
        <p className="m-goal">{e.meta}</p>
        <p className="m-goal-rir">
          RIR objetivo: {e.rir} · las reps que te sobraban
        </p>
        <div className="m-set-grid m-eyebrow" aria-hidden="true">
          <span>#</span>
          <span>Peso</span>
          <span>Reps</span>
          <span>RIR</span>
          <span />
        </div>
        <ol className="m-sets" aria-label="Series">
          {Array.from({ length: filas }, (_, i) => {
            const set = done[i];
            const actual = i === done.length;
            const v =
              set ??
              (actual
                ? draft
                : { ...(e.series[i] ?? e.series.at(-1)!), rir: e.rir });
            const tone = set ? "done" : actual ? "current" : "future";
            return (
              <li key={i} className="m-set-grid m-set-row" data-tone={tone}>
                <span className="m-set-n">
                  {actual ? (
                    <span
                      className="m-set-dot"
                      role="img"
                      aria-label="Serie actual"
                    />
                  ) : (
                    <span className="m-num">{i + 1}</span>
                  )}
                </span>
                {(["kg", "reps", "rir"] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    className="m-set-pill"
                    data-hint={actual && k === "rir" ? "" : undefined}
                    disabled={!actual || pausa}
                    aria-label={`Serie ${i + 1}, ${k === "kg" ? "peso" : k === "reps" ? "repeticiones" : "RIR"} ${v[k]}. Editar`}
                    onClick={() => setHoja("editar")}
                  >
                    <span className="m-num">
                      {k === "kg" ? kgTxt(v.kg) : v[k]}
                    </span>
                    {k !== "rir" && <small>{k === "kg" ? "kg" : "reps"}</small>}
                  </button>
                ))}
                <CheckCircle
                  size="sm"
                  checked={Boolean(set)}
                  current={actual}
                  disabled={(!set && !actual) || pausa}
                  label={
                    set
                      ? `Desmarcar serie ${i + 1}`
                      : `Completar serie ${i + 1}`
                  }
                  onToggle={() => (set ? deshacer(i) : completar())}
                />
              </li>
            );
          })}
        </ol>
        <p className="m-sets-help">
          En gris, la meta de cada serie. Toca un valor para cambiarlo.
        </p>
      </div>

      <div className="m-active-spacer" />

      <AnimatePresence>
        {descanso > 0 && (
          <motion.div
            key="rest"
            className="m-rest"
            role="timer"
            aria-live="polite"
            initial={{ opacity: 0, y: reduce ? 0 : 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduce ? 0 : 4 }}
            transition={{ duration: 0.15, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <div style={{ flex: 1 }}>
              <div className="m-sub" style={{ fontSize: 12 }}>
                {pausa ? "Descanso en pausa" : "Descanso"}
              </div>
              <div className="m-num m-rest-time">{mmss(descanso * 1000)}</div>
            </div>
            <button
              type="button"
              className="m-btn m-press"
              data-variant="soft"
              aria-label="Sumar 15 segundos"
              style={{ height: 48 }}
              onClick={() => setDescanso(descanso + 15)}
            >
              +15
            </button>
            <button
              type="button"
              className="m-btn m-press"
              data-variant="soft"
              style={{ height: 48 }}
              onClick={() => setDescanso(0)}
            >
              Saltar
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="m-active-foot">
        {index > 0 && (
          <button
            type="button"
            className="m-icon-btn m-press"
            aria-label={`Volver a ${EJERCICIOS[index - 1]!.nombre}`}
            onClick={() => ir(index - 1)}
          >
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
        )}
        <span className="m-foot-ring-wrap">
          <button
            type="button"
            className="m-foot-ring m-press"
            aria-label={`Ejercicio ${index + 1} de ${EJERCICIOS.length}. Ver todos`}
            onClick={() => setHoja("lista")}
          >
            <Ring value={(index + 1) / EJERCICIOS.length} size={48}>
              <span className="m-num" style={{ fontSize: 13 }}>
                {index + 1}/{EJERCICIOS.length}
              </span>
            </Ring>
            <span className="m-foot-ring-badge" aria-hidden="true">
              <ListOrdered size={11} strokeWidth={2.6} />
            </span>
          </button>
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="m-sub" style={{ fontSize: 12 }}>
            {siguiente ? "Siguiente" : "Último ejercicio"}
          </div>
          <div className="m-list-row-title">
            {siguiente?.nombre ?? "Terminar y revisar"}
          </div>
        </div>
        <button
          type="button"
          className="m-btn m-press"
          data-variant="primary"
          style={{ height: 48, padding: "0 18px", fontSize: 15 }}
          onClick={() => {
            triggerHaptic("selection");
            if (siguiente) ir(index + 1);
            else setHoja("fin");
          }}
        >
          <Haptic />
          {siguiente ? "Siguiente" : "Terminar"}
          <ArrowRight size={18} strokeWidth={2.5} aria-hidden="true" />
        </button>
      </div>

      <Sheet
        open={hoja === "editar"}
        onOpenChange={(o) => !o && setHoja(null)}
        title={`Serie ${done.length + 1}`}
        description="Peso, repeticiones y RIR (las reps que te sobraban)."
      >
        <div className="m-stack" style={{ alignItems: "center", gap: 12 }}>
          <Stepper
            label="Peso"
            value={draft.kg}
            step={2.5}
            min={0}
            max={400}
            unit="kg"
            onChange={(kg) => setDraft({ ...draft, kg })}
          />
          <Stepper
            label="Repeticiones"
            value={draft.reps}
            step={1}
            min={0}
            max={100}
            unit="reps"
            onChange={(reps) => setDraft({ ...draft, reps })}
          />
          <Stepper
            label="RIR"
            value={draft.rir}
            step={1}
            min={0}
            max={5}
            unit="RIR"
            onChange={(rir) => setDraft({ ...draft, rir })}
          />
        </div>
        <button
          type="button"
          className="m-btn m-press"
          data-block=""
          style={{ height: 48 }}
          onClick={() => setHoja(null)}
        >
          Listo
        </button>
      </Sheet>

      <Sheet
        open={hoja === "opciones"}
        onOpenChange={(o) => !o && setHoja(null)}
        title="Opciones del ejercicio"
        description={p.disenos.opciones === "b" ? undefined : e.nombre}
      >
        {p.disenos.opciones === "a" ? (
          <>
            <div className="p-mosaico m-stagger">
              {[ACCIONES[0]!, ACCIONES[1]!, ACCIONES[2]!, ACCIONES[3]!].map(
                ({ icon: Icon, label, sub }, i) => (
                  <button
                    key={label}
                    type="button"
                    className="p-tile m-press"
                    data-ancho={i === 0 || i === 3 ? "" : undefined}
                    onClick={() => accion(label)}
                  >
                    <Haptic />
                    <span className="p-tile-ico" aria-hidden="true">
                      <Icon size={20} />
                    </span>
                    <span className="m-stack" style={{ gap: 2 }}>
                      <span className="p-tile-label">{label}</span>
                      <span className="p-tile-sub">{sub}</span>
                    </span>
                  </button>
                ),
              )}
            </div>
            <button
              type="button"
              className="m-btn m-press p-aparte"
              data-variant="ghost"
              data-block=""
              onClick={() => accion("Saltar este ejercicio")}
            >
              <SkipForward size={16} aria-hidden="true" />
              Saltar este ejercicio
            </button>
          </>
        ) : p.disenos.opciones === "b" ? (
          <div className="m-stack p-ficha" style={{ gap: 14 }}>
            <Bisel glow>
              <div className="p-ficha-cab">
                <span className="p-ficha-foto">
                  {/* eslint-disable-next-line @next/next/no-img-element -- foto del catálogo (CDN público) */}
                  <img src={e.imagen} alt="" />
                </span>
                <span className="m-stack" style={{ gap: 6, minWidth: 0 }}>
                  <span className="m-eyebrow" data-tone="accent">
                    {e.musculos.join(" · ")}
                  </span>
                  <span className="p-ficha-nombre">{e.nombre}</span>
                </span>
              </div>
              <div className="p-ficha-series">
                <span className="m-list-row-sub m-num">
                  Serie {Math.min(done.length + 1, e.series.length)} de{" "}
                  {e.series.length}
                </span>
                <span className="p-ficha-dots" aria-hidden="true">
                  {e.series.map((_, j) => (
                    <i
                      key={j}
                      data-hecho={j < done.length ? "" : undefined}
                      data-on={j === done.length ? "" : undefined}
                    />
                  ))}
                </span>
              </div>
            </Bisel>
            <div className="p-rapidas" data-premium="">
              {[ACCIONES[1]!, ACCIONES[2]!, ACCIONES[3]!].map(
                ({ icon: Icon, corto, label }) => (
                  <button
                    key={label}
                    type="button"
                    className="p-rapida m-press"
                    onClick={() => accion(label)}
                  >
                    <Haptic />
                    <span aria-hidden="true">
                      <Icon size={20} />
                    </span>
                    {corto}
                  </button>
                ),
              )}
            </div>
            <Isla
              icon={<ArrowLeftRight size={20} />}
              titulo="Cambiar solo hoy"
              sub="Mismos músculos"
              pieza="ficha"
              iconos={e.musculos.map((m) => (
                <span key={m} className="p-isla-txt">
                  {m}
                </span>
              ))}
              onClick={() => accion("Cambiar solo hoy")}
            />
            <button
              type="button"
              className="m-btn m-press p-aparte"
              data-variant="ghost"
              style={{ alignSelf: "center", height: 44 }}
              onClick={() => accion("Saltar este ejercicio")}
            >
              <SkipForward size={16} aria-hidden="true" />
              Saltar este ejercicio
            </button>
          </div>
        ) : (
          <div className="m-stack">
            {ACCIONES.map(({ icon: Icon, label, sub }) => (
              <button
                key={label}
                type="button"
                className="m-list-row m-press"
                onClick={() => accion(label)}
              >
                <Icon size={18} aria-hidden="true" />
                <span className="m-list-row-main">
                  <span className="m-list-row-title">{label}</span>
                  <span className="m-list-row-sub">{sub}</span>
                </span>
              </button>
            ))}
          </div>
        )}
      </Sheet>

      <Sheet
        open={hoja === "lista"}
        onOpenChange={(o) => !o && setHoja(null)}
        title="Ejercicios de hoy"
        description="Toca uno para ir. Lo registrado se guarda al moverte."
      >
        <ol className="m-session-list">
          {EJERCICIOS.map((x, i) => {
            const n = hechas[i]!.length;
            const completo = n >= x.series.length;
            return (
              <li key={x.id}>
                <button
                  type="button"
                  className="m-session-item m-press"
                  aria-current={i === index ? "step" : undefined}
                  data-done={completo ? "" : undefined}
                  onClick={() => {
                    ir(i);
                    setHoja(null);
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- foto del catálogo (CDN público) */}
                  <img
                    src={x.imagen}
                    alt=""
                    width={52}
                    height={52}
                    style={{
                      borderRadius: 14,
                      objectFit: "cover",
                      background: "#fff",
                      flex: "none",
                    }}
                  />
                  <span className="m-list-row-main">
                    <span className="m-list-row-title">{x.nombre}</span>
                    <span className="m-list-row-sub">
                      {i === index
                        ? "En pantalla"
                        : n === 0
                          ? "Sin empezar"
                          : completo
                            ? "Hecho"
                            : "A medias"}
                    </span>
                  </span>
                  <span className="m-session-item-state m-num">
                    {completo && (
                      <Check size={14} strokeWidth={2.6} aria-hidden="true" />
                    )}
                    {n}/{x.series.length}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </Sheet>

      <Sheet
        open={hoja === "salir"}
        onOpenChange={(o) => !o && setHoja(null)}
        title="¿Salir del entrenamiento?"
        description="Puedes terminarlo ahora o dejarlo abierto y volver desde Entrenar."
      >
        <button
          type="button"
          className="m-btn m-press"
          data-variant="primary"
          data-block=""
          onClick={() => setHoja("fin")}
        >
          Terminar entrenamiento
        </button>
        <button
          type="button"
          className="m-btn m-press"
          data-block=""
          onClick={() => salir(P.entrenar)}
        >
          Dejar en curso
        </button>
        <button
          type="button"
          className="m-btn m-press"
          data-variant="danger"
          data-block=""
          onClick={() => salir(P.entrenar)}
        >
          <Trash2 size={16} aria-hidden="true" />
          Descartar sesión
        </button>
      </Sheet>

      <Sheet
        open={hoja === "fin"}
        onOpenChange={(o) => !o && setHoja(null)}
        title="¡Entreno terminado!"
        description={`${hechas.flat().length} series en ${mmss(segundos * 1000)}.${p.sinConexion ? " Se guardó en el teléfono y se envía al volver la red." : ""}`}
        icon={
          <span className="m-sheet-icon" data-tone="accent" aria-hidden="true">
            <Check size={24} />
          </span>
        }
      >
        <button
          type="button"
          className="m-btn m-press"
          data-variant="primary"
          data-block=""
          onClick={() => {
            p.registrar();
            p.marcarPaso("sesion");
            salir(P.hoy);
          }}
        >
          Volver a Hoy
        </button>
      </Sheet>
    </div>
  );
}
