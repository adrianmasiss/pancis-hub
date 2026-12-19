"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getEvidenceArticles } from "./queries";

/** Lo que la vista previa de una cita muestra del estudio. */
export type CitationPreview = {
  id: string;
  title: string;
  authors: string | null;
  year: number | null;
  journal: string | null;
  identifier: string | null;
  sourceType: string;
  evidenceGrade: string | null;
  population: string | null;
  /** Lo que dice la Base científica AMS del estudio (pasaje del documento). */
  summary: string | null;
  keyPoints: string[];
  libraryPlace: string | null;
  /** La fuente completa: la URL guardada, el DOI o PubMed. */
  url: string | null;
  doi: string | null;
};

/**
 * Un estudio de la biblioteca por su referencia (PMID/DOI o título), para la
 * hoja de la cita en el copiloto (ronda 4). Solo lo que ya está en la
 * biblioteca: si no está, `null`, y la hoja muestra lo que trae la respuesta.
 */
export async function citationPreview(
  ref: unknown,
): Promise<CitationPreview | null> {
  const parsed = z.string().trim().min(1).max(400).safeParse(ref);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!parsed.success || !user) return null;
  const r = parsed.data.toLowerCase();
  const articles = await getEvidenceArticles();
  const a =
    articles.find((x) => x.identifier?.toLowerCase() === r) ??
    articles.find((x) => x.title.toLowerCase() === r);
  if (!a) return null;
  return {
    id: a.id,
    title: a.title,
    authors: a.authors,
    year: a.year,
    journal: a.journal,
    identifier: a.identifier,
    sourceType: a.sourceType,
    evidenceGrade: a.evidenceGrade,
    population: a.population,
    summary: a.summary,
    keyPoints: a.keyPoints.filter((p) => p.trim()).slice(0, 3),
    libraryPlace: a.libraryPlace,
    url:
      a.url ??
      (a.doi ? `https://doi.org/${a.doi}` : null) ??
      (a.pmid ? `https://pubmed.ncbi.nlm.nih.gov/${a.pmid}/` : null),
    doi: a.doi,
  };
}
