/**
 * Base de conocimiento para el modelo (especificación §2, capa 2): los tres
 * documentos del método partidos en fragmentos etiquetados.
 *
 * - Fragmentos por sección y subsección, de hasta ~800 palabras; los cortos
 *   de una misma sección se juntan. Nunca se corta una tabla ni un párrafo:
 *   si uno solo pasa del tope, va entero.
 * - Cada fragmento lleva archivo, sección, subsección, temas, tipo, si es
 *   crítico y la versión de la base (`kb_version`).
 * - Las secciones críticas (jerarquía, límites, tabla resumen §10 y tabla de
 *   contraste §11 de la Base científica) viajan SIEMPRE, sin búsqueda.
 * - La búsqueda la hace PostgreSQL con texto completo (DECISIONS.md, paso 2,
 *   decisión 8); `searchChunksLocal` es el respaldo en memoria si la base no
 *   responde, y la referencia de las pruebas.
 *
 * Puro: sin red ni base de datos.
 */
import { parseSections, normalize, type MethodSection } from "./knowledge";
import reglas from "../reglas.json";

export type KnowledgeTopic =
  | "nutricion"
  | "entrenamiento"
  | "sueno"
  | "suplementos"
  | "fases"
  | "alimentos"
  | "general";

export type KnowledgeKind =
  "regla_coach" | "evidencia" | "plantilla" | "qa" | "glosario";

export type KnowledgeChunk = {
  /** Estable entre versiones mientras no cambie la estructura: doc:sección:n. */
  key: string;
  doc: MethodSection["doc"];
  sectionId: string;
  section: string;
  /** Subtítulos que cubre el fragmento, si los hay. */
  subsection: string | null;
  topics: KnowledgeTopic[];
  kind: KnowledgeKind;
  critical: boolean;
  content: string;
  words: number;
};

export const DOC_TITLES: Record<MethodSection["doc"], string> = {
  base: "Método AMS",
  plantillas: "Plantillas del Método AMS",
  cientifica: "Base científica",
};

/** Tope de palabras por fragmento (especificación §2: 300–800). */
export const MAX_WORDS = 800;
/** Bajo esto, un bloque se junta con el siguiente de su sección. */
export const MIN_WORDS = 300;

/** Listas de enlaces y referencias: no le sirven al modelo. */
const SKIPPED = new Set([
  "fuentes",
  "directorio",
  "videos-detalle",
  "ciencia-referencias",
]);

/**
 * Siempre en el prompt (especificación §2): la jerarquía y los límites (las
 * instrucciones del documento principal y el «cómo usar» de la Base
 * científica), la tabla resumen (§10) y la tabla de contraste (§11).
 */
export const CRITICAL_SECTIONS = new Set([
  "instrucciones",
  "ciencia-uso",
  "ciencia-resumen",
  "ciencia-contraste",
]);

/** Tema principal de cada sección. */
const SECTION_TOPIC: Record<string, KnowledgeTopic> = {
  fase: "fases",
  calculos: "nutricion",
  nutricion: "nutricion",
  "vida-social": "nutricion",
  "despues-deficit": "fases",
  entrenamiento: "entrenamiento",
  metricas: "fases",
  recuperacion: "sueno",
  "menu-rutinas": "entrenamiento",
  "rutinas-enfasis": "entrenamiento",
  "alimentos-base": "alimentos",
  "menu-comidas": "alimentos",
  equivalencias: "alimentos",
  "ciencia-balance": "fases",
  "ciencia-proteina": "nutricion",
  "ciencia-carbos": "nutricion",
  "ciencia-hipertrofia": "entrenamiento",
  "ciencia-fuerza": "entrenamiento",
  "ciencia-cardio": "entrenamiento",
  "ciencia-sueno": "sueno",
  "ciencia-suplementos": "suplementos",
  "ciencia-hidratacion": "nutricion",
};

