import tags from "../exercise-tag-references.json";

/**
 * Los músculos que trabaja un ejercicio y su respaldo (paso 8, especificación
 * §10): sale de `muscles_v2`, `tag_confidence`, `tag_sources` y `tag_notes`
 * del catálogo, con las citas de `exercise_tag_references.csv`.
 *
 * El conteo fraccional (1 directa, 0,5 indirecta, 0,25 menor) tiene fuente
 * (Pelland 2026) y se muestra como rol, no como número. Las escalas 1–10 del
 * catálogo (estabilidad, técnica, fatiga, carga articular) son parámetros
 * internos: aquí no entran.
 */
export type MuscleRole = "directo" | "indirecto" | "menor";

export type MuscleBackingRef = {
  key: string;
  citation: string;
  url: string | null;
  linkLabel: string | null;
};

export type MuscleBacking = {
  muscles: { id: string; name: string; role: MuscleRole }[];
  /** A: estudio directo del ejercicio · B: EMG o biomecánica · C: analogía. */
  confidence: "A" | "B" | "C" | null;
  note: string | null;
  references: MuscleBackingRef[];
};

export const CONFIDENCE_MEANING: Record<"A" | "B" | "C", string> = {
  A: "Hay un estudio directo de este ejercicio.",
  B: "EMG o biomecánica consistentes.",
  C: "Por analogía con ejercicios de la misma familia.",
};

export const ROLE_LABEL: Record<MuscleRole, string> = {
  directo: "Trabajo directo",
  indirecto: "Trabajo indirecto (cuenta media serie)",
  menor: "Participación menor (no suma volumen)",
};

type Ref = { citation: string; pmid: string | null; doi: string | null };
const REFS = tags.referencias as Record<string, Ref>;
const NAMES = tags.musculos as Record<string, string>;

function roleOf(weight: number): MuscleRole {
  if (weight >= 1) return "directo";
  if (weight >= 0.5) return "indirecto";
  return "menor";
}

export function muscleBacking(row: {
  muscles_v2?: unknown;
  tag_confidence?: string | null;
  tag_sources?: unknown;
  tag_notes?: string | null;
}): MuscleBacking | null {
  const raw = row.muscles_v2;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const order: Record<MuscleRole, number> = {
    directo: 0,
    indirecto: 1,
    menor: 2,
  };
  const muscles = Object.entries(raw as Record<string, unknown>)
    .filter(([, w]) => typeof w === "number" && w > 0)
    .map(([id, w]) => ({
      id,
      name: NAMES[id] ?? id.replace(/_/g, " "),
      role: roleOf(w as number),
    }))
    .sort(
      (a, b) =>
        order[a.role] - order[b.role] || a.name.localeCompare(b.name, "es"),
    );
  if (!muscles.length) return null;
  const keys = Array.isArray(row.tag_sources)
    ? (row.tag_sources as unknown[]).filter(
        (k): k is string => typeof k === "string",
      )
    : [];
  const references = keys.flatMap((key) => {
    const ref = REFS[key];
    if (!ref) return [];
    const url = ref.doi
      ? `https://doi.org/${ref.doi}`
      : ref.pmid
        ? `https://pubmed.ncbi.nlm.nih.gov/${ref.pmid}/`
        : null;
    return [
      {
        key,
        citation: ref.citation,
        url,
        linkLabel: ref.doi
          ? `DOI ${ref.doi}`
          : ref.pmid
            ? `PMID ${ref.pmid}`
            : null,
      },
    ];
  });
  const c = row.tag_confidence;
  return {
    muscles,
    confidence: c === "A" || c === "B" || c === "C" ? c : null,
    note: row.tag_notes?.trim() || null,
    references,
  };
}
