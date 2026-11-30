"use client";

import Link from "next/link";
import { useState } from "react";
import { ChefHat, ChevronRight, Clock, Plus, Search } from "lucide-react";
import type { RecipeSummary } from "@/features/recipes/queries";
import { messages } from "@/i18n/es-419";
import { Fab } from "@/mobile/ui/fab";
import { kcal, gramos } from "@/mobile/screens/nutrition/format";

const t = messages.recipes;

/** Sin acentos ni mayusculas, para que «rapida» encuentre «Rápida». */
const plano = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/* Los mismos cuatro filtros de escritorio, aplicados aqui sobre la lista ya
   cargada: con 60 recetas como mucho, ir al servidor por cada chip sobra. */
const FILTROS = [
  { id: "all", label: t.filters.all, pasa: () => true },
  { id: "mine", label: t.filters.mine, pasa: (r: RecipeSummary) => r.isOwn },
  {
    id: "highProtein",
    label: t.filters.highProtein,
    pasa: (r: RecipeSummary) => r.perServing.proteinG >= 20,
  },
  {
    id: "quick",
    label: t.filters.quick,
    pasa: (r: RecipeSummary) =>
      r.preparationMinutes !== null && r.preparationMinutes <= 20,
  },
] as const;
type FiltroId = (typeof FILTROS)[number]["id"];

/** Foto de la receta o, si no tiene, el gorro de cocina. */
export function RecipePhoto({
  src,
  size = 72,
}: {
  src: string | null;
  size?: number;
}) {
  return (
    <span
      className="m-rec-photo"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- URL de Supabase Storage
        <img src={src} alt="" loading="lazy" />
      ) : (
        <ChefHat size={Math.round(size * 0.38)} strokeWidth={1.75} />
      )}
    </span>
  );
}

/**
 * Recetas en telefono: busqueda, los cuatro filtros como chips y una fila por
 * receta (foto, nombre, kcal y proteina por porcion, tiempo). El «+» crea.
 */
export function RecipesList({ recipes }: { recipes: RecipeSummary[] }) {
  const [q, setQ] = useState("");
  const [filtro, setFiltro] = useState<FiltroId>("all");

  const pasa = FILTROS.find((f) => f.id === filtro)!.pasa;
  const lista = recipes.filter((r) => {
    if (!pasa(r)) return false;
    if (!q.trim()) return true;
    const texto = plano([r.name, r.description, ...r.tags].join(" "));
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
          placeholder={t.searchPlaceholder}
          aria-label={t.searchPlaceholder}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </label>
      <div className="m-ev-filters" role="group" aria-label="Filtrar">
        {FILTROS.map((f) => (
          <button
            key={f.id}
            type="button"
            className="m-chip-toggle m-press"
            aria-pressed={filtro === f.id}
            onClick={() => setFiltro(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>

      <p className="m-eyebrow" aria-live="polite">
        {lista.length} {lista.length === 1 ? "receta" : "recetas"}
      </p>
      {lista.length === 0 ? (
        <div className="m-card">
          <p className="m-sheet-text">
            {recipes.length === 0
              ? t.noRecipesDescription
              : "Nada coincide con esa búsqueda. Prueba con otra palabra."}
          </p>
        </div>
      ) : (
        <ul className="m-stack" style={{ gap: 10 }}>
          {lista.map((r) => (
            <li key={r.id}>
              <Link
                href={`/recetas/${r.id}`}
                className="m-rec-card m-press"
                aria-label={r.name}
              >
                <RecipePhoto src={r.imageUrl} />
                <span className="m-rec-main">
                  <span className="m-rec-name">{r.name}</span>
                  <span className="m-rec-macros m-num">
                    <strong>{kcal(r.perServing.calories)} kcal</strong>
                    <span>P {gramos(r.perServing.proteinG)} g</span>
                    <span className="m-rec-basis">{t.perServing}</span>
                  </span>
                  <span className="m-rec-meta">
                    {r.preparationMinutes ? (
                      <span>
                        <Clock size={12} aria-hidden="true" />
                        <span className="m-num">{r.preparationMinutes}</span>{" "}
                        min
                      </span>
                    ) : null}
                    {r.difficulty && (
                      <span>
                        {
                          t.difficulties[
                            r.difficulty as keyof typeof t.difficulties
                          ]
                        }
                      </span>
                    )}
                    {r.isPublic && !r.isOwn && (
                      <span className="m-tag" data-tone="neutral">
                        {t.publicBadge}
                      </span>
                    )}
                  </span>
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
      )}

      <Fab
        label={t.createRecipe}
        actions={[
          { label: t.createRecipe, icon: Plus, href: "/recetas?nueva=1" },
        ]}
      />
    </div>
  );
}
