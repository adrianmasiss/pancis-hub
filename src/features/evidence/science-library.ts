import { createClient } from "@/lib/supabase/server";
import { CIENTIFICA_MD } from "@/features/method/knowledge/content.generated";
import { citedInCatalog } from "@/features/method/lib/knowledge-chunks";
import {
  gradeLegend,
  methodVsScience,
  scienceTopics,
  type Grade,
  type MethodVsScienceRow,
  type SciencePoint,
} from "./lib/science-topics";

/**
 * La Base científica para Evidencia: fichas por tema (§1–§9) y el método
 * frente a la ciencia (§11), con cada dato unido a sus estudios del catálogo.
 *
 * El texto y el nivel salen del documento; la población, las limitaciones y
 * el DOI/PMID, de `research_sources`. Un estudio que el catálogo no tiene no
 * se enlaza (especificación §2: solo se cita lo que existe en el catálogo).
 * Las retractadas no cuentan.
 *
 * SERVER-ONLY.
 */
export type ScienceSource = {
  id: string;
  title: string;
  authors: string | null;
  year: number | null;
  /** Nivel del estudio en el catálogo (A–D), si está registrado. */
  grade: string | null;
  population: string | null;
  limitations: string | null;
  /** DOI o PubMed, lo que haya; nunca un enlace inventado. */
  url: string | null;
  linkLabel: string | null;
};

export type SciencePointView = SciencePoint & { sources: ScienceSource[] };
export type ScienceTopicView = {
  number: string;
  title: string;
  lead: string | null;
  subtopics: { title: string | null; points: SciencePointView[] }[];
};
export type MethodVsScienceView = MethodVsScienceRow & {
  sources: ScienceSource[];
};

export type ScienceLibrary = {
  legend: { grade: Grade; meaning: string }[];
  topics: ScienceTopicView[];
  contrast: MethodVsScienceView[];
};

export function sourceLink(
  doi: string | null,
  pmid: string | null,
): { url: string; label: string } | null {
  if (doi) return { url: `https://doi.org/${doi}`, label: `DOI ${doi}` };
  if (pmid)
    return {
      url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
      label: `PMID ${pmid}`,
    };
  return null;
}

export async function getScienceLibrary(): Promise<ScienceLibrary> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("research_sources")
    .select(
      "id, title, authors, year, doi, pmid, evidence_grade, population, limitations",
    )
    .eq("is_retracted", false);
  const catalog = (data ?? []).map((r) => {
    const link = sourceLink(r.doi, r.pmid);
    return {
      id: r.id,
      title: r.title,
      authors: r.authors,
      year: r.year,
      doi: r.doi,
      pmid: r.pmid,
      grade: r.evidence_grade,
      population: r.population?.trim() || null,
      limitations: r.limitations?.trim() || null,
      url: link?.url ?? null,
      linkLabel: link?.label ?? null,
    };
  });
  const view = (text: string): ScienceSource[] =>
    citedInCatalog(text, catalog).map((c) => ({
      id: c.id,
      title: c.title,
      authors: c.authors,
      year: c.year,
      grade: c.grade,
      population: c.population,
      limitations: c.limitations,
      url: c.url,
      linkLabel: c.linkLabel,
    }));

  return {
    legend: gradeLegend(CIENTIFICA_MD),
    topics: scienceTopics(CIENTIFICA_MD).map((t) => ({
      ...t,
      subtopics: t.subtopics.map((s) => ({
        title: s.title,
        points: s.points.map((p) => ({ ...p, sources: view(p.text) })),
      })),
    })),
    contrast: methodVsScience(CIENTIFICA_MD).map((r) => ({
      ...r,
      sources: r.source ? view(r.source) : [],
    })),
  };
}

export type { Grade };
