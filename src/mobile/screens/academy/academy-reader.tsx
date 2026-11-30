import Link from "next/link";
import { ChevronRight, ExternalLink, Info, Sparkles } from "lucide-react";
import type { ArticleDetail } from "@/features/academy/queries";
import { messages } from "@/i18n/es-419";
import { BackButton } from "@/mobile/ui/back-button";

const t = messages.academy;

const capitalizar = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function fecha(iso: string): string {
  return new Intl.DateTimeFormat("es-CR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(iso));
}

/**
 * Lectura de un articulo de Academia: la misma vista que la de Evidencia
 * (titulo grande, resumen destacado, texto a 16/1,6), con los puntos clave,
 * las referencias y lo relacionado. Si es demostrativo se avisa arriba.
 */
export function AcademyReader({ article: a }: { article: ArticleDetail }) {
  const parrafos = a.body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const pregunta = `Sobre el artículo «${a.title}»: `;

  return (
    <div className="m-screen" data-m-fullscreen="">
      <header className="m-step-head">
        <BackButton fallback="/academia" label={`Volver a ${t.title}`} />
        <span style={{ fontSize: 15, fontWeight: 700 }}>{t.title}</span>
      </header>

      <article className="m-reader">
        <div className="m-ev-meta">
          <span>{capitalizar(a.category)}</span>
          {a.level && (
            <span className="m-tag" data-tone="neutral">
              {t.levels[a.level as keyof typeof t.levels] ?? a.level}
            </span>
          )}
          {a.evidenceLevel && a.evidenceLevel !== "demostrativo" && (
            <span className="m-tag" data-tone="ia">
              {
                t.evidenceLevels[
                  a.evidenceLevel as keyof typeof t.evidenceLevels
                ]
              }
            </span>
          )}
        </div>
        <h1 className="m-reader-title">{a.title}</h1>
        <p className="m-reader-source">
          {a.readingMinutes ? (
            <span>
              <span className="m-num">{a.readingMinutes}</span> {t.readingTime}
            </span>
          ) : null}
          {a.reviewedAt && (
            <span>
              {t.reviewedAt} el {fecha(a.reviewedAt)}
            </span>
          )}
        </p>

        {a.evidenceLevel === "demostrativo" && (
          <p className="m-notice" data-tone="warn">
            <Info size={18} aria-hidden="true" style={{ flex: "none" }} />
            {t.demoNotice}
          </p>
        )}

        <section className="m-reader-key" aria-labelledby="m-acad-key">
          <h2 id="m-acad-key" className="m-eyebrow">
            En resumen
          </h2>
          <p>{a.summary}</p>
          {a.keyPoints.length > 0 && (
            <ul>
              {a.keyPoints.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          )}
        </section>

        {parrafos.length > 0 && (
          <div className="m-reader-body">
            {parrafos.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        )}

        {a.references.length > 0 && (
          <section className="m-reader-facts" aria-labelledby="m-acad-refs">
            <h2 id="m-acad-refs" className="m-eyebrow">
              {t.referencesTitle}
            </h2>
            <ol className="m-acad-refs">
              {a.references.map((r) => (
                <li key={r.id}>
                  {r.url ? (
                    <a href={r.url} target="_blank" rel="noopener noreferrer">
                      {r.citation}
                      <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  ) : (
                    r.citation
                  )}
                </li>
              ))}
            </ol>
          </section>
        )}

        <Link
          href={`/asistente?borrador=${encodeURIComponent(pregunta)}`}
          className="m-btn m-press"
          data-variant="primary"
          data-block=""
        >
          <Sparkles size={18} aria-hidden="true" />
          Preguntarle al copiloto sobre esto
        </Link>

        {a.related.length > 0 && (
          <section className="m-stack" style={{ gap: 8 }} aria-labelledby="m-acad-rel">
            <h2 id="m-acad-rel" className="m-eyebrow">
              {t.relatedTitle}
            </h2>
            <ul className="m-stack" style={{ gap: 8 }}>
              {a.related.map((r) => (
                <li key={r.id}>
                  <Link
                    href={`/academia/${r.slug}`}
                    className="m-list-row m-press"
                  >
                    <span className="m-list-row-main">
                      <span className="m-list-row-title">{r.title}</span>
                      <span className="m-list-row-sub">{r.summary}</span>
                    </span>
                    <ChevronRight
                      size={18}
                      className="m-chevron"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </article>
    </div>
  );
}
