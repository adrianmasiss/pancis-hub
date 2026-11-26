/**
 * La parte de «Notas para la IA» que necesita el documento del Método DSF:
 * qué lee la IA del análisis, cómo se limpia lo que devuelve y cómo se le
 * pasan las notas a las demás IA. Sólo servidor (el documento pesa).
 */
import type { z } from "zod";
import {
  METHOD_SECTIONS,
  formatSection,
  getMethodSection,
  type MethodSection,
} from "./knowledge";
import {
  cleanNotes,
  currentAnalysis,
  type NoteArea,
  type NoteInsight,
  type NotesAnalysis,
  type notesAnalysisOutputSchema,
} from "./notes";

/**
 * Lo que la IA del análisis lee: todo el método menos los enlaces del creador
 * y las rutinas R (el generador de rutinas ya las trae completas, y aquí sólo
 * hace falta saber que existen, que lo dice el menú de rutinas).
 */
export const NOTES_SECTIONS: readonly MethodSection[] = METHOD_SECTIONS.filter(
  (s) => s.id !== "fuentes" && !/^R\d+$/.test(s.id),
);

export function notesMethodText(): string {
  return NOTES_SECTIONS.map(formatSection).join("\n\n");
}

export function notesSectionIndex(): string {
  return NOTES_SECTIONS.map((s) => `- ${s.id}: ${s.title}`).join("\n");
}

/**
 * Limpia lo que devolvió la IA antes de guardarlo:
 * - sólo secciones que existen, con su id canónico y sin repetir;
 * - sin sección que lo respalde no hay «encaja» ni «choca»: queda como «el
 *   método no lo trata» (la app no inventa reglas);
 * - textos recortados y sin ítems vacíos.
 */
export function sanitizeNotesAnalysis(
  raw: z.infer<typeof notesAnalysisOutputSchema>,
  forNotes: string,
  now: Date = new Date(),
): NotesAnalysis {
  const items = raw.items
    .map((item): NoteInsight | null => {
      const nota = item.nota.trim().slice(0, 160);
      const aplicacion = item.aplicacion.trim().slice(0, 600);
      if (!nota || !aplicacion) return null;
      const secciones = [
        ...new Set(
          item.secciones
            .map((id) => getMethodSection(id.replace(/^metodo-dsf:/i, ""))?.id)
            .filter((id): id is string => id !== undefined && id !== "fuentes"),
        ),
      ].slice(0, 3);
      return {
        nota,
        area: item.area,
        encaje: secciones.length ? item.encaje : "no_cubre",
        aplicacion,
        secciones,
        fuentes: secciones.map(sectionTitle),
      };
    })
    .filter((item): item is NoteInsight => item !== null);
  return { forNotes, analyzedAt: now.toISOString(), items };
}

export function sectionTitle(id: string): string {
  return getMethodSection(id)?.title ?? id;
}

const TRAINING_AREAS: readonly NoteArea[] = [
  "entrenamiento",
  "recuperacion",
  "estilo_de_vida",
  "salud",
];

/**
 * Las notas como las lee otra IA (copiloto, rutinas). Con `only`, sólo los
 * ítems de esas áreas; las notas originales van siempre, por si el análisis
 * no llegó a hacerse o se le escapó algo.
 */
export function notesForPrompt(
  notes: string | undefined,
  analysis: NotesAnalysis | undefined,
  only?: "entrenamiento",
): {
  notas: string;
  comoSeAplican: {
    nota: string;
    area: string;
    encaje: string;
    aplicacion: string;
    secciones: string[];
  }[];
} | null {
  const text = notes ? cleanNotes(notes) : "";
  if (!text) return null;
  const current = currentAnalysis(text, analysis);
  const items = (current?.items ?? []).filter(
    (item) => only !== "entrenamiento" || TRAINING_AREAS.includes(item.area),
  );
  return {
    notas: text,
    comoSeAplican: items.map((item) => ({
      nota: item.nota,
      area: item.area,
      encaje: item.encaje,
      aplicacion: item.aplicacion,
      secciones: item.secciones.map((id) => `Método DSF — ${sectionTitle(id)}`),
    })),
  };
}
