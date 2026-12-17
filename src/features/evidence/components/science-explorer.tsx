"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import type {
  ScienceLibrary,
  ScienceSource,
} from "@/features/evidence/science-library";
import {
  VERDICTS,
  verdictCounts,
  type Verdict,
} from "@/features/evidence/lib/science-topics";
import { cn } from "@/lib/utils";

/** El veredicto no es decorativo: «Se corrige» no se lee igual que «Respaldada». */
const VERDICT_TONE: Record<Verdict, string> = {
  Respaldada: "text-positive border-positive/40",
  "Con matiz": "text-caution border-caution/40",
  "Se corrige": "text-critical border-critical/40",
  "Sin evidencia": "text-muted-foreground border-hairline",
};

const GRADE_TONE: Record<string, string> = {
  A: "text-positive",
  B: "text-positive",
  C: "text-caution",
  X: "text-critical",
};

/**
 * La Base científica en Evidencia (especificación §10): fichas por tema y el
 * Método AMS frente a la ciencia con filtro por veredicto. Cada dato lleva su
 * nivel (del documento) y sus estudios del catálogo con población,
 * limitaciones y enlace. Lo que el catálogo no tiene se dice, no se rellena.
 */
export function ScienceExplorer({
  library,
  phone,
}: {
  library: ScienceLibrary;
  phone: boolean;
}) {
  const [view, setView] = useState<"temas" | "contraste">("temas");
  const [filter, setFilter] = useState<Verdict | null>(null);
  const counts = verdictCounts(library.contrast);
  const rows = filter
    ? library.contrast.filter((r) => r.verdict === filter)
    : library.contrast;

  return (
    <div className="flex flex-col gap-5">
      <div
        role="tablist"
        aria-label="Vista de la Base científica"
        className={
          phone
            ? "m-seg"
            : "border-hairline flex w-fit gap-1 rounded-full border p-1"
        }
      >
        {(
          [
            ["temas", "Por tema", "Por tema"],
            // En el teléfono el nombre largo se partía en dos líneas y la
            // píldora del segmento quedaba descuadrada.
            ["contraste", "Método frente a la ciencia", "Frente a la ciencia"],
          ] as const
        ).map(([id, label, short]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={view === id}
            onClick={() => setView(id)}
            className={
              phone
                ? "m-seg-item"
                : cn(
                    "rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors",
                    view === id
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:text-foreground",
                  )
            }
          >
            {phone && view === id ? (
              <span className="m-seg-thumb" aria-hidden="true" />
            ) : null}
            <span className="relative">{phone ? short : label}</span>
          </button>
        ))}
      </div>

      {view === "temas" ? (
        <>
          <dl className="text-muted-foreground grid gap-x-4 gap-y-1 text-[13px] sm:grid-cols-2">
            {library.legend.map((l) => (
              <div key={l.grade} className="flex gap-2">
                <dt
                  className={cn(
                    "font-semibold whitespace-nowrap",
                    GRADE_TONE[l.grade],
                  )}
                >
                  Nivel {l.grade}
                </dt>
                <dd>{l.meaning}</dd>
              </div>
            ))}
          </dl>
          <ul className="flex flex-col gap-3" data-testid="fichas-tema">
            {library.topics.map((topic) => (
              <li key={topic.number}>
                <details className="surface-card border-hairline group rounded-2xl px-5 py-4">
                  <summary className="flex cursor-pointer list-none flex-col gap-1">
                    <span className="label-micro text-subtle-foreground">
                      Tema {topic.number}
                    </span>
                    <span className="text-[17px] font-semibold">
                      {topic.title}
                    </span>
                    {topic.lead ? (
                      <span className="text-muted-foreground text-[14px] leading-relaxed text-pretty">
                        {topic.lead}
                      </span>
                    ) : null}
                  </summary>
                  <div className="mt-4 flex flex-col gap-5">
                    {topic.subtopics.map((sub, i) => (
                      <section key={i} className="flex flex-col gap-3">
                        {sub.title ? (
                          <h3 className="text-[14px] font-semibold">
                            {sub.title}
                          </h3>
                        ) : null}
                        <ul className="flex flex-col gap-3">
                          {sub.points.map((p, j) => (
                            <li
                              key={j}
                              className="border-hairline flex flex-col gap-2 border-l-2 pl-3"
                            >
                              <p className="text-[14px] leading-relaxed text-pretty">
                                {p.grade ? (
                                  <span
                                    className={cn(
                                      "label-micro mr-2 font-semibold",
                                      GRADE_TONE[p.grade],
                                    )}
                                  >
                                    Nivel {p.grade}
                                  </span>
                                ) : null}
                                {p.text}
                              </p>
                              <Sources sources={p.sources} />
                            </li>
                          ))}
                        </ul>
                      </section>
                    ))}
                  </div>
                </details>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <>
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Filtrar por veredicto"
          >
            <FilterChip
              active={filter === null}
              onClick={() => setFilter(null)}
            >
              Todas · {library.contrast.length}
            </FilterChip>
            {VERDICTS.map((v) => (
              <FilterChip
                key={v}
                active={filter === v}
                onClick={() => setFilter(filter === v ? null : v)}
              >
                {v} · {counts[v]}
              </FilterChip>
            ))}
          </div>
          <ul className="flex flex-col gap-3" data-testid="contraste">
            {rows.map((r, i) => (
              <li
                key={`${r.area}-${i}`}
                className="surface-card border-hairline flex flex-col gap-2 rounded-2xl px-5 py-4"
                data-verdict={r.verdict}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={cn(
                      "label-micro rounded-full border px-2 py-0.5",
                      VERDICT_TONE[r.verdict],
                    )}
                  >
                    {r.verdict}
                  </span>
                  <span className="label-micro text-subtle-foreground">
                    {r.area}
                  </span>
                </div>
                <p className="text-[15px] font-medium text-pretty">{r.rule}</p>
                <p className="text-muted-foreground text-[14px] leading-relaxed text-pretty">
                  <span className="text-foreground font-medium">
                    Qué aplicar:{" "}
                  </span>
                  {r.apply}
                </p>
                {r.source ? (
                  <Sources sources={r.sources} cited={r.source} />
                ) : (
                  <p className="text-subtle-foreground text-[12px]">
                    Sin estudio citado: es opinión o práctica no probada.
                  </p>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "rounded-full border px-3 py-1 text-[13px] font-medium transition-colors",
        active
          ? "bg-foreground text-background border-transparent"
          : "border-hairline text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

/** Los estudios del catálogo de un dato, con lo que permite juzgarlos. */
function Sources({
  sources,
  cited,
}: {
  sources: ScienceSource[];
  cited?: string;
}) {
  if (!sources.length)
    return (
      <p className="text-subtle-foreground text-[12px]">
        {cited
          ? `Fuente: ${cited} (no está en el catálogo, sin enlace).`
          : "Sin estudio enlazado en el catálogo."}
      </p>
    );
  return (
    <ul className="flex flex-col gap-2">
      {sources.map((s) => (
        <li
          key={s.id}
          className="bg-muted/30 flex flex-col gap-1 rounded-xl px-3 py-2 text-[12px]"
        >
          <span className="text-foreground font-medium text-pretty">
            {s.title}
            {s.year ? ` (${s.year})` : ""}
          </span>
          <span className="text-muted-foreground">
            <span className="font-medium">Población: </span>
            {s.population ?? "no registrada"}
          </span>
          <span className="text-muted-foreground">
            <span className="font-medium">Limitaciones: </span>
            {s.limitations ?? "no registradas"}
          </span>
          {s.url ? (
            <a
              href={s.url}
              target="_blank"
              rel="noreferrer"
              className="text-foreground inline-flex w-fit items-center gap-1 underline underline-offset-2"
            >
              {s.linkLabel}
              <ExternalLink size={12} aria-hidden="true" />
            </a>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