/** Palabras que suman un tema al fragmento, además del de su sección. */
const TOPIC_WORDS: Record<Exclude<KnowledgeTopic, "general">, RegExp> = {
  nutricion:
    /\b(proteina|carbohidrat|grasas?|fibra|calorias|kcal|macros?|comidas?)\b/,
  entrenamiento:
    /\b(series|repeticiones|reps|rir|rutina|entrenamiento|ejercicios?|hipertrofia|fuerza)\b/,
  sueno: /\b(sueno|dormir|duerm\w*|insomnio|siesta)\b/,
  suplementos:
    /\b(suplement\w*|creatina|cafeina|vitamina|magnesio|omega|melatonina|whey)\b/,
  fases:
    /\b(deficit|superavit|mantenimiento|recomposicion|reverse|diet break|fase)\b/,
  alimentos:
    /\b(arroz|pollo|frijoles|huevos?|avena|tortilla|gallo pinto|alimentos?)\b/,
};

function kindOf(doc: MethodSection["doc"], sectionId: string): KnowledgeKind {
  if (doc === "cientifica") return "evidencia";
  if (doc === "plantillas") return "plantilla";
  if (sectionId === "glosario") return "glosario";
  if (sectionId === "ejemplos") return "qa";
  if (sectionId === "ciencia" || sectionId === "evidencia") return "evidencia";
  return "regla_coach";
}

function topicsOf(sectionId: string, text: string): KnowledgeTopic[] {
  const main: KnowledgeTopic =
    SECTION_TOPIC[sectionId] ??
    (/^R\d+$/.test(sectionId)
      ? "entrenamiento"
      : /^D\d+$/.test(sectionId)
        ? "alimentos"
        : "general");
  const plain = normalize(text);
  const extra = (Object.keys(TOPIC_WORDS) as (keyof typeof TOPIC_WORDS)[])
    .map((t) => ({
      t,
      n: plain.match(new RegExp(TOPIC_WORDS[t], "g"))?.length ?? 0,
    }))
    // Un tema extra necesita varias menciones: una palabra suelta no basta.
    .filter((x) => x.n >= reglas.valores.busqueda_tema_menciones_min)
    .map((x) => x.t);
  return [...new Set([main, ...extra])];
}

export const countWords = (text: string) =>
  text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

/** Un subtítulo suelto en negritas: «**Paso a paso**», «**Límites**». */
const BOLD_HEADING = /^\*\*([^*]+)\*\*:?\s*$/;

type Block = { subtitle: string | null; paragraphs: string[] };

/**
 * Bloques de una sección: cada «###» o subtítulo en negritas abre uno. Los
 * párrafos son lo que queda entre líneas en blanco, así que una tabla (sin
 * líneas en blanco por dentro) es siempre un solo párrafo.
 */
function blocksOf(body: string): Block[] {
  const blocks: Block[] = [{ subtitle: null, paragraphs: [] }];
  let para: string[] = [];
  const current = () => blocks[blocks.length - 1]!;
  const flushPara = () => {
    const text = para.join("\n").trim();
    if (text) current().paragraphs.push(text);
    para = [];
  };
  for (const line of body.split("\n")) {
    const h3 = /^#{3,4} (.+)$/.exec(line);
    const bold = BOLD_HEADING.exec(line.trim());
    if (h3 || bold) {
      flushPara();
      const subtitle = (h3?.[1] ?? bold?.[1] ?? "").replace(/\\/g, "").trim();
      blocks.push({ subtitle, paragraphs: [line.trim()] });
      continue;
    }
    if (line.trim() === "" || /^-{3,}$/.test(line.trim())) flushPara();
    else para.push(line);
  }
  flushPara();
  return blocks.filter((b) => b.paragraphs.length > 0);
}

