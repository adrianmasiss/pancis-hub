"use client";

import { useState, useTransition } from "react";
import { saveLoadStep } from "@/features/method/load-steps-actions";
import {
  DEFAULT_LOAD_STEPS,
  LOAD_STEP_OPTIONS,
  fmtKg,
  type LoadKind,
  type LoadSteps,
} from "@/features/method/lib/progression";

const KINDS: { kind: LoadKind; label: string; hint: string }[] = [
  { kind: "barra", label: "Barra", hint: "dos discos, uno por lado" },
  { kind: "mancuernas", label: "Mancuernas", hint: "el siguiente par" },
  {
    kind: "maquina",
    label: "Máquinas y poleas",
    hint: "un escalón de la pila",
  },
];

/**
 * Cuánto sube la carga cuando toca subir (§7.1), por tipo de equipo. Son
 * valores por defecto que la persona ajusta a lo que tiene (p. ej.
 * mancuernas de 1 en 1 kg); cambian las metas de las próximas series.
 */
export function LoadStepsEditor({
  steps,
}: {
  steps: Partial<LoadSteps> | null;
}) {
  const [value, setValue] = useState<LoadSteps>({
    ...DEFAULT_LOAD_STEPS,
    ...steps,
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const choose = (kind: LoadKind, kg: number) => {
    if (value[kind] === kg) return;
    const before = value;
    setValue({ ...value, [kind]: kg });
    setError(null);
    start(async () => {
      const r = await saveLoadStep({ kind, kg });
      if ("error" in r) {
        setValue(before);
        setError(r.error);
      }
    });
  };

  return (
    <details className="ls">
      <summary className="ls-summary">
        <span className="ls-title">Cuánto sube la carga</span>
        <span className="ls-current">
          {KINDS.map((k) => `${fmtKg(value[k.kind])} kg`).join(" · ")}
        </span>
      </summary>
      <p className="ls-note">
        Cuando llegas al tope del rango, la meta sube un escalón. Ajústalo a lo
        que tienes; con cargas chicas, primero se suman repeticiones.
      </p>
      {KINDS.map((k) => (
        // Las tres filas con la misma forma: nombre y descripción a la
        // izquierda, valores a la derecha; sin espacio, las tres pasan los
        // valores abajo (consulta de contenedor en globals.css).
        <div key={k.kind} className="ls-row">
          <p className="ls-label" id={`ls-${k.kind}`}>
            {k.label}
            <span className="ls-hint">{k.hint}</span>
          </p>
          <div
            className="ls-options"
            role="radiogroup"
            aria-labelledby={`ls-${k.kind}`}
          >
            {LOAD_STEP_OPTIONS[k.kind].map((kg) => (
              <button
                key={kg}
                type="button"
                role="radio"
                aria-checked={value[k.kind] === kg}
                className="ls-chip"
                disabled={pending}
                onClick={() => choose(k.kind, kg)}
              >
                {fmtKg(kg)} kg
              </button>
            ))}
          </div>
        </div>
      ))}
      {error && (
        <p role="alert" className="ls-error">
          {error}
        </p>
      )}
    </details>
  );
}
