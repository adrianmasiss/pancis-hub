"use client";

import type { ReactNode } from "react";
import { ArrowRight, ChevronRight } from "lucide-react";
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

/** Botón isla: icono al frente y la flecha en su propio círculo. */
export function Isla({
  icon,
  titulo,
  sub,
  onClick,
}: {
  icon: ReactNode;
  titulo: string;
  sub?: string;
  onClick: () => void;
}) {
  return (
    <button type="button" className="p-isla m-press" onClick={onClick}>
      <Haptic />
      <span className="p-isla-lead" aria-hidden="true">
        {icon}
      </span>
      <span className="p-isla-main">
        <span className="m-list-row-title">{titulo}</span>
        {sub && <span className="m-list-row-sub">{sub}</span>}
      </span>
      <span className="p-isla-end" aria-hidden="true">
        <ChevronRight size={18} />
      </span>
    </button>
  );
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