/** Junta bloques chicos y parte los grandes por párrafos, sin cortar tablas. */
function packBlocks(blocks: Block[]): Block[] {
  const pieces: Block[] = [];
  for (const b of blocks) {
    let cur: Block = { subtitle: b.subtitle, paragraphs: [] };
    let words = 0;
    for (const p of b.paragraphs) {
      const w = countWords(p);
      if (words > 0 && words + w > MAX_WORDS) {
        pieces.push(cur);
        cur = { subtitle: b.subtitle, paragraphs: [] };
        words = 0;
      }
      cur.paragraphs.push(p);
      words += w;
    }
    if (cur.paragraphs.length) pieces.push(cur);
  }
  const out: Block[] = [];
  for (const piece of pieces) {
    const last = out[out.length - 1];
    const lastWords = last ? countWords(last.paragraphs.join("\n")) : 0;
    const w = countWords(piece.paragraphs.join("\n"));
    if (last && lastWords < MIN_WORDS && lastWords + w <= MAX_WORDS) {
      last.paragraphs.push(...piece.paragraphs);
      last.subtitle =
        [last.subtitle, piece.subtitle].filter(Boolean).join(" · ") || null;
    } else if (last && w < MIN_WORDS / 2 && lastWords + w <= MAX_WORDS) {
      // Una cola corta (un apartado de dos párrafos) se queda con el anterior.
      last.paragraphs.push(...piece.paragraphs);
      last.subtitle =
        [last.subtitle, piece.subtitle].filter(Boolean).join(" · ") || null;
    } else out.push({ ...piece, paragraphs: [...piece.paragraphs] });
  }
  return out;
}

export function chunkSections(sections: MethodSection[]): KnowledgeChunk[] {
  const chunks: KnowledgeChunk[] = [];
  for (const s of sections) {
    if (SKIPPED.has(s.id)) continue;
    const critical = CRITICAL_SECTIONS.has(s.id);
    // Una sección crítica va entera: se incluye siempre y no se busca.
    const pieces = critical
      ? [{ subtitle: null, paragraphs: [s.body] }]
      : packBlocks(blocksOf(s.body));
    pieces.forEach((piece, i) => {
      const content = piece.paragraphs.join("\n\n").trim();
      chunks.push({
        key: `${s.doc}:${s.id}:${i + 1}`,
        doc: s.doc,
        sectionId: s.id,
        section: s.title,
        subsection: piece.subtitle,
        topics: topicsOf(s.id, `${s.title}\n${content}`),
        kind: kindOf(s.doc, s.id),
        critical,
        content,
        words: countWords(content),
      });
    });
  }
  return chunks;
}

