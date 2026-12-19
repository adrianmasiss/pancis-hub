"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import type { AssistantReply } from "@/features/assistant/types";
import {
  citationPreview,
  type CitationPreview,
} from "@/features/evidence/actions";
import { Sheet } from "@/mobile/ui/sheet";
import { sourceTypeLabel } from "@/mobile/screens/evidence/labels";

export type ReplySource = NonNullable<AssistantReply["sources"]>[number];

const ROLE: Record<string, { label: string; tone: "ok" | "warn" }> = {
  sustenta: { label: "Sostiene esta respuesta", tone: "ok" },
  matiza: { label: "Matiza esta respuesta", tone: "warn" },
  contradice: { label: "Contradice esta respuesta", tone: "warn" },
};

/**
 * La cita del copiloto en una hoja que sube encima del chat (ronda 4): el
 * estudio (título, autores, año y revista), lo que respalda la respuesta,
 * el nivel de respaldo y el enlace o DOI a la fuente completa. Se cierra
 * deslizando hacia abajo y el chat queda donde estaba (no se navega).
 */
export function CitationSheet({
  source,
  onClose,
}: {
  source: ReplySource | null;
  onClose: () => void;
}) {
  const ref = source ? (source.identifier ?? source.title) : null;
  const [loaded, setLoaded] = useState<{
    ref: string;
    data: CitationPreview | null;
  } | null>(null);
  useEffect(() => {
    if (!ref) return;
    let alive = true;
    void citationPreview(ref).then((data) => {
      if (alive) setLoaded({ ref, data });
    });
    return () => {
      alive = false;
    };
  }, [ref]);
  const a = loaded?.ref === ref ? loaded.data : null;
  const loading = Boolean(ref) && loaded?.ref !== ref;

  const grade = a?.evidenceGrade ?? source?.evidenceGrade ?? null;
  const role = source?.role ? ROLE[source.role] : undefined;
  const meta = [a?.journal, a?.year].filter(Boolean).join(" · ");
  // Lo que respalda la respuesta: solo la parte del documento que cita este
  // estudio (o la nota del claim). El resumen de la biblioteca no respalda
  // la respuesta: si no hay parte, se muestra aparte como lo que estudió.
  const passage = source?.note ?? null;
  const studied = passage ? null : (a?.summary ?? a?.keyPoints[0] ?? null);

  return (
    <Sheet
      open={source !== null}
      onOpenChange={(o) => !o && onClose()}
      title={a?.title ?? source?.title ?? "Fuente"}
      description={
        a?.authors || meta ? (
          <span className="m-cite-byline">
            {a?.authors && <span>{a.authors}</span>}
            {meta && <span className="m-num">{meta}</span>}
          </span>
        ) : loading ? (
          "Buscando el estudio…"
        ) : undefined
      }
    >
      <div className="m-cite">
        <div className="m-cite-tags">
          {a && (
            <span className="m-tag" data-tone="neutral">
              {sourceTypeLabel(a.sourceType)}
            </span>
          )}
          {grade && (
            <span className="m-tag" data-tone="ia">
              Nivel de evidencia {grade}
            </span>
          )}
          {role && (
            <span className="m-tag" data-tone={role.tone}>
              {role.label}
            </span>
          )}
        </div>

        {passage && (
          <section className="m-cite-passage" aria-labelledby="m-cite-why">
            <h3 id="m-cite-why" className="m-eyebrow">
              Lo que respalda la respuesta
            </h3>
            <blockquote>{passage}</blockquote>
          </section>
        )}

        {studied && (
          <section className="m-cite-passage" aria-labelledby="m-cite-studied">
            <h3 id="m-cite-studied" className="m-eyebrow">
              Qué dice la Base científica de este estudio
            </h3>
            <blockquote>{studied}</blockquote>
            {a?.libraryPlace && (
              <p className="m-cite-place">
                Base científica AMS · {a.libraryPlace}
              </p>
            )}
          </section>
        )}

        {(source?.population ?? a?.population) && (
          <p className="m-cite-line">
            <strong>Estudiado en:</strong> {source?.population ?? a?.population}
          </p>
        )}

        {a?.identifier && <p className="m-cite-line m-num">{a.identifier}</p>}

        {a?.url && (
          <a
            href={a.url}
            target="_blank"
            rel="noopener noreferrer"
            className="m-btn m-press"
            data-variant="primary"
            data-block=""
          >
            <ExternalLink size={16} aria-hidden="true" />
            {a.doi ? "Abrir la fuente (DOI)" : "Abrir la fuente completa"}
          </a>
        )}
        {a && (
          <Link
            href={`/evidencia?id=${a.id}`}
            className="m-btn m-press"
            data-block=""
          >
            Ver en la biblioteca
          </Link>
        )}
        {!loading && !a && (
          <p className="m-sub" style={{ fontSize: 13 }}>
            {source?.identifier
              ? "Este estudio no está en la biblioteca de la app; arriba va lo que trae la respuesta."
              : "Es una regla del documento del Método AMS, no un estudio: no tiene enlace externo."}
          </p>
        )}
      </div>
    </Sheet>
  );
}
