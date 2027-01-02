"use client";

/**
 * Paso 5: propuestas de movimiento y detalle. Ninguna cambia qué hace un toque
 * ni el orden de las pantallas; solo cómo responde la app.
 *
 * - Pulso: cada toque suelta una onda desde el dedo y la pieza late al
 *   soltarla; las cifras cuentan hasta su valor.
 * - Luz: las superficies se materializan y un reflejo sigue al dedo.
 * - Cinético: las cifras ruedan como un marcador y los títulos suben desde
 *   una ranura.
 *
 * Los estilos viven en movimiento.css. Todo respeta «reducir movimiento».
 */

import { useEffect, useRef, useState } from "react";
import { usePrototipo, type Mov } from "./estado";

const TOCABLES =
  ".m-btn, .m-home-go, .m-home-next-kcal, .p-isla, .p-tile, .m-chip-toggle, .m-tab, .p-rapida, .p-bento-tile, .m-icon-btn, .m-list-row, .p-razon, .m-home-arrow, .p-preguntar";

const SUPERFICIES =
  ".m-btn, .m-home-go, .m-chip-toggle, .m-tab, .p-isla, .p-tile, .p-bento-tile, .p-rapida, .m-list-row, .m-pref-card, .p-bezel-core, .m-card";

/** Factor de cámara lenta vigente (1 = normal). Lo usan las cifras que cuentan. */
let factorLento = 1;

function reducido() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Efectos globales de cada propuesta; se monta una vez en el armazón. */
export function Movimiento({ mov, lento }: { mov: Mov; lento: number }) {
  // Cámara lenta: todas las animaciones y transiciones CSS (también las de
  // cambio de pantalla) van al ritmo elegido; se revisa una vez por cuadro.
  useEffect(() => {
    factorLento = lento;
    if (lento === 1) return;
    let cuadro = 0;
    const frenar = () => {
      for (const a of document.getAnimations())
        if (a.playbackRate !== lento) a.playbackRate = lento;
      cuadro = requestAnimationFrame(frenar);
    };
    cuadro = requestAnimationFrame(frenar);
    return () => {
      cancelAnimationFrame(cuadro);
      factorLento = 1;
      for (const a of document.getAnimations()) a.playbackRate = 1;
    };
  }, [lento]);

  // El atributo también en <html>: las transiciones entre pantallas viven ahí.
  useEffect(() => {
    const html = document.documentElement;
    if (mov === "actual") delete html.dataset.mov;
    else html.dataset.mov = mov;
    return () => {
      delete html.dataset.mov;
    };
  }, [mov]);

  // Pulso: onda desde el dedo y latido al soltar.
  useEffect(() => {
    if (mov !== "pulso") return;
    const app = document.querySelector<HTMLElement>(".m-app");
    const acento =
      (app && getComputedStyle(app).getPropertyValue("--m-accent").trim()) ||
      "#ff5a2e";
    const abajo = (e: PointerEvent) => {
      const t = (e.target as Element | null)?.closest<HTMLElement>(TOCABLES);
      if (!t || !t.closest(".m-app") || reducido()) return;
      if ((t as HTMLButtonElement).disabled) return;
      const r = t.getBoundingClientRect();
      const lado = Math.max(r.width, r.height) * 1.4;
      const onda = document.createElement("span");
      onda.className = "p-onda";
      onda.style.cssText = `left:${e.clientX - lado / 2}px;top:${e.clientY - lado / 2}px;width:${lado}px;height:${lado}px;color:${acento}`;
      document.body.appendChild(onda);
      onda.addEventListener("animationend", () => onda.remove(), {
        once: true,
      });
      const soltar = () => {
        t.removeAttribute("data-latido");
        void t.offsetWidth; // reinicia la animación si se toca seguido
        t.setAttribute("data-latido", "");
        t.addEventListener(
          "animationend",
          () => t.removeAttribute("data-latido"),
          { once: true },
        );
      };
      t.addEventListener("pointerup", soltar, { once: true });
    };
    document.addEventListener("pointerdown", abajo, { passive: true });
    return () => document.removeEventListener("pointerdown", abajo);
  }, [mov]);

  // Luz: el reflejo sigue al puntero o al dedo, una vez por cuadro.
  useEffect(() => {
    if (mov !== "luz") return;
    let cuadro = 0;
    let ultimo: PointerEvent | null = null;
    let encendida: HTMLElement | null = null;
    let apagar: number | undefined;
    const aplicar = () => {
      cuadro = 0;
      const e = ultimo;
      if (!e) return;
      const el = (e.target as Element | null)?.closest<HTMLElement>(
        SUPERFICIES,
      );
      if (encendida && encendida !== el) encendida.removeAttribute("data-luz");
      if (el && el.closest(".m-app")) {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--lx", `${e.clientX - r.left}px`);
        el.style.setProperty("--ly", `${e.clientY - r.top}px`);
        el.setAttribute("data-luz", "");
        encendida = el;
      } else encendida = null;
    };
    const mover = (e: PointerEvent) => {
      ultimo = e;
      window.clearTimeout(apagar);
      if (!cuadro) cuadro = requestAnimationFrame(aplicar);
    };
    const soltar = (e: PointerEvent) => {
      if (e.pointerType === "mouse") return;
      apagar = window.setTimeout(() => {
        encendida?.removeAttribute("data-luz");
        encendida = null;
      }, 700);
    };
    document.addEventListener("pointermove", mover, { passive: true });
    document.addEventListener("pointerdown", mover, { passive: true });
    document.addEventListener("pointerup", soltar, { passive: true });
    document.addEventListener("pointercancel", soltar, { passive: true });
    return () => {
      cancelAnimationFrame(cuadro);
      window.clearTimeout(apagar);
      encendida?.removeAttribute("data-luz");
      document.removeEventListener("pointermove", mover);
      document.removeEventListener("pointerdown", mover);
      document.removeEventListener("pointerup", soltar);
      document.removeEventListener("pointercancel", soltar);
    };
  }, [mov]);

  return null;
}