/** Los fragmentos de los tres documentos. */
export function chunkDocuments(docs: {
  base: string;
  plantillas: string;
  cientifica: string;
}): KnowledgeChunk[] {
  return chunkSections([
    ...parseSections(docs.base, "base"),
    ...parseSections(docs.plantillas, "plantillas"),
    // En la Base científica, las subsecciones (11.1, «Proteína›Cantidad
    // total») viajan dentro de su sección: la parte el empaquetador.
    ...parseSections(docs.cientifica.replace(/^### /gm, "#### "), "cientifica"),
  ]);
}

/** Título legible del fragmento: «Base científica — 2. Proteína › Reparto». */
export function chunkTitle(c: KnowledgeChunk): string {
  return `${DOC_TITLES[c.doc]} — ${c.section}${c.subsection ? ` › ${c.subsection}` : ""}`;
}

/** El fragmento como texto para el prompt, sin enlaces (ahorra tokens). */
export function formatChunk(c: KnowledgeChunk): string {
  const body = c.content.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
  return `### ${chunkTitle(c)}\n${body}`;
}

// ------------------------------------------------------------- búsqueda

const STOP = new Set(
  "como para pero esta este esto tengo quiero puedo hago hacer cuanto cuanta cuantos cuantas porque sobre entre desde hasta tiene tienen estoy estar mucho poco solo cada todo todos muy mas menos ahora cual cuales debo deberia".split(
    " ",
  ),
);

/** Palabras con peso de una consulta: sin tildes, sin palabras vacías. */
export function queryTerms(query: string): string[] {
  return [
    ...new Set(
      normalize(query)
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length >= 3 && !STOP.has(w)),
    ),
  ];
}

export type ChunkHit = { chunk: KnowledgeChunk; score: number };

/**
 * Respaldo en memoria de la búsqueda de PostgreSQL: cuenta términos (o su
 * raíz de 5 letras) que aparecen en el fragmento, con más peso en el título.
 * Las secciones críticas no se buscan: van siempre.
 */
export function searchChunksLocal(
  chunks: readonly KnowledgeChunk[],
  query: string,
  opts: { limit?: number; topics?: KnowledgeTopic[] } = {},
): ChunkHit[] {
  const terms = queryTerms(query).map((t) =>
    t.length > 6 ? t.slice(0, 5) : t,
  );
  if (terms.length === 0) return [];
  return chunks
    .filter((c) => !c.critical)
    .filter(
      (c) =>
        !opts.topics?.length || c.topics.some((t) => opts.topics!.includes(t)),
    )
    .map((chunk) => {
      const title = normalize(chunkTitle(chunk));
      const body = normalize(chunk.content);
      const score = terms.reduce(
        (s, t) => s + (title.includes(t) ? 3 : 0) + (body.includes(t) ? 1 : 0),
        0,
      );
      return { chunk, score };
    })
    .filter((h) => h.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, opts.limit ?? 6);
}

/**
 * Lo que acompaña a una pregunta (especificación §2): fragmentos del método
 * Y de la evidencia. Si la búsqueda trajo solo de un lado, se completa con el
 * mejor del otro lado en el mismo tema.
 */
export function pairMethodAndEvidence(
  hits: ChunkHit[],
  chunks: readonly KnowledgeChunk[],
  query: string,
  max = { method: 3, evidence: 2 },
): KnowledgeChunk[] {
  const isEvidence = (c: KnowledgeChunk) => c.doc === "cientifica";
  const method = hits.filter((h) => !isEvidence(h.chunk)).slice(0, max.method);
  let evidence = hits.filter((h) => isEvidence(h.chunk)).slice(0, max.evidence);
  if (method.length && !evidence.length) {
    const topics = method[0]!.chunk.topics;
    evidence = searchChunksLocal(
      chunks.filter(isEvidence),
      `${query} ${topics.join(" ")}`,
      { topics, limit: 1 },
    );
    if (!evidence.length) {
      const sameTopic = chunks.find(
        (c) => isEvidence(c) && !c.critical && c.topics[0] === topics[0],
      );
      if (sameTopic) evidence = [{ chunk: sameTopic, score: 0 }];
    }
  }
  return [...method, ...evidence].map((h) => h.chunk);
}

// --------------------------------------------------------------- citas

export type CatalogEntry = {
  title: string;
  authors: string | null;
  year: number | null;
  doi: string | null;
  pmid: string | null;
};

/** «Morton RW, Murphy KT…» → «morton»; «de Ataide e Silva T» → «de ataide e silva». */
export function firstSurname(authors: string | null): string | null {
  if (!authors) return null;
  const first = authors.split(/,|;| y cols| et al/)[0]!.trim();
  const surname = first.replace(/\s+[A-Z]{1,3}\.?$/, "").trim();
  return surname.length >= 3 ? normalize(surname) : null;
}

/**
 * Las referencias del catálogo que cita un texto: apellido del primer autor
 * y, a menos de 60 caracteres, el año. Solo devuelve entradas del catálogo:
 * un estudio que el catálogo no tiene no se puede citar (especificación §2,
 * «el modelo solo puede citar fuentes que existan en el catálogo»).
 */
export function citedInCatalog<T extends CatalogEntry>(
  text: string,
  catalog: readonly T[],
): T[] {
  const plain = normalize(text);
  return catalog.filter((entry) => {
    const surname = firstSurname(entry.authors);
    if (!surname || !entry.year) return false;
    let from = plain.indexOf(surname);
    while (from >= 0) {
      const window = plain.slice(from, from + surname.length + 60);
      if (window.includes(String(entry.year))) return true;
      from = plain.indexOf(surname, from + 1);
    }
    return false;
  });
}

export { docsHash } from "./kb-hash";
