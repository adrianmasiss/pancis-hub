import { ExternalLink } from "lucide-react";
import {
  coachLinkLabel,
  methodNews,
  type RuleNews,
} from "@/features/method/lib/rule-news";
import { formatValue } from "@/lib/evidence/format-value";
import reglas from "@/features/method/reglas.json";

const fmtNum = (v: unknown) =>
  typeof v === "number" ? v.toLocaleString("es-ES") : formatValue(v);

const unitOf = (key: string) =>
  (reglas.registro as Record<string, { unidad?: string }>)[key]?.unidad ?? "";

function dayLabel(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y!, m! - 1, d!)).toLocaleDateString("es-ES", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/**
 * Novedades del Método AMS (última versión de reglas.json): cada regla nueva
 * o cambiada con su nombre, de dónde viene (reel o video del coach), su
 * nivel de evidencia y la fuente científica si la tiene. Sin escalas 1–10.
 */
export function MethodNews({
  phone,
  news = methodNews(),
}: {
  phone: boolean;
  news?: RuleNews[];
}) {
  if (!news.length) return null;
  const since = dayLabel(news[0]!.since);

  if (phone)
    return (
      <section
        className="m-card"
        aria-labelledby="novedades-metodo"
        data-testid="method-news"
      >
        <p className="m-eyebrow" data-tone="accent">
          Versión {reglas.version}
        </p>
        <h2 id="novedades-metodo" style={{ fontSize: 17, fontWeight: 700 }}>
          Novedades del método
        </h2>
        <p className="m-sub" style={{ marginTop: 4 }}>
          Lo que cambió el {since}: de dónde viene y cuánto lo respalda la
          evidencia.
        </p>
        <ul className="m-stack" style={{ gap: 8, marginTop: 10 }}>
          {news.map((n) => (
            <li key={n.id}>
              <NewsItem n={n} phone />
            </li>
          ))}
        </ul>
      </section>
    );

  return (
    <section
      className="surface-card border-hairline flex flex-col gap-3 rounded-2xl px-6 py-5"
      aria-labelledby="novedades-metodo"
      data-testid="method-news"
    >
      <div className="flex flex-col gap-1">
        <span className="label-micro text-subtle-foreground">
          Versión {reglas.version}
        </span>
        <h2
          id="novedades-metodo"
          className="text-foreground text-lg font-semibold"
        >
          Novedades del método
        </h2>
        <p className="text-muted-foreground text-[14px] leading-relaxed">
          Lo que cambió el {since}: de dónde viene y cuánto lo respalda la
          evidencia.
        </p>
      </div>
      <ul className="divide-hairline flex flex-col divide-y">
        {news.map((n) => (
          <li key={n.id}>
            <NewsItem n={n} phone={false} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function NewsItem({ n, phone }: { n: RuleNews; phone: boolean }) {
  const changed =
    n.kind === "valor" &&
    n.change === "cambia" &&
    n.before !== null &&
    n.before !== n.after;
  const tag = n.change === "nueva" ? "Nueva" : "Cambió";
  return (
    <details className={phone ? "" : "group py-3"} data-rule={n.id}>
      <summary
        className={
          phone
            ? "m-press"
            : "flex cursor-pointer list-none flex-wrap items-baseline gap-x-2 gap-y-1"
        }
        style={phone ? { listStyle: "none", cursor: "pointer" } : undefined}
      >
        <span className={phone ? "m-ev-title" : "text-[15px] font-medium"}>
          {n.name}
        </span>{" "}
        <span
          className={phone ? "m-tag" : "label-micro text-caution"}
          data-tone={phone ? "neutral" : undefined}
        >
          {tag}
        </span>{" "}
        {n.level ? (
          <span
            className={phone ? "m-tag" : "label-micro text-positive"}
            data-tone={phone ? "ia" : undefined}
          >
            Nivel {n.level}
          </span>
        ) : null}
      </summary>
      <div
        className={phone ? "m-stack" : "mt-2 flex flex-col gap-2"}
        style={phone ? { gap: 6, marginTop: 6 } : undefined}
      >
        {changed ? (
          <p
            className={phone ? "m-sheet-text" : "num text-[14px]"}
            data-testid="news-before-after"
          >
            Antes {fmtNum(n.before)} → ahora {fmtNum(n.after)}{" "}
            {unitOf(n.id)}
          </p>
        ) : null}
        <p
          className={
            phone
              ? "m-sheet-text"
              : "text-muted-foreground text-[14px] leading-[1.6] text-pretty"
          }
        >
          {n.text}
        </p>
        {n.coach.length ? (
          <LinkList
            phone={phone}
            title="De dónde viene"
            links={n.coach.map((c) => ({ href: c.url, label: coachLinkLabel(c) }))}
          />
        ) : null}
        {n.science.length ? (
          <LinkList
            phone={phone}
            title="Fuente científica"
            links={n.science.map((s) => ({ href: s.url, label: s.cita }))}
          />
        ) : (
          <p
            className={
              phone ? "m-sub" : "text-subtle-foreground text-[13px] leading-snug"
            }
          >
            Sin estudio que fije este número: es regla del método o del
            producto.
          </p>
        )}
      </div>
    </details>
  );
}

function LinkList({
  phone,
  title,
  links,
}: {
  phone: boolean;
  title: string;
  links: { href: string; label: string }[];
}) {
  return (
    <div>
      <p className={phone ? "m-eyebrow" : "text-subtle-foreground label-micro"}>
        {title}
      </p>
      <ul className="flex flex-col gap-1" style={{ marginTop: 4 }}>
        {links.map((l) => (
          <li key={l.href}>
            <a
              href={l.href}
              target="_blank"
              rel="noopener noreferrer"
              className={
                phone
                  ? "m-link"
                  : "text-foreground inline-flex items-center gap-1 text-[14px] underline-offset-2 hover:underline"
              }
            >
              {l.label}
              <ExternalLink size={12} aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
