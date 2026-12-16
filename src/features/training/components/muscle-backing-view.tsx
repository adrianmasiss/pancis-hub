import { ExternalLink } from "lucide-react";
import {
  CONFIDENCE_MEANING,
  ROLE_LABEL,
  type MuscleBacking,
  type MuscleRole,
} from "@/features/training/lib/muscle-backing";

const ROLES: MuscleRole[] = ["directo", "indirecto", "menor"];

/**
 * Qué músculos trabaja el ejercicio y con qué respaldo (paso 8): el rol de
 * cada músculo (conteo fraccional de Pelland 2026), el nivel de la etiqueta
 * (A/B/C), la nota y las referencias con su enlace. Sin escalas internas.
 */
export function MuscleBackingView({
  backing,
  phone,
}: {
  backing: MuscleBacking;
  phone: boolean;
}) {
  return (
    <div
      className={phone ? "m-stack" : "flex flex-col gap-3"}
      style={phone ? { gap: 10 } : undefined}
      data-testid="respaldo-musculos"
    >
      {ROLES.map((role) => {
        const list = backing.muscles.filter((m) => m.role === role);
        if (!list.length) return null;
        return (
          <div
            key={role}
            className={phone ? "m-ex-muscle-group" : "flex flex-col gap-1"}
          >
            <p
              className={
                phone
                  ? "m-ex-muscle-title"
                  : "text-muted-foreground text-[12px]"
              }
            >
              {ROLE_LABEL[role]}
            </p>
            {phone ? (
              <div className="m-muscles">
                {list.map((m) => (
                  <span
                    key={m.id}
                    className="m-muscle"
                    data-primary={role === "directo" ? "" : undefined}
                    data-secondary={role === "directo" ? undefined : ""}
                  >
                    {m.name}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-[14px]">
                {list.map((m) => m.name).join(" · ")}
              </p>
            )}
          </div>
        );
      })}
      <p
        className={
          phone
            ? "m-ex-stats-note"
            : "text-muted-foreground text-[13px] leading-relaxed"
        }
      >
        {backing.confidence ? (
          <>
            <strong>Respaldo {backing.confidence}:</strong>{" "}
            {CONFIDENCE_MEANING[backing.confidence]}{" "}
          </>
        ) : null}
        {backing.note}
      </p>
      {backing.references.length > 0 ? (
        <ul className="flex flex-col gap-1.5 text-[12px]">
          {backing.references.map((r) => (
            <li key={r.key} className="text-muted-foreground text-pretty">
              {r.citation}{" "}
              {r.url ? (
                <a
                  href={r.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-foreground inline-flex items-center gap-1 underline underline-offset-2"
                >
                  {r.linkLabel}
                  <ExternalLink size={11} aria-hidden="true" />
                </a>
              ) : (
                <span>(sin DOI ni PMID en la referencia)</span>
              )}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
