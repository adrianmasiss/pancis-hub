"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight, Clock, Search } from "lucide-react";
import type { ArticleSummary } from "@/features/academy/queries";
import { messages } from "@/i18n/es-419";

const t = messages.academy;

/** Sin acentos ni mayusculas, para buscar «proteina» y hallar «Proteína». */
const plano = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const capitalizar = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Academia en telefono: los articulos del porque de tu plan. Busqueda, un
 * chip por categoria y una tarjeta por articulo (la misma que Evidencia),
 * que abre su lectura.
 */
export function AcademyList({
  articles,
  categories,
}: {
  articles: ArticleSummary[];
  categories: string[];
}) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string | null>(null);

  const lista = articles.filter((a) => {
    if (cat && a.category !== cat) return false;
    if (!q.trim()) return true;
    const texto = plano([a.title, a.summary, a.category].join(" "));
    return plano(q)
      .split(/\s+/)
      .every((w) => texto.includes(w));
  });

  return (
    <div className="m-body m-stagger">
      <p className="m-sub">{t.subtitle}</p>
      <label className="m-search">
        <Search size={18} aria-hidden="true" />
        <input
          type="search"
          placeholder="Buscar un tema"
          aria-label="Buscar en Academia"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </label>
      {categories.length > 1 && (
        <div className="m-ev-filters" role="group" aria-label="Categoría">
          <button
            type="button"
            className="m-chip-toggle m-press"
            aria-pressed={cat === null}
            onClick={() => setCat(null)}
          >
            {t.allCategories}
          </button>
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              className="m-chip-toggle m-press"
              aria-pressed={cat === c}
              onClick={() => setCat(cat === c ? null : c)}
            >
              {capitalizar(c)}
            </button>
          ))}
        </div>
      )}

      <p className="m-eyebrow" aria-live="polite">
        {lista.length} {lista.length === 1 ? "artículo" : "artículos"}
      </p>
      {lista.length === 0 ? (
        <div className="m-card">
          <p className="m-sheet-text">
            {articles.length === 0
              ? messages.emptyStates.academy.description
              : "Nada coincide con esa búsqueda. Prueba con otra palabra."}
          </p>
        </div>
      ) : (
        <ul className="m-stack" style={{ gap: 10 }}>
          {lista.map((a) => (
            <li key={a.id}>
              <Link
                href={`/academia/${a.slug}`}
                className="m-card m-ev-card m-press"
                data-size="sm"
              >
                <span className="m-ev-meta">
                  <span>{capitalizar(a.category)}</span>
                  {a.level && (
                    <span className="m-tag" data-tone="neutral">
                      {t.levels[a.level as keyof typeof t.levels] ?? a.level}
                    </span>
                  )}
                  {a.evidenceLevel === "demostrativo" && (
                    <span className="m-tag" data-tone="warn">
                      Demostrativo
                    </span>
                  )}
                </span>
                <span className="m-ev-title">{a.title}</span>
                <span className="m-ev-summary">{a.summary}</span>
                {a.readingMinutes ? (
                  <span className="m-ev-source">
                    <Clock
                      size={12}
                      aria-hidden="true"
                      style={{ verticalAlign: -1, marginRight: 4 }}
                    />
                    <span className="m-num">{a.readingMinutes}</span>{" "}
                    {t.readingTime}
                  </span>
                ) : null}
                <ChevronRight
                  className="m-ev-chevron"
                  size={18}
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
