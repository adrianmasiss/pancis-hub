import type { MethodWarning } from "@/features/method/lib/targets";

/**
 * Los avisos del cálculo (§9.1 y §4): lo que se subió, se recortó o no se
 * pudo calcular. Van a la vista, nunca plegados ni en silencio. Las alertas
 * («alerta») van primero y en el tono de precaución; el resto, como nota.
 * Toma el color del texto que lo rodea: sirve en el teléfono y en la
 * computadora.
 */
export function MethodWarnings({
  warnings,
  extra = [],
}: {
  warnings: MethodWarning[] | null | undefined;
  /** Notas sueltas sin regla (por ejemplo, «sin % de grasa no se calcula…»). */
  extra?: string[];
}) {
  const order = { alerta: 0, aviso: 1, info: 2 } as const;
  const list = [...(warnings ?? [])].sort(
    (a, b) => order[a.level] - order[b.level],
  );
  if (list.length === 0 && extra.length === 0) return null;
  return (
    <ul className="method-warnings" aria-label="Avisos del cálculo">
      {list.map((w) => (
        <li key={`${w.rule}-${w.text.slice(0, 24)}`} data-level={w.level}>
          {w.text}
        </li>
      ))}
      {extra.map((t) => (
        <li key={t} data-level="info">
          {t}
        </li>
      ))}
    </ul>
  );
}

/** Lee los avisos guardados en `calculation_inputs` (paso 4 en adelante). */
export function warningsFrom(inputs: unknown): {
  warnings: MethodWarning[];
  extra: string[];
} {
  const o = (inputs ?? {}) as {
    warnings?: unknown;
    safety?: { energyAvailability?: { status?: string; reason?: unknown } };
  };
  const warnings = Array.isArray(o.warnings)
    ? (o.warnings as MethodWarning[]).filter(
        (w) => typeof w?.text === "string" && typeof w?.level === "string",
      )
    : [];
  const ea = o.safety?.energyAvailability;
  const extra =
    ea?.status === "sin_datos" && typeof ea.reason === "string"
      ? [ea.reason]
      : [];
  return { warnings, extra };
}
