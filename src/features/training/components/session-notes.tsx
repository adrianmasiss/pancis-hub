import { Pause, Trophy, TrendingUp } from "lucide-react";
import "./session-notes.css";
import type { SessionSummaryNotes } from "@/features/method/lib/progression";

/**
 * Lo que deja la sesión (SES-RESUMEN-01): récords, lo que subió frente a la
 * vez anterior y lo que conviene mantener. Celebra con mesura: una línea por
 * cosa, sin confeti. Toma el color del texto que lo rodea, así sirve en la
 * computadora y en el teléfono.
 */
export function SessionNotes({ notes }: { notes: SessionSummaryNotes }) {
  const groups = [
    { key: "records", title: "Récords", icon: Trophy, items: notes.records },
    { key: "up", title: "Subió", icon: TrendingUp, items: notes.up },
    { key: "keep", title: "Conviene mantener", icon: Pause, items: notes.keep },
  ].filter((g) => g.items.length > 0);

  if (!groups.length)
    return (
      <p className="sn-empty">
        Sin récords ni cambios frente a la vez anterior: sesión de
        consolidación. La constancia también suma.
      </p>
    );

  return (
    <div className="sn">
      {groups.map(({ key, title, icon: Icon, items }) => (
        <section key={key} className="sn-group" data-kind={key}>
          <h3 className="sn-title">
            <Icon size={14} strokeWidth={2.2} aria-hidden="true" />
            {title}
          </h3>
          <ul>
            {items.map((i) => (
              <li key={i.exerciseId + i.text}>{i.text}</li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
