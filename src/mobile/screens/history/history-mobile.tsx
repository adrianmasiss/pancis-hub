import { History as HistoryIcon } from "lucide-react";
import type { ChangeEntry } from "@/features/history/queries";
import { messages } from "@/i18n/es-419";
import { BackButton } from "@/mobile/ui/back-button";

const t = messages.history;

const TONO: Record<ChangeEntry["origin"], "neutral" | "ia" | "coach" | "accent"> =
  { usuario: "neutral", ia: "ia", sistema: "coach", importacion: "accent" };

/** «6 nov, 14:32» en la zona del usuario, no la del servidor. */
function cuando(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat("es-CR", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone,
  })
    .format(new Date(iso))
    .replace(".", "");
}

/** Los valores se guardan como jsonb con claves ya legibles en español. */
function valores(v: Record<string, unknown> | null): string {
  if (!v) return "—";
  const partes = Object.entries(v)
    .filter(([, x]) => x !== null && x !== undefined && x !== "")
    .map(([k, x]) => `${k.replace(/_/g, " ")}: ${String(x)}`);
  return partes.length ? partes.join(" · ") : "—";
}

/**
 * Historial de cambios en telefono: lo que cambio, quien lo hizo (tu, la IA,
 * el sistema), cuando, y el antes y el despues. Mismos datos que escritorio.
 */
export function HistoryMobile({
  entries,
  timezone,
}: {
  entries: ChangeEntry[];
  timezone: string;
}) {
  return (
    <div className="m-screen" data-m-fullscreen="">
      <header className="m-step-head">
        <BackButton fallback="/configuracion" label="Volver" />
        <h1 className="m-title" style={{ fontSize: 26 }}>
          {t.title}
        </h1>
      </header>
      <div className="m-body m-stagger">
        <p className="m-sub">{t.description}</p>
        {entries.length === 0 ? (
          <div className="m-empty">
            <HistoryIcon size={28} aria-hidden="true" />
            <p className="m-sheet-text">{t.empty}</p>
          </div>
        ) : (
          <ul className="m-stack" style={{ gap: 10 }}>
            {entries.map((e) => (
              <li key={e.id} className="m-card m-chg" data-size="sm">
                <div className="m-chg-head">
                  <span className="m-chg-action">
                    {t.actions[e.action as keyof typeof t.actions] ?? e.action}
                  </span>
                  <span className="m-tag" data-tone={TONO[e.origin]}>
                    {t.origins[e.origin]}
                  </span>
                  <time className="m-chg-when m-num" dateTime={e.createdAt}>
                    {cuando(e.createdAt, timezone)}
                  </time>
                </div>
                <dl className="m-chg-diff">
                  <div>
                    <dt>{t.before}</dt>
                    <dd>{valores(e.previousValues)}</dd>
                  </div>
                  <div>
                    <dt>{t.after}</dt>
                    <dd>{valores(e.newValues)}</dd>
                  </div>
                  {e.reason && (
                    <div>
                      <dt>{t.reason}</dt>
                      <dd>{e.reason}</dd>
                    </div>
                  )}
                </dl>
              </li>
            ))}
          </ul>
        )}
        {entries.length > 0 && (
          <p className="m-sub" style={{ fontSize: 12 }}>
            {t.retentionNote}
          </p>
        )}
      </div>
    </div>
  );
}
