"use client";

import type { ReactNode } from "react";
import { ArrowRight, ArrowUpRight, ChevronRight } from "lucide-react";
import { Haptic } from "@/mobile/ui/haptic";

/** Bisel doble: bandeja fina y tarjeta dentro (paso 2). */
export function Bisel({
  children,
  glow,
  className,
}: {
  children: ReactNode;
  glow?: boolean;
  className?: string;
}) {
  return (
    <div
      className={["p-bezel", className].filter(Boolean).join(" ")}
      data-glow={glow ? "" : undefined}
    >
      <div className="p-bezel-core">{children}</div>
    </div>
  );
}

/**
 * Botón isla: icono al frente y la flecha en su propio círculo. Con `iconos`,
 * va en su bandeja (bisel), con brillo y los iconos de lo que hay dentro en
 * fila, en vez de un texto que se parte en dos líneas.
 */
export function Isla({
  icon,
  titulo,
  sub,
  iconos,
  onClick,
}: {
  icon: ReactNode;
  titulo: string;
  sub?: string;
  iconos?: ReactNode[];
  onClick: () => void;
}) {
  const boton = (
    <button
      type="button"
      className="p-isla m-press"
      data-premium={iconos ? "" : undefined}
      onClick={onClick}
    >
      <Haptic />
      <span className="p-isla-lead" aria-hidden="true">
        {icon}
      </span>
      <span className="p-isla-main">
        <span className="m-list-row-title">{titulo}</span>
        {iconos ? (
          <span className="p-isla-iconos" aria-hidden="true">
            {iconos.map((x, i) => (
              <span key={i}>{x}</span>
            ))}
            {sub && <small>{sub}</small>}
          </span>
        ) : (
          sub && <span className="m-list-row-sub">{sub}</span>
        )}
      </span>
      <span className="p-isla-end" aria-hidden="true">
        {iconos ? <ArrowUpRight size={18} /> : <ChevronRight size={18} />}
      </span>
    </button>
  );
  if (!iconos) return boton;
  return <div className="p-isla-bandeja">{boton}</div>;
}

/** Antes → después, lado a lado. */
export function Comparador({
  antes,
  despues,
}: {
  antes: string;
  despues: string;
}) {
  return (
    <div className="p-comp">
      <div className="p-comp-lado">
        <span className="m-eyebrow">Antes</span>
        <strong className="m-num">{antes}</strong>
      </div>
      <span className="p-comp-flecha" aria-hidden="true">
        <ArrowRight size={18} />
      </span>
      <div className="p-comp-lado" data-lado="despues">
        <span className="m-eyebrow" data-tone="accent">
          Solo hoy
        </span>
        <strong className="m-num">{despues}</strong>
      </div>
    </div>
  );
}
