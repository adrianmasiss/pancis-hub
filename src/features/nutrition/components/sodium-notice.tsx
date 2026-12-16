import type { SodiumStatus } from "@/features/nutrition/lib/sodium";

const mg = (x: number) => x.toLocaleString("es-ES");

/**
 * Presión alta (SEG-HTA-01): el sodio del día contra su tope. Lo comido
 * solo avisa; nunca bloquea registrar.
 */
export function SodiumNotice({
  status,
  mobile = false,
}: {
  status: SodiumStatus;
  mobile?: boolean;
}) {
  const head = `Sodio: ${mg(status.eatenMg)} de ${mg(status.maxMg)} mg como máximo`;
  const missing =
    status.unknownItems > 0
      ? ` ${status.unknownItems} ${status.unknownItems === 1 ? "alimento no trae" : "alimentos no traen"} el dato, así que puede ser más.`
      : "";
  const body = status.over
    ? `${status.text} ${status.alternative}`
    : `Por tu presión alta, el sodio tiene un tope al día.${missing}`;
  // SEG-HTA-01: el total no incluye la sal que se agrega al cocinar ni en la
  // mesa; se dice siempre, no solo cuando pasa del tope.
  const salt =
    " El total no incluye la sal que agregas al cocinar o en la mesa: úsala con medida.";
  if (mobile)
    return (
      <p
        className="m-notice"
        data-tone={status.over ? "warn" : "ia"}
        role="status"
        data-numeros
      >
        <span>
          <strong>{head}.</strong> {body}
          {salt}
        </span>
      </p>
    );
  return (
    <p
      role="status"
      data-numeros
      className="border-hairline rounded-xl border px-4 py-3 text-[13px] leading-snug"
      style={
        status.over ? { borderColor: "var(--m-warn, #f5a524)" } : undefined
      }
    >
      <strong className="tabular-nums">{head}.</strong>{" "}
      <span className="text-muted-foreground">
        {body}
        {salt}
      </span>
    </p>
  );
}
