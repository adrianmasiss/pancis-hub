"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { NOTES_MAX_LENGTH, type NotesAnalysis } from "./lib/notes";
import { saveNotesWithAnalysis } from "./notes-analysis";

const notesInput = z.string().max(NOTES_MAX_LENGTH * 2);

/**
 * Guarda las «Notas para la IA» y devuelve cómo las aplica el Método DSF. Si
 * no cambiaron desde el último análisis, no vuelve a llamar a la IA.
 */
export async function saveMethodNotes(
  input: unknown,
): Promise<
  | { error: string }
  | { success: true; notes: string; analysis: NotesAnalysis | null }
> {
  const parsed = notesInput.safeParse(input);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!parsed.success || !user)
    return { error: "No pudimos guardar tus notas." };
  const result = await saveNotesWithAnalysis(supabase, user.id, parsed.data);
  if (!result) return { error: "No pudimos guardar tus notas." };
  revalidatePath("/configuracion");
  return { success: true, ...result };
}
