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
      <span className="text-muted-foreground">{body}</span>
    </p>
  );
}
