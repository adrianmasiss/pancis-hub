"use client";

/**
 * Paso 6: rediseños de las piezas elegidas. Casi todo vive en acabados.css
 * (se activa con `data-ac-<pieza>` en `.m-app`). Aquí solo está lo que CSS no
 * puede hacer solo: en «Relieve», la pieza se inclina hacia el dedo mientras
 * la tocas y vuelve a su lugar al soltar.
 */

import { useEffect } from "react";
import { usePrototipo } from "./estado";

/** Lo que se inclina en «Relieve», según la pieza. */
const INCLINABLES = [
  '.m-app[data-ac-cambiar="relieve"] .p-isla[data-pieza="cambiar"]',
  '.m-app[data-ac-cambiar="relieve"] [data-pieza="cambiar"] .p-tile',
  '.m-app[data-ac-cardio="relieve"] .p-cardio-toque .p-tipo',
  '.m-app[data-ac-opciones="relieve"] .p-ficha .p-bezel',
  '.m-app[data-ac-opciones="relieve"] .p-ficha .p-rapida',
  '.m-app[data-ac-explorar="relieve"] .p-bento-tile',
  '.m-app[data-ac-explorar="relieve"] .p-herr-hero',
  '.m-app[data-ac-primeruso="relieve"] .p-historia-pieza .p-bezel',
].join(", ");

/** Grados máximos: poco, para que se sienta y no maree. */
const MAX = 7;

export function Inclinar() {
  const { acabados } = usePrototipo();
  const activo = Object.values(acabados).includes("relieve");

  useEffect(() => {
    if (!activo) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let el: HTMLElement | null = null;
    let cuadro = 0;
    let ultimo: PointerEvent | null = null;

    const soltar = () => {
      if (!el) return;
      el.removeAttribute("data-inclina");
      el.style.removeProperty("--p-rx");
      el.style.removeProperty("--p-ry");
      el = null;
    };
    const aplicar = () => {
      cuadro = 0;
      const e = ultimo;
      if (!e || !el) return;
      const r = el.getBoundingClientRect();
      // -1…1 desde el centro; la pieza se hunde del lado donde está el dedo.
      const x = Math.max(
        -1,
        Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1),
      );
      const y = Math.max(
        -1,
        Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1),
      );
      el.style.setProperty("--p-rx", `${(-y * MAX).toFixed(2)}deg`);
      el.style.setProperty("--p-ry", `${(x * MAX).toFixed(2)}deg`);
    };
    const abajo = (e: PointerEvent) => {
      const t = (e.target as Element | null)?.closest<HTMLElement>(INCLINABLES);
      if (!t) return;
      soltar();
      el = t;
      el.setAttribute("data-inclina", "");
      ultimo = e;
      aplicar();
    };
    const mover = (e: PointerEvent) => {
      if (!el) {
        // Con ratón, también al pasar por encima.
        if (e.pointerType !== "mouse") return;
        const t = (e.target as Element | null)?.closest<HTMLElement>(
          INCLINABLES,
        );
        if (!t) return;
        el = t;
        el.setAttribute("data-inclina", "");
      } else if (
        e.pointerType === "mouse" &&
        !el.contains(e.target as Node) &&
        e.buttons === 0
      ) {
        soltar();
        return;
      }
      ultimo = e;
      if (!cuadro) cuadro = requestAnimationFrame(aplicar);
    };
    const arriba = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") soltar();
    };

    document.addEventListener("pointerdown", abajo, { passive: true });
    document.addEventListener("pointermove", mover, { passive: true });
    document.addEventListener("pointerup", arriba, { passive: true });
    document.addEventListener("pointercancel", soltar, { passive: true });
    return () => {
      cancelAnimationFrame(cuadro);
      soltar();
      document.removeEventListener("pointerdown", abajo);
      document.removeEventListener("pointermove", mover);
      document.removeEventListener("pointerup", arriba);
      document.removeEventListener("pointercancel", soltar);
    };
  }, [activo]);

  return null;
}
