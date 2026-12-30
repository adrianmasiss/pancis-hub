"use client";

import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CircleAlert, RotateCcw, Sparkles } from "lucide-react";
import { markNav } from "@/mobile/nav-direction";
import { triggerHaptic } from "@/lib/haptics";
import { Haptic } from "@/mobile/ui/haptic";
import { MobileSkeleton } from "@/mobile/ui/skeleton";
import { usePrototipo, type SeccionId } from "./estado";
import { PISTAS } from "./textos";

/** Enlace que anima hacia adelante, como los de la app. */
export function Ir({ onClick, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link
      {...props}
      onClick={(e) => {
        markNav("forward");
        onClick?.(e);
      }}
    />
  );
}

/** «✦ Preguntar»: abre el copiloto en una hoja, con el contexto de la pantalla. */
export function BotonPreguntar({ contexto }: { contexto: string }) {
  const { abrir } = usePrototipo();
  return (
    <button
      type="button"
      className="p-preguntar m-press"
      onClick={() => {
        triggerHaptic("selection");
        abrir({ tipo: "preguntar", seccion: contexto });
      }}
    >
      <Haptic />
      <Sparkles size={16} aria-hidden="true" />
      Preguntar
    </button>
  );
}

/** «¿Cómo funciona?» bajo el subtítulo: texto, no ícono. */
export function ComoFunciona({ seccion }: { seccion: SeccionId }) {
  const { abrir } = usePrototipo();
  return (
    <button
      type="button"
      className="m-home-link"
      style={{ textDecoration: "underline", textUnderlineOffset: 3 }}
      onClick={() => abrir({ tipo: "como", seccion })}
    >
      ¿Cómo funciona?
    </button>
  );
}

/**
 * Encabezado de sección: el de la app (`ScreenHeader`) sin el avatar, que pasa
 * a la pestaña «Tú», y con «✦ Preguntar» a la derecha.
 */
export function Encabezado({
  titulo,
  subtitulo,
  seccion,
  contexto,
}: {
  titulo: string;
  subtitulo?: ReactNode;
  seccion: SeccionId;
  contexto?: string;
}) {
  return (
    <header className="m-header">
      <div className="m-header-text">
        <h1 className="m-title">{titulo}</h1>
        <div className="m-sub">
          {subtitulo}
          {subtitulo ? " · " : ""}
          <ComoFunciona seccion={seccion} />
        </div>
      </div>
      <BotonPreguntar contexto={contexto ?? seccion} />
    </header>
  );
}

/**
 * Pista de una vez: la burbuja de la sesión (`m-hint`) junto a lo que
 * señala. Tocarla la cierra para siempre (en este navegador).
 */
export function Pista({
  seccion,
  lado = "below",
  children,
}: {
  seccion: SeccionId;
  lado?: "below" | "above";
  children: ReactNode;
}) {
  const { pistaVista, verPista, listo } = usePrototipo();
  const reduce = useReducedMotion();
  const dy = lado === "below" ? -4 : 4;
  const show = listo && !pistaVista(seccion);
  return (
    <div className="p-pista">
      {children}
      <AnimatePresence>
        {show && (
          <motion.button
            type="button"
            className="m-hint"
            data-side={lado}
            initial={
              reduce ? { opacity: 0 } : { opacity: 0, y: dy, scale: 0.96 }
            }
            animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: dy, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            onClick={() => verPista(seccion)}
          >
            {PISTAS[seccion]}
            <small>Entendido</small>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}

const ESQUELETO: Record<
  SeccionId,
  "inicio" | "entrenar" | "nutricion" | "progreso" | "general"
> = {
  hoy: "inicio",
  entrenar: "entrenar",
  nutricion: "nutricion",
  progreso: "progreso",
  tu: "general",
};

const NOMBRE: Record<SeccionId, string> = {
  hoy: "Hoy",
  entrenar: "Entrenar",
  nutricion: "Nutrición",
  progreso: "Progreso",
  tu: "Tú",
};

/**
 * Cargando y error de cada sección, según el panel de prueba. Cargando usa el
 * esqueleto real; el error dice qué pasó y cómo arreglarlo.
 */
export function Seccion({
  id,
  children,
}: {
  id: SeccionId;
  children: ReactNode;
}) {
  const { secciones, ponerSeccion, sinConexion } = usePrototipo();
  const estado = secciones[id];
  if (estado === "cargando") return <MobileSkeleton variant={ESQUELETO[id]} />;
  if (estado === "error") {
    return (
      <div className="m-screen">
        <Encabezado titulo={NOMBRE[id]} seccion={id} />
        <div className="m-body">
          <section className="m-card" role="alert">
            <span className="m-sheet-icon" data-tone="warn" aria-hidden="true">
              <CircleAlert size={24} />
            </span>
            <h2 className="m-card-title">No pudimos cargar {NOMBRE[id]}</h2>
            <p className="m-sheet-text">
              {sinConexion
                ? "Estás sin conexión. Lo que registres se guarda en el teléfono y se envía al volver la red."
                : "El servidor no respondió a tiempo. Tus datos están a salvo; intenta de nuevo en unos segundos."}
            </p>
            <button
              type="button"
              className="m-btn m-press"
              data-variant="primary"
              data-block=""
              onClick={() => ponerSeccion(id, "normal")}
            >
              <RotateCcw size={16} aria-hidden="true" />
              Reintentar
            </button>
          </section>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}
