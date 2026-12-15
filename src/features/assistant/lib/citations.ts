/**
 * Citas del copiloto (especificación §8.2, §10 y §13.1; SEG-CITAS-01).
 *
 * El copiloto solo cita fuentes del catálogo: `research_sources` (que
 * incluye las referencias de la Base científica) y las secciones del
 * método. Dos capas, las dos en código:
 *
 * 1. Las fuentes que se muestran debajo de la respuesta son solo las que el
 *    servidor le dio al modelo (`citedOnly`): un título que no está en la
 *    lista se ignora.
 * 2. El TEXTO de la respuesta se revisa (`sanitizeCitations`): una cita con
 *    autor y año, un PMID o un DOI que no está en el catálogo se quita con
 *    su frase. Es preferible perder una frase a mostrar un estudio inventado.
 *
 * Además, una regla que viene del coach se atribuye a él
 * (`COACH_ATTRIBUTION`), no a Pancis Hub.
 *
 * Puro: el catálogo llega como parámetro.
 */
import type { ToolSource } from "@/server/tools/types";

export const COACH_ATTRIBUTION = "según el método de Daniel Solís";

/** Lo mínimo de una referencia del catálogo para reconocerla en un texto. */
export type CatalogRef = {
  title: string;
  authors: string | null;
  year: number | null;
  doi: string | null;
  pmid: string | null;
  journal?: string | null;
};

export type FoundCitation = {
  raw: string;
  kind: "pmid" | "doi" | "autor";
  /** Apellido u organización (autor-año). */
  name?: string;
  year?: number;
  id?: string;
};

const plain = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

/** Palabras con mayúscula seguidas de un año que NO son citas. */
const NOT_AUTHORS = new Set(
  [
    "enero",
    "febrero",
    "marzo",
    "abril",
    "mayo",
    "junio",
    "julio",
    "agosto",
    "septiembre",
    "setiembre",
    "octubre",
    "noviembre",
    "diciembre",
    "metodo",
    "base",
    "version",
    "pancis",
    "hub",
    "ams",
    "semana",
    "fase",
    "dsf",
    "desde",
    "hasta",
    "en",
    "de",
    "del",
    "el",
    "la",
    "los",
    "las",
    "año",
    "ano",
    "compendio",
  ].map(plain),
);

const AUTHOR_YEAR =
  /\b((?:[A-ZÁÉÍÓÚÑ][A-Za-zÁÉÍÓÚÑáéíóúñüÜ'’-]+)(?:\s+(?:de|van|von|da|del)\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñü'’-]+)?)(?:\s+(?:et\s+al\.?|y\s+cols?\.?|y\s+colaboradores|and\s+colleagues|(?:y|and|&)\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñü'’-]+))?,?\s*\(?((?:19|20)\d{2})\)?(?![\d.,]*\s*(?:kcal|calor|kg|g\b|gr|ml|mg|ui|pasos|series|reps|repeticiones|min|%|\d))/g;
const PMID = /\bPMID:?\s*(\d{6,9})\b/gi;
const DOI = /\b(10\.\d{4,9}\/[^\s,;)]+[^\s,;).])/g;

/** Las citas que aparecen en un texto. */
export function findCitations(text: string): FoundCitation[] {
  const out: FoundCitation[] = [];
  for (const m of text.matchAll(PMID))
    out.push({ raw: m[0], kind: "pmid", id: m[1] });
  for (const m of text.matchAll(DOI))
    out.push({ raw: m[0], kind: "doi", id: m[1]!.toLowerCase() });
  for (const m of text.matchAll(AUTHOR_YEAR)) {
    const name = m[1]!;
    const first = plain(name.split(/\s+/)[0]!);
    if (NOT_AUTHORS.has(first)) continue;
    out.push({ raw: m[0], kind: "autor", name, year: Number(m[2]) });
  }
  return out;
}

/** ¿Está esta cita en el catálogo? */
export function inCatalog(c: FoundCitation, catalog: CatalogRef[]): boolean {
  if (c.kind === "pmid") return catalog.some((r) => r.pmid === c.id);
  if (c.kind === "doi")
    return catalog.some((r) => r.doi?.toLowerCase() === c.id);
  const name = plain(c.name ?? "");
  return catalog.some((r) => {
    if (r.year !== c.year) return false;
    const hay = plain(`${r.authors ?? ""} ${r.title} ${r.journal ?? ""}`);
    return new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(
      hay,
    );
  });
}

/**
 * Quita del texto las frases con una cita fuera del catálogo. Devuelve el
 * texto limpio y lo que se quitó (para el registro).
 */
export function sanitizeCitations(
  text: string,
  catalog: CatalogRef[],
): { text: string; removed: string[] } {
  const removed: string[] = [];
  // «et al.» y «y cols.» no cierran la frase.
  const sentences = text.split(/(?<=[.!?])(?<!\bal\.)(?<!\bcols?\.)\s+/);
  const kept = sentences.filter((s) => {
    const bad = findCitations(s).filter((c) => !inCatalog(c, catalog));
    if (!bad.length) return true;
    removed.push(...bad.map((c) => c.raw.trim()));
    return false;
  });
  return { text: kept.join(" ").trim(), removed };
}

/**
 * Solo las fuentes que el modelo dice usar, y solo si se le dieron: un
 * título que no está en la lista se ignora, así que no puede colar una cita.
 */
export function citedOnly(
  sources: ToolSource[],
  cited?: string[],
): ToolSource[] {
  if (!cited?.length) return [];
  const t = (s: string) =>
    plain(s)
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  const wanted = cited.map(t).filter((x) => x.length > 8);
  return sources.filter((source) => {
    const title = t(source.title);
    return wanted.some((w) => title.includes(w) || w.includes(title));
  });
}

/** Los campos de texto de una respuesta, limpios de citas inventadas. */
export function sanitizeReplyText<T extends Record<string, unknown>>(
  reply: T,
  fields: (keyof T)[],
  catalog: CatalogRef[],
): { reply: T; removed: string[] } {
  const out = { ...reply };
  const removed: string[] = [];
  for (const f of fields) {
    const v = out[f];
    if (typeof v !== "string") continue;
    const r = sanitizeCitations(v, catalog);
    removed.push(...r.removed);
    // Si se quedó vacío, se deja una frase honesta en vez de nada.
    (out as Record<string, unknown>)[f as string] =
      r.text ||
      "No tengo una fuente del catálogo para esto, así que no la cito.";
  }
  return { reply: out, removed };
}
