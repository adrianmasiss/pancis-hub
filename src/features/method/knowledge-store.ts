/**
 * Base de conocimiento del Método AMS en el servidor (especificación §2):
 * carga, búsqueda y contexto para el copiloto.
 *
 * - Los fragmentos salen de los mismos documentos que trae el código
 *   (`content.generated.ts`), así que la app y PostgreSQL hablan siempre de la
 *   misma versión: la búsqueda se pide con la huella `KB_DOCS_HASH`.
 * - La primera vez que se busca una versión que la base no tiene, se indexa
 *   sola (`kb_cargar`, con la llave de servicio). Así, al reemplazar los
 *   documentos y correr `npm run metodo`, el despliegue siguiente la carga sin
 *   otra migración.
 * - Si PostgreSQL no responde (proyecto pausado, migración sin aplicar), la
 *   búsqueda sigue en memoria con `searchChunksLocal`: el copiloto no se cae.
 * - Las citas se resuelven contra `research_sources`: un estudio que el
 *   catálogo no tiene nunca llega al modelo ni a la persona.
 *
 * SERVER-ONLY.
 */
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { ToolSource } from "@/server/tools/types";
import { loadCitationCatalog } from "@/server/tools/evidence";
import type { CatalogRef } from "@/features/assistant/lib/citations";
import {
  BASE_MD,
  CIENTIFICA_MD,
  KB_DOCS_HASH,
  KB_UPDATED,
  KB_VERSION,
  PLANTILLAS_MD,
} from "./knowledge/content.generated";
import {
  chunkDocuments,
  chunkTitle,
  citedPassages,
  formatChunk,
  pairMethodAndEvidence,
  searchChunksLocal,
  type ChunkHit,
  type KnowledgeChunk,
  type KnowledgeTopic,
} from "./lib/knowledge-chunks";

export const KNOWLEDGE_CHUNKS: readonly KnowledgeChunk[] = chunkDocuments({
  base: BASE_MD,
  plantillas: PLANTILLAS_MD,
  cientifica: CIENTIFICA_MD,
});

const BY_KEY = new Map(KNOWLEDGE_CHUNKS.map((c) => [c.key, c]));

export const KB_INFO = {
  version: KB_VERSION,
  hash: KB_DOCS_HASH,
  updated: KB_UPDATED,
} as const;

let loading: Promise<boolean> | null = null;

/** Indexa esta versión en PostgreSQL si todavía no está. Nunca lanza. */
export async function ensureKnowledgeIndexed(): Promise<boolean> {
  loading ??= (async () => {
    try {
      const admin = createAdminClient();
      const { data, error } = await admin
        .from("knowledge_versions")
        .select("docs_hash")
        .eq("docs_hash", KB_DOCS_HASH)
        .maybeSingle();
      if (error) return false;
      if (data) return true;
      const { error: loadError } = await admin.rpc("kb_cargar", {
        p_docs_hash: KB_DOCS_HASH,
        p_kb_version: KB_VERSION,
        p_chunks: KNOWLEDGE_CHUNKS.map((c) => ({
          key: c.key,
          doc: c.doc,
          section_id: c.sectionId,
          section: c.section,
          subsection: c.subsection,
          topics: c.topics,
          kind: c.kind,
          critical: c.critical,
          content: c.content,
          words: c.words,
        })),
      });
      if (loadError)
        console.warn("Base de conocimiento: no se indexó", loadError.message);
      return !loadError;
    } catch {
      return false;
    }
  })();
  const ok = await loading;
  // Si falló, se reintenta en la próxima búsqueda.
  if (!ok) loading = null;
  return ok;
}

export type KnowledgeSearch = {
  hits: ChunkHit[];
  /** Dónde se buscó: «postgres» o el respaldo en memoria. */
  engine: "postgres" | "memoria";
};

/** Búsqueda de texto completo en la versión vigente de la base. */
export async function searchKnowledge(
  query: string,
  opts: { topics?: KnowledgeTopic[]; limit?: number } = {},
): Promise<KnowledgeSearch> {
  const limit = opts.limit ?? 8;
  if (await ensureKnowledgeIndexed()) {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase.rpc("kb_buscar", {
        p_query: query,
        p_docs_hash: KB_DOCS_HASH,
        p_topics: opts.topics?.length ? opts.topics : undefined,
        p_limit: limit,
      });
      if (!error && data)
        return {
          engine: "postgres",
          hits: data.flatMap((row) => {
            const chunk = BY_KEY.get(row.key);
            return chunk ? [{ chunk, score: row.rank }] : [];
          }),
        };
    } catch {
      // Cae al respaldo en memoria.
    }
  }
  return {
    engine: "memoria",
    hits: searchChunksLocal(KNOWLEDGE_CHUNKS, query, { ...opts, limit }),
  };
}

