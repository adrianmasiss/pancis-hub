import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { isPhone } from "@/lib/device";
import { BackButton } from "@/mobile/ui/back-button";
import { ViewHeader } from "@/components/shared/view-header";
import { MethodMarkdown } from "@/features/method/components/method-markdown";
import { MethodNews } from "@/features/method/components/method-news";
import {
  getMethodDoc,
  METHOD_DOCS,
  searchIndex,
  type MethodDoc,
} from "@/features/method/lib/documents";
import { normalize } from "@/features/method/lib/knowledge";

export const metadata: Metadata = { title: "Método AMS" };

const href = (doc?: string, s?: string) =>
  `/evidencia/metodo${doc ? `?doc=${doc}${s ? `&s=${s}` : ""}` : ""}`;

/**
 * Método AMS: el documento principal de Evidencia. Los cuatro documentos que
 * sigue la app (base, plantillas y guía de personalización), completos y
 * por secciones, con búsqueda. Es el mismo texto que lee la IA.
 */
export default async function MethodDocsPage({
  searchParams,
}: {
  searchParams: Promise<{ doc?: string; s?: string; q?: string }>;
}) {
  const { doc: docId, s, q } = await searchParams;
  const phone = await isPhone();
  const doc = getMethodDoc(docId);
  const section = doc?.sections.find((x) => x.id === s);

  if (doc && section) {
    const i = doc.sections.indexOf(section);
    const prev = doc.sections[i - 1];
    const next = doc.sections[i + 1];
    const nav = (
      <nav
        className={phone ? "m-stack" : "grid gap-3 sm:grid-cols-2"}
        style={phone ? { gap: 8 } : undefined}
        aria-label="Secciones"
      >
        {prev && (
          <Link
            href={href(doc.id, prev.id)}
            className={phone ? "m-btn m-press" : navLink}
            data-block=""
          >
            <ChevronLeft size={16} aria-hidden="true" />
            <span className="truncate">{prev.title}</span>
          </Link>
        )}
        {next && (
          <Link
            href={href(doc.id, next.id)}
            className={phone ? "m-btn m-press" : `${navLink} sm:col-start-2`}
            data-variant={phone ? "primary" : undefined}
            data-block=""
          >
            <span className="truncate">{next.title}</span>
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
        )}
      </nav>
    );

    if (phone)
      return (
        <div className="m-screen" data-m-fullscreen="">
          <header className="m-step-head">
            <BackButton fallback={href()} label="Volver al Método AMS" />
            <span style={{ fontSize: 15, fontWeight: 700 }}>Método AMS</span>
          </header>
          <article className="m-reader">
            <p className="m-eyebrow" data-tone="accent">
              {doc.title}
            </p>
            <h1 className="m-reader-title">{section.title}</h1>
            <MethodMarkdown md={section.md} />
            {nav}
          </article>
        </div>
      );

    return (
      <div className="mx-auto flex w-full max-w-[760px] flex-col gap-8">
        <Link
          href={href()}
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-[13px]"
        >
          <ChevronLeft size={14} aria-hidden="true" />
          Método AMS · {doc.title}
        </Link>
        <h1 className="text-foreground text-3xl font-semibold tracking-tight text-balance">
          {section.title}
        </h1>
        <MethodMarkdown md={section.md} />
        {nav}
      </div>
    );
  }

  const query = q?.trim() ?? "";
  const results = query ? buscar(query) : null;

  const lista = (
    <>
      <form
        action="/evidencia/metodo"
        className={
          phone
            ? "m-search"
            : "border-hairline flex h-11 items-center gap-2 rounded-full border px-4"
        }
        role="search"
      >
        <Search size={18} aria-hidden="true" className="shrink-0 opacity-60" />
        <input
          type="search"
          name="q"
          defaultValue={query}
          placeholder="Buscar en el método: déficit, pasos, R2…"
          aria-label="Buscar en el método"
          className={
            phone ? undefined : "w-full bg-transparent text-[15px] outline-none"
          }
        />
      </form>

      {results ? (
        <section className="flex flex-col gap-3" aria-live="polite">
          <p
            className={
              phone ? "m-eyebrow" : "label-micro text-subtle-foreground"
            }
          >
            {results.length === 0
              ? "Nada coincide. Prueba con otra palabra."
              : `${results.length} ${results.length === 1 ? "sección" : "secciones"}`}
          </p>
          <ul className={phone ? "method-toc" : "flex flex-col gap-2"}>
            {results.map((r) => (
              <li key={`${r.doc}-${r.id}`}>
                <SectionLink
                  phone={phone}
                  href={href(r.doc, r.id)}
                  title={r.title}
                  sub={r.docTitle}
                />
              </li>
            ))}
          </ul>
        </section>
      ) : (
        METHOD_DOCS.map((d) => <DocBlock key={d.id} doc={d} phone={phone} />)
      )}
    </>
  );

  const intro =
    "La base de todo lo que la app te recomienda: cuando una idea general choca con el método, gana el método (salvo en seguridad médica). Es el mismo texto que lee la IA.";

  if (phone)
    return (
      <div className="m-screen" data-m-fullscreen="">
        <header className="m-step-head">
          <BackButton fallback="/evidencia" label="Volver a Evidencia" />
          <h1 className="m-title" style={{ fontSize: 26 }}>
            Método AMS
          </h1>
        </header>
        <div className="m-body m-stack" style={{ gap: 18 }}>
          <p className="m-sub">{intro}</p>
          {query ? null : <MethodNews phone />}
          {lista}
        </div>
      </div>
    );

  return (
    <div className="mx-auto flex w-full max-w-[860px] flex-col gap-10">
      <ViewHeader title="Método AMS" meta="Documento principal de Evidencia">
        <p className="text-muted-foreground mt-3 max-w-[62ch] text-[15px] leading-[1.65] text-pretty">
          {intro}
        </p>
      </ViewHeader>
      {query ? null : <MethodNews phone={false} />}
      {lista}
    </div>
  );
}