/** Pulso: la cifra cuenta desde donde estaba hasta su valor nuevo. */
function Contador({
  valor,
  formato,
}: {
  valor: number;
  formato: (n: number) => string;
}) {
  const [mostrado, setMostrado] = useState(0);
  const desde = useRef(0);
  useEffect(() => {
    const inicio = desde.current;
    if (reducido() || inicio === valor) {
      desde.current = valor;
      const id = requestAnimationFrame(() => setMostrado(valor));
      return () => cancelAnimationFrame(id);
    }
    const t0 = performance.now();
    const dur = 900 / factorLento;
    let id = 0;
    const paso = (t: number) => {
      const p = Math.min(1, (t - t0) / dur);
      const e = 1 - Math.pow(1 - p, 4);
      const v = inicio + (valor - inicio) * e;
      desde.current = v;
      setMostrado(v);
      if (p < 1) id = requestAnimationFrame(paso);
      else desde.current = valor;
    };
    id = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(id);
  }, [valor]);
  // Mientras cuenta, redondea al paso de la cifra final (enteros o décimas).
  const decimales = Number.isInteger(valor) ? 0 : 1;
  const factor = 10 ** decimales;
  return <>{formato(Math.round(mostrado * factor) / factor)}</>;
}

/** Cinético: cada dígito es una tira 0–9 que rueda hasta su lugar. */
function Marcador({ texto }: { texto: string }) {
  const [listo, setListo] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() =>
      requestAnimationFrame(() => setListo(true)),
    );
    return () => cancelAnimationFrame(id);
  }, []);
  const chars = [...texto];
  return (
    <span className="p-odo" aria-hidden="true">
      {chars.map((c, i) => {
        // Se cuenta desde la derecha: así las unidades ruedan siempre juntas.
        const k = chars.length - i;
        if (!/\d/.test(c))
          return (
            <span key={`s${k}`} className="p-odo-signo">
              {c}
            </span>
          );
        const d = listo ? Number(c) : 0;
        return (
          <span key={`d${k}`} className="p-odo-col">
            <span
              className="p-odo-tira"
              style={{
                transform: `translateY(${-d * 10}%)`,
                transitionDelay: `${(chars.length - k) * 45}ms`,
              }}
            >
              {"0123456789".split("").map((n) => (
                <span key={n}>{n}</span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
}

/**
 * Una cifra de la app con el movimiento de la propuesta elegida. Con «Actual»
 * es el mismo texto de siempre.
 */
export function Cifra({
  valor,
  formato = (n) => n.toLocaleString("es-CR"),
}: {
  valor: number;
  formato?: (n: number) => string;
}) {
  const { mov } = usePrototipo();
  const texto = formato(valor);
  if (mov === "pulso") return <Contador valor={valor} formato={formato} />;
  if (mov === "cinetico")
    return (
      <>
        <span className="sr-only">{texto}</span>
        <Marcador texto={texto} />
      </>
    );
  if (mov === "luz")
    return (
      <span key={texto} className="p-cifra-luz">
        {texto}
      </span>
    );
  return <>{texto}</>;
}
