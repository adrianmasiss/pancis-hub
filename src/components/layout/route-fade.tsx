"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Al cambiar de SECCIÓN en la computadora (no de pestaña: `?vista=` no
 * cuenta), el contenido nuevo aparece con un fundido de 200 ms en vez de
 * saltar. Solo opacidad: es navegación frecuente y un desplazamiento la haría
 * sentir lenta. La primera carga no se anima; con «reducir movimiento», nada.
 */
export function RouteFade({ selector }: { selector: string }) {
  const pathname = usePathname();
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = document.querySelector<HTMLElement>(selector);
    el?.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 200,
      easing: "cubic-bezier(0.23, 1, 0.32, 1)",
    });
  }, [pathname, selector]);

  return null;
}