const navLink =
  "surface-card border-hairline hover:bg-muted/40 flex min-w-0 items-center gap-2 rounded-xl px-4 py-3 text-[14px] font-medium";

function DocBlock({ doc, phone }: { doc: MethodDoc; phone: boolean }) {
  return (
    <section className="flex flex-col gap-3" aria-labelledby={`doc-${doc.id}`}>
      <div className="flex flex-col gap-1">
        <h2
          id={`doc-${doc.id}`}
          className={
            phone ? "m-card-title" : "text-foreground text-xl font-semibold"
          }
        >
          {doc.title}
        </h2>
        <p
          className={
            phone
              ? "m-sub"
              : "text-muted-foreground text-[14px] leading-relaxed"
          }
        >
          {doc.description}
        </p>
      </div>
      <ol
        className={
          phone
            ? "method-toc"
            : "surface-card border-hairline divide-hairline flex flex-col"
        }
      >
        {doc.sections.map((s) => (
          <li key={s.id}>
            <SectionLink
              phone={phone}
              href={href(doc.id, s.id)}
              title={s.title}
              plain
            />
          </li>
        ))}
      </ol>
    </section>
  );
}

function SectionLink({
  phone,
  href: to,
  title,
  sub,
  plain,
}: {
  phone: boolean;
  href: string;
  title: string;
  sub?: string;
  plain?: boolean;
}) {
  if (phone)
    return (
      <Link href={to} className="m-press">
        <span>
          {title}
          {sub && (
            <span className="m-sub" style={{ display: "block", fontSize: 12 }}>
              {sub}
            </span>
          )}
        </span>
        <ChevronRight size={16} aria-hidden="true" />
      </Link>
    );
  return (
    <Link
      href={to}
      className={`hover:bg-muted/40 flex items-center gap-3 px-5 py-3 ${plain ? "" : "surface-card border-hairline rounded-xl"}`}
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-foreground text-[15px]">{title}</span>
        {sub && (
          <span className="text-subtle-foreground text-[12px]">{sub}</span>
        )}
      </span>
      <ChevronRight size={16} className="opacity-50" aria-hidden="true" />
    </Link>
  );
}

/** Todas las palabras tienen que estar; el título pesa más que el cuerpo. */
function buscar(query: string) {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  return searchIndex()
    .filter((r) => words.every((w) => r.text.includes(w)))
    .map((r) => ({
      ...r,
      score: words.filter((w) => normalize(r.title).includes(w)).length,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 30);
}