/** Las secciones críticas: viajan siempre, sin búsqueda (§2). */
export const CRITICAL_CHUNKS = KNOWLEDGE_CHUNKS.filter((c) => c.critical);

/** Un fragmento del método como fuente mostrable. */
export function chunkSource(c: KnowledgeChunk): ToolSource {
  return {
    title: chunkTitle(c),
    year: Number(KB_VERSION.slice(0, 4)) || null,
    identifier: `metodo-dsf:${c.sectionId}`,
    evidenceGrade: null,
    population:
      c.doc === "cientifica"
        ? null
        : "Pensado sobre todo para hombres adultos que entrenan con pesas",
    limitations: null,
    role: "base",
    note:
      c.doc === "cientifica"
        ? "Base científica del Método AMS (evidencia verificada, con su nivel A/B/C/X)."
        : "Regla del método de Daniel Solís Fournier (DSF Coaching), la base de las recomendaciones de la app.",
    isProductParameter: false,
  };
}

/** Un estudio del catálogo con la parte del documento que lo cita. */
export function catalogSource(ref: CatalogRef, passage: string): ToolSource {
  return {
    title: ref.title,
    year: ref.year,
    identifier: ref.pmid
      ? `PMID ${ref.pmid}`
      : ref.doi
        ? `DOI ${ref.doi}`
        : null,
    evidenceGrade: null,
    population: null,
    limitations: null,
    role: null,
    // Lo que respalda: solo la parte que lo cita, no su resumen.
    note: passage,
    isProductParameter: false,
  };
}

export type KnowledgeContext = {
  /** Texto para el prompt: fragmentos con sus fuentes del catálogo. */
  text: string;
  chunks: KnowledgeChunk[];
  /** Fragmentos y estudios del catálogo que respaldan la respuesta. */
  sources: ToolSource[];
  engine: KnowledgeSearch["engine"];
};

/** Las referencias del catálogo que cita un fragmento, como línea del prompt. */
function sourcesLine(refs: CatalogRef[]): string {
  if (!refs.length) return "";
  return `\nFuentes del catálogo citadas aquí: ${refs
    .map(
      (r) =>
        `${r.title}${r.year ? ` (${r.year})` : ""}${r.pmid ? `, PMID ${r.pmid}` : r.doi ? `, DOI ${r.doi}` : ""}`,
    )
    .join("; ")}`;
}

/**
 * El contexto recuperado para una pregunta (§8.1, punto 5): fragmentos del
 * método y de la evidencia del mismo tema, cada uno con sus fuentes del
 * catálogo. Las secciones críticas no van aquí: van en el núcleo del prompt.
 */
export async function retrieveKnowledge(
  message: string,
  catalog?: CatalogRef[],
): Promise<KnowledgeContext> {
  const [search, refs] = await Promise.all([
    searchKnowledge(message, { limit: 8 }),
    catalog
      ? Promise.resolve(catalog)
      : loadCitationCatalog().catch(() => [] as CatalogRef[]),
  ]);
  const chunks = pairMethodAndEvidence(search.hits, KNOWLEDGE_CHUNKS, message);
  const cited = new Map<string, { ref: CatalogRef; passage: string }>();
  const parts = chunks.map((c) => {
    // Cada estudio, con la parte que lo cita; sin parte aislable, no se cita.
    const found = citedPassages(c.content, refs, { doc: c.doc });
    for (const { entry, passage } of found)
      if (!cited.has(entry.title))
        cited.set(entry.title, { ref: entry, passage });
    return formatChunk(c) + sourcesLine(found.map((f) => f.entry));
  });
  return {
    text: parts.join("\n\n"),
    chunks,
    sources: [
      ...chunks.map(chunkSource),
      ...[...cited.values()].map((c) => catalogSource(c.ref, c.passage)),
    ],
    engine: search.engine,
  };
}
