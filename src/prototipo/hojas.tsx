"use client";

import { useState } from "react";
import { ArrowUp, ChevronRight, Construction, Sparkles } from "lucide-react";
import { Sheet } from "@/mobile/ui/sheet";
import { Haptic } from "@/mobile/ui/haptic";
import { usePrototipo } from "./estado";
import { COMO_FUNCIONA, SUGERENCIAS } from "./textos";

/** El copiloto en una hoja, con 3–4 sugerencias de la pantalla. */
function HojaPreguntar({
  open,
  seccion,
  onOpenChange,
}: {
  open: boolean;
  seccion: string;
  onOpenChange: (o: boolean) => void;
}) {
  const [pregunta, setPregunta] = useState<string | null>(null);
  const [texto, setTexto] = useState("");
  const sugerencias = SUGERENCIAS[seccion] ?? SUGERENCIAS.hoy!;
  const cerrar = (o: boolean) => {
    onOpenChange(o);
    if (!o) {
      setPregunta(null);
      setTexto("");
    }
  };
  return (
    <Sheet
      open={open}
      onOpenChange={cerrar}
      title="Preguntar"
      description="Responde con tus datos de hoy y dice de dónde sale cada cifra."
    >
      {pregunta ? (
        <div className="m-stack" aria-live="polite">
          <div className="m-bubble">{pregunta}</div>
          <article className="m-reply">
            <p className="m-sheet-text">
              En el prototipo: aquí el copiloto respondería con tu plan, tu
              entreno y tu progreso, y propondría un cambio con el antes y el
              después para que lo confirmes.
            </p>
            <p className="m-reply-action">Nada cambia sin tu «sí».</p>
          </article>
          <button
            type="button"
            className="m-btn m-press"
            data-block=""
            onClick={() => setPregunta(null)}
          >
            Otra pregunta
          </button>
        </div>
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
                  onClick={() => setPregunta(s)}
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
              if (texto.trim()) setPregunta(texto.trim());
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
