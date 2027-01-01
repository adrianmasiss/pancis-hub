"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Construction,
  Database,
  Sparkles,
} from "lucide-react";
import { triggerHaptic } from "@/lib/haptics";
import { markNav } from "@/mobile/nav-direction";
import { Sheet } from "@/mobile/ui/sheet";
import { Haptic } from "@/mobile/ui/haptic";
import { usePrototipo } from "./estado";
import { USUARIO } from "./datos";
import { Bisel, Comparador } from "./piezas";
import {
  COMO_FUNCIONA,
  CONTEXTO,
  RESPUESTA_GENERAL,
  RESPUESTAS,
  SUGERENCIAS,
} from "./textos";

type Mensaje = { pregunta: string; listo: boolean };

/** La respuesta de ejemplo, con las piezas de la respuesta real de la app. */
function Respuesta({ pregunta }: { pregunta: string }) {
  const { registrar } = usePrototipo();
  const router = useRouter();
  const r = RESPUESTAS[pregunta] ?? RESPUESTA_GENERAL;
  const [porQue, setPorQue] = useState(false);
  const [decidido, setDecidido] = useState<null | "si" | "no">(null);
  return (
    <article className="m-reply p-aparece" aria-live="polite">
      <span
        className="m-tag"
        data-tone="neutral"
        style={{ alignSelf: "flex-start" }}
      >
        Respuesta de ejemplo
      </span>
      <p className="m-reply-action">{r.accion}</p>
      <div className="m-based-on">
        {r.datos.map((d) => (
          <span key={d} className="m-based-chip">
            <Database size={13} aria-hidden="true" />
            <span>
              Basado en: <strong>{d}</strong>
            </span>
          </span>
        ))}
      </div>
      {r.propuesta && (
        <Bisel>
          <span className="m-eyebrow">Te propongo, solo por hoy</span>
          <Comparador antes={r.propuesta.antes} despues={r.propuesta.despues} />
          {decidido ? (
            <p className="m-sub" role="status">
              {decidido === "si"
                ? `${r.propuesta.aplicado}.`
                : "Listo, todo sigue igual."}
            </p>
          ) : (
            <div className="m-row" style={{ gap: 8 }}>
              <button
                type="button"
                className="m-btn m-press"
                data-variant="primary"
                style={{ flex: 1 }}
                onClick={() => {
                  registrar();
                  setDecidido("si");
                  toast(r.propuesta!.aplicado, {
                    action: {
                      label: "Deshacer",
                      onClick: () => setDecidido(null),
                    },
                  });
                }}
              >
                Sí, aplicar
              </button>
              <button
                type="button"
                className="m-btn m-press"
                style={{ flex: 1 }}
                onClick={() => setDecidido("no")}
              >
                No, gracias
              </button>
            </div>
          )}
        </Bisel>
      )}
      {r.ir && (
        <button
          type="button"
          className="m-plan-copy m-press"
          style={{ alignSelf: "flex-start" }}
          onClick={() => {
            markNav("forward");
            router.push(r.ir!.href);
          }}
        >
          {r.ir.label}
        </button>
      )}
      <button
        type="button"
        className="m-why m-press"
        aria-expanded={porQue}
        onClick={() => setPorQue(!porQue)}
      >
        ¿Por qué?
        <ChevronDown
          size={16}
          aria-hidden="true"
          style={{
            transform: porQue ? "rotate(180deg)" : undefined,
            transition: "transform 0.3s var(--m-ease)",
          }}
        />
      </button>
      {porQue && <p className="m-sheet-text p-aparece">{r.texto}</p>}
      <section className="m-evidence" aria-label="Evidencia">
        <span className="m-eyebrow">Evidencia</span>
        <p className="m-sub" style={{ fontSize: 13 }}>
          Ningún estudio de la biblioteca respalda esta respuesta: sale de tus
          datos o es una indicación general.
        </p>
      </section>
    </article>
  );
}

function Pensando() {
  return (
    <span className="p-pensando" role="status" aria-label="Pensando">
      <i />
      <i />
      <i />
    </span>
  );
}

/** La conversación: tu pregunta, «pensando» y la respuesta. */
function Chat({ mensajes }: { mensajes: Mensaje[] }) {
  return (
    <div className="m-stack" style={{ gap: 14 }}>
      {mensajes.map((m, i) => (
        <div key={i} className="m-stack" style={{ gap: 12 }}>
          <div className="m-bubble p-aparece">{m.pregunta}</div>
          {m.listo ? <Respuesta pregunta={m.pregunta} /> : <Pensando />}
        </div>
      ))}
    </div>
  );
}

