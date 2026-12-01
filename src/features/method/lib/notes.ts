/**
 * «Notas para la IA»: lo que la persona escribe con sus palabras («me gusta la
 * avena», «entreno a las 6 a. m.», «no como cerdo») y cómo lo aplica el
 * Método AMS.
 *
 * La IA lee las notas UNA vez, cuando cambian, y las traduce a ítems atados a
 * secciones del método. Ese análisis se guarda y lo usan el copiloto y el
 * generador de rutinas, así cada respuesta parte de la persona sin gastar
 * cuota en volver a leerlas.
 *
 * Regla de producto: nada se aplica «de la nada». Un ítem sin una sección del
 * método que lo respalde queda como «el método no lo cubre».
 *
 * Este archivo no importa el documento del método: lo usan componentes del
 * navegador. Lo que necesita el documento vive en `notes-method.ts`.
 */
import { z } from "zod";

export const NOTES_MAX_LENGTH = 1000;

export const NOTE_AREAS = [
  { id: "nutricion", label: "Nutrición" },
  { id: "entrenamiento", label: "Entrenamiento" },
  { id: "recuperacion", label: "Recuperación" },
  { id: "estilo_de_vida", label: "Tu día a día" },
  { id: "salud", label: "Salud" },
] as const;

export const NOTE_FIT = [
  { id: "encaja", label: "Encaja" },
  { id: "con_ajuste", label: "Con un ajuste" },
  { id: "choca", label: "Choca con el método" },
  { id: "no_cubre", label: "El método no lo trata" },
] as const;

export type NoteArea = (typeof NOTE_AREAS)[number]["id"];
type NoteFit = (typeof NOTE_FIT)[number]["id"];

const areaIds = NOTE_AREAS.map((a) => a.id) as [NoteArea, ...NoteArea[]];
const fitIds = NOTE_FIT.map((f) => f.id) as [NoteFit, ...NoteFit[]];

/** Lo que se le pide a la IA. */
export const notesAnalysisOutputSchema = z.object({
  items: z
    .array(
      z.object({
        nota: z
          .string()
          .describe("Lo que dijo la persona, en pocas palabras y de tú"),
        area: z.enum(areaIds),
        encaje: z.enum(fitIds),
        aplicacion: z
          .string()
          .describe(
            "Cómo se aplica con el método: concreto, de tú, 1 a 3 frases",
          ),
        secciones: z
          .array(z.string())
          .describe("Ids exactos de las secciones del método que lo respaldan"),
      }),
    )
    .max(12),
});

export const noteInsightSchema = z.object({
  nota: z.string(),
  area: z.enum(areaIds),
  encaje: z.enum(fitIds),
  aplicacion: z.string(),
  secciones: z.array(z.string()),
  /** Títulos de esas secciones, para mostrarlos sin cargar el método. */
  fuentes: z.array(z.string()).default([]),
});

export type NoteInsight = z.infer<typeof noteInsightSchema>;

export const notesAnalysisSchema = z.object({
  /** Las notas exactas que se analizaron: si cambian, el análisis caduca. */
  forNotes: z.string(),
  analyzedAt: z.string(),
  items: z.array(noteInsightSchema),
});

export type NotesAnalysis = z.infer<typeof notesAnalysisSchema>;

/** Las notas se comparan sin espacios sobrantes: un espacio no las cambia. */
export function cleanNotes(notes: string): string {
  return notes.replace(/\s+/g, " ").trim().slice(0, NOTES_MAX_LENGTH);
}

/** El análisis guardado, sólo si corresponde a las notas actuales. */
export function currentAnalysis(
  notes: string | undefined,
  analysis: NotesAnalysis | undefined,
): NotesAnalysis | null {
  if (!notes || !analysis) return null;
  return analysis.forNotes === cleanNotes(notes) ? analysis : null;
}
