/**
 * La Base científica (cientifica.md) leída como datos para Evidencia
 * (especificación §10, paso 8):
 *
 * - `scienceTopics`: las fichas por tema (§1–§9). Cada dato es una viñeta o
 *   una fila de tabla con su nivel A/B/C/X tal como lo escribe el documento.
 * - `methodVsScience`: la tabla «El Método AMS frente a la evidencia» (§11),
 *   una fila por regla del creador con su veredicto.
 *
 * Puro: sin red ni base. Las fuentes de cada dato se resuelven después contra
 * `research_sources` (población, limitaciones, DOI/PMID); un estudio que el
 * catálogo no tiene no se enlaza.
 */

export type Grade = "A" | "B" | "C" | "X";

export type SciencePoint = {
  /** Texto del dato sin el «Nivel X» final ni enlaces. */
  text: string;
  grade: Grade | null;
};

export type ScienceSubtopic = { title: string | null; points: SciencePoint[] };

export type ScienceTopic = {
  /** «1», «2»… el número de sección del documento. */
  number: string;
  title: string;
  /** Primer párrafo: la idea del tema en una o dos frases. */
  lead: string | null;
  subtopics: ScienceSubtopic[];
};

export const VERDICTS = [
  "Respaldada",
  "Con matiz",
  "Se corrige",
  "Sin evidencia",
] as const;
export type Verdict = (typeof VERDICTS)[number];

export type MethodVsScienceRow = {
  area: string;
  rule: string;
  verdict: Verdict;
  apply: string;
  /** Columna «Fuente» tal cual («—» si no hay). */
  source: string | null;
};

const stripLinks = (s: string) =>
  s
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();

const GRADE_RE = /\s*\*\*Nivel ([ABCX])\.?\*\*\.?\s*$/;

function cells(line: string): string[] {
  return line
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((c) => stripLinks(c.trim()));
}

const isSeparator = (line: string) => /^\|?\s*:?-{3,}/.test(line.trim());

/** Las secciones «## N. Título» con su cuerpo. */
function topSections(
  md: string,
): { number: string; title: string; body: string }[] {
  const out: { number: string; title: string; body: string }[] = [];
  const re = /^## (\d+)\. (.+)$/gm;
  const marks = [...md.matchAll(re)];
  marks.forEach((m, i) => {
    const end = i + 1 < marks.length ? marks[i + 1]!.index : md.length;
    out.push({
      number: m[1]!,
      title: m[2]!.trim(),
      body: md.slice(m.index! + m[0].length, end),
    });
  });
  return out;
}

/** Fichas por tema: §1 a §9 (la §0 es el uso, la §10 el resumen). */
export function scienceTopics(md: string): ScienceTopic[] {
  return topSections(md)
    .filter((s) => Number(s.number) >= 1 && Number(s.number) <= 9)
    .map((s) => {
      const subtopics: ScienceSubtopic[] = [];
      let current: ScienceSubtopic = { title: null, points: [] };
      let lead: string | null = null;
      let header: string[] | null = null;
      for (const raw of s.body.split("\n")) {
        const line = raw.trim();
        if (!line) continue;
        if (line.startsWith("### ")) {
          if (current.points.length) subtopics.push(current);
          current = { title: line.slice(4).trim(), points: [] };
          header = null;
          continue;
        }
        if (line.startsWith("|")) {
          if (isSeparator(line)) continue;
          const row = cells(line);
          if (!header) {
            header = row;
            continue;
          }
          const gradeCol = header.findIndex((h) => /^nivel$/i.test(h));
          const grade = gradeCol >= 0 ? row[gradeCol] : undefined;
          const text = row
            .filter((_, i) => i !== gradeCol)
            .map((c, i) => {
              const h = header!.filter((_, j) => j !== gradeCol)[i];
              return i === 0 || !h ? c : `${h}: ${c}`;
            })
            .join(" · ");
          current.points.push({
            text,
            grade: /^[ABCX]$/.test(grade ?? "") ? (grade as Grade) : null,
          });
          continue;
        }
        header = null;
        if (/^[-*] /.test(line)) {
          const body = line.slice(2);
          const g = GRADE_RE.exec(body);
          current.points.push({
            text: stripLinks(body.replace(GRADE_RE, "")),
            grade: (g?.[1] as Grade | undefined) ?? null,
          });
          continue;
        }
        if (!lead && !current.title && !line.startsWith("**"))
          lead = stripLinks(line);
      }
      if (current.points.length) subtopics.push(current);
      return { number: s.number, title: s.title, lead, subtopics };
    });
}

/** La tabla de contraste (§11.1–§11.3), una fila por regla del creador. */
export function methodVsScience(md: string): MethodVsScienceRow[] {
  const section = topSections(md).find((s) => s.number === "11");
  if (!section) return [];
  const rows: MethodVsScienceRow[] = [];
  let area = "";
  let header = false;
  for (const raw of section.body.split("\n")) {
    const line = raw.trim();
    const h = /^### 11\.\d+ (.+)$/.exec(line);
    if (h) {
      area = h[1]!.trim();
      header = false;
      continue;
    }
    if (!line.startsWith("|")) {
      header = false;
      continue;
    }
    if (isSeparator(line)) continue;
    if (!header) {
      header = true;
      continue;
    }
    const [rule, verdict, apply, source] = cells(line);
    const v = VERDICTS.find((x) => x.toLowerCase() === verdict?.toLowerCase());
    if (!rule || !v) continue;
    rows.push({
      area,
      rule,
      verdict: v,
      apply: apply ?? "",
      source: source && source !== "—" && source !== "-" ? source : null,
    });
  }
  return rows;
}

/** Cuántas reglas hay de cada veredicto. */
export function verdictCounts(
  rows: MethodVsScienceRow[],
): Record<Verdict, number> {
  const out = Object.fromEntries(VERDICTS.map((v) => [v, 0])) as Record<
    Verdict,
    number
  >;
  for (const r of rows) out[r.verdict]++;
  return out;
}

/** La tabla de niveles de la §0 (A/B/C/X y lo que significa cada uno). */
export function gradeLegend(md: string): { grade: Grade; meaning: string }[] {
  const section = topSections(md).find((s) => s.number === "0");
  if (!section) return [];
  return section.body
    .split("\n")
    .filter((l) => l.trim().startsWith("|") && !isSeparator(l))
    .map(cells)
    .filter(([g]) => /^[ABCX]$/.test(g ?? ""))
    .map(([g, meaning]) => ({ grade: g as Grade, meaning: meaning ?? "" }));
}