function Compositor({
  texto,
  setTexto,
  onEnviar,
}: {
  texto: string;
  setTexto: (t: string) => void;
  onEnviar: (t: string) => void;
}) {
  return (
    <form
      className="m-composer"
      onSubmit={(e) => {
        e.preventDefault();
        if (texto.trim()) onEnviar(texto.trim());
      }}
    >
      <label className="sr-only" htmlFor="p-pregunta">
        Escribe tu pregunta
      </label>
      <input
        id="p-pregunta"
        className="m-composer-input"
        placeholder="Escribe tu pregunta"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
      />
      <button
        type="submit"
        className="m-icon-btn m-press"
        data-variant="primary"
        aria-label="Enviar"
        disabled={!texto.trim()}
        style={{ width: 48, height: 48, borderRadius: 24 }}
      >
        <ArrowUp size={20} aria-hidden="true" />
      </button>
    </form>
  );
}

/** El copiloto, en el diseño elegido en el panel de prueba. */
function HojaPreguntar({
  open,
  seccion,
  onOpenChange,
}: {
  open: boolean;
  seccion: string;
  onOpenChange: (o: boolean) => void;
}) {
  const { disenos } = usePrototipo();
  const v = disenos.copiloto;
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const [texto, setTexto] = useState("");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const sugerencias = SUGERENCIAS[seccion] ?? SUGERENCIAS.hoy!;
  const contexto = CONTEXTO[seccion] ?? CONTEXTO.hoy!;
  const cerrar = (o: boolean) => {
    onOpenChange(o);
    if (!o) {
      window.clearTimeout(timer.current);
      setMensajes([]);
      setTexto("");
    }
  };
  const preguntar = (q: string) => {
    triggerHaptic("selection");
    setTexto("");
    setMensajes((m) => [
      ...(v === "b" ? m : []),
      { pregunta: q, listo: false },
    ]);
    timer.current = window.setTimeout(
      () =>
        setMensajes((m) =>
          m.map((x, i) => (i === m.length - 1 ? { ...x, listo: true } : x)),
        ),
      1100,
    );
  };
  const hay = mensajes.length > 0;
  const otra = (
    <button
      type="button"
      className="m-btn m-press"
      data-block=""
      onClick={() => setMensajes([])}
    >
      Otra pregunta
    </button>
  );

  if (v === "b")
    return (
      <Sheet open={open} onOpenChange={cerrar} layout="screen" title="Copiloto">
        <div className="p-chat-pantalla" style={{ flex: "1 0 auto" }}>
          {!hay && (
            <div className="m-copilot-glow p-chat-glow" aria-hidden="true" />
          )}
          {!hay && (
            <div className="m-stack p-aparece" style={{ gap: 8 }}>
              <p className="p-chat-saludo">
                Hola, {USUARIO.nombre}.
                <br />
                ¿En qué te ayudo?
              </p>
              <p className="m-sub">
                Respondo con tus datos de hoy y te digo de dónde sale cada
                cifra. Nada cambia sin tu «sí».
              </p>
            </div>
          )}
          <Chat mensajes={mensajes} />
          <div className="p-chat-pie">
            <div className="m-chips-scroll" style={{ margin: 0, padding: 0 }}>
              {sugerencias.map((s) => (
                <button
                  key={s}
                  type="button"
                  className="m-chip-toggle m-press p-chip-ico"
                  style={{ height: 40 }}
                  onClick={() => preguntar(s)}
                >
                  <Sparkles size={14} aria-hidden="true" />
                  {s}
                </button>
              ))}
            </div>
            <Compositor
              texto={texto}
              setTexto={setTexto}
              onEnviar={preguntar}
            />
          </div>
        </div>
      </Sheet>
    );

  if (v === "a")
    return (
      <Sheet open={open} onOpenChange={cerrar} title="Preguntar">
        {hay ? (
          <>
            <Chat mensajes={mensajes} />
            {mensajes.every((m) => m.listo) && otra}
          </>
        ) : (
          <>
            <div className="m-stack" style={{ gap: 8 }}>
              <span className="m-eyebrow">Lo que uso de tus datos</span>
              <div className="p-contexto">
                {contexto.map((c) => (
                  <span key={c.label}>
                    {c.label} <b>{c.valor}</b>
                  </span>
                ))}
              </div>
            </div>
            <div className="p-mosaico m-stagger" aria-label="Sugerencias">
              {sugerencias.map((s, i) => (
                <button
                  key={s}
                  type="button"
                  className="p-tile m-press"
                  data-ancho={
                    sugerencias.length % 2 === 1 && i === 0 ? "" : undefined
                  }
                  style={{ minHeight: 96 }}
                  onClick={() => preguntar(s)}
                >
                  <Haptic />
                  <Sparkles
                    size={16}
                    className="m-accent-text"
                    aria-hidden="true"
                    style={{ flex: "none" }}
                  />
                  <span className="p-tile-label" style={{ fontSize: 14 }}>
                    {s}
                  </span>
                </button>
              ))}
            </div>
            <Compositor
              texto={texto}
              setTexto={setTexto}
              onEnviar={preguntar}
            />
          </>
        )}
      </Sheet>
    );

  return (
    <Sheet
      open={open}
      onOpenChange={cerrar}
      title="Preguntar"
      description="Responde con tus datos de hoy y dice de dónde sale cada cifra."
    >
      {hay ? (
        <>
          <Chat mensajes={mensajes} />
          {mensajes.every((m) => m.listo) && otra}
        </>
      ) : (
        <>
          <ul
            className="m-stack"
            aria-label="Sugerencias"
            style={{ listStyle: "none", margin: 0, padding: 0 }}
          >
            {sugerencias.map((s) => (
              <li key={s}>
                <button
                  type="button"
                  className="m-option-card m-press"
                  style={{ width: "100%", textAlign: "left", minHeight: 56 }}
                  onClick={() => preguntar(s)}
                >
                  <Haptic />
                  <Sparkles
                    size={16}
                    className="m-accent-text"
                    aria-hidden="true"
                    style={{ flex: "none" }}
                  />
                  <span
                    className="m-list-row-title"
                    style={{ flex: 1, whiteSpace: "normal" }}
                  >
                    {s}
                  </span>
                  <ChevronRight
                    size={18}
                    className="m-chevron"
                    aria-hidden="true"
                  />
                </button>
              </li>
            ))}
          </ul>
          <form
            className="m-row"
            style={{ gap: 8 }}
            onSubmit={(e) => {
              e.preventDefault();
              if (texto.trim()) preguntar(texto.trim());
            }}
          >
            <label className="sr-only" htmlFor="p-pregunta">
              Escribe tu pregunta
            </label>
            <input
              id="p-pregunta"
              className="m-input"
              placeholder="Escribe tu pregunta"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
            />
            <button
              type="submit"
              className="m-icon-btn m-press"
              data-variant="primary"
              aria-label="Enviar"
              disabled={!texto.trim()}
              style={{ width: 48, height: 48, borderRadius: 24 }}
            >
              <ArrowUp size={20} aria-hidden="true" />
            </button>
          </form>
        </>
      )}
    </Sheet>
  );
}

/** Las hojas que cualquier pantalla del prototipo abre. */
export function HojasGlobales() {
  const { hoja, abrir } = usePrototipo();
  const cerrar = (o: boolean) => !o && abrir(null);
  const como = hoja?.tipo === "como" ? COMO_FUNCIONA[hoja.seccion] : null;
  return (
    <>
      <Sheet
        open={hoja?.tipo === "pendiente"}
        onOpenChange={cerrar}
        title={hoja?.tipo === "pendiente" ? hoja.titulo : ""}
        description="En el prototipo"
        icon={
          <span className="m-sheet-icon" data-tone="accent" aria-hidden="true">
            <Construction size={24} />
          </span>
        }
      >
        <p className="m-sheet-text">
          {hoja?.tipo === "pendiente" && hoja.texto
            ? hoja.texto
            : "Esta pantalla ya existe en la app y no cambia con la navegación nueva. Aquí solo se prueba cómo se llega a ella."}
        </p>
        <button
          type="button"
          className="m-btn m-press"
          data-block=""
          onClick={() => abrir(null)}
        >
          Entendido
        </button>
      </Sheet>

      <HojaPreguntar
        open={hoja?.tipo === "preguntar"}
        seccion={hoja?.tipo === "preguntar" ? hoja.seccion : "hoy"}
        onOpenChange={cerrar}
      />

      <Sheet
        open={hoja?.tipo === "como"}
        onOpenChange={cerrar}
        title={como?.titulo ?? ""}
      >
        <ol className="m-stack" style={{ margin: 0, paddingLeft: 20 }}>
          {como?.puntos.map((p) => (
            <li key={p} className="m-sheet-text">
              {p}
            </li>
          ))}
        </ol>
        <button
          type="button"
          className="m-btn m-press"
          data-block=""
          onClick={() => abrir(null)}
        >
          Entendido
        </button>
      </Sheet>
    </>
  );
}
