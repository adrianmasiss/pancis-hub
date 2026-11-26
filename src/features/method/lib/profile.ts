/**
 * Las respuestas del cuestionario del método que viven en
 * `profiles.method_profile`. Ver la migración 20261125000000.
 */
import { z } from "zod";
import { NOTES_MAX_LENGTH, notesAnalysisSchema } from "./notes";

export const SPORTS = [
  { id: "ninguno", label: "Solo pesas" },
  { id: "cardio", label: "Pesas y cardio" },
  { id: "deporte", label: "Pesas y un deporte" },
  { id: "correr", label: "Pesas y correr (carrera)" },
] as const;

export const LAGGING = [
  { id: "ninguno", label: "Ninguno en especial" },
  { id: "brazos", label: "Brazos" },
  { id: "torso_v", label: "Hombros y espalda (torso en V)" },
  { id: "pierna_gluteo", label: "Pierna y glúteo" },
] as const;

export const methodProfileSchema = z.object({
  justFinishedDeficit: z.boolean().optional(),
  tracksMacros: z.boolean().optional(),
  sleepHours: z.number().min(3).max(12).optional(),
  stress: z.enum(["bajo", "medio", "alto"]).optional(),
  sessionMinutes: z.number().int().min(20).max(120).optional(),
  sport: z.enum(["ninguno", "cardio", "deporte", "correr"]).optional(),
  lagging: z.enum(["ninguno", "brazos", "torso_v", "pierna_gluteo"]).optional(),
  answeredAt: z.string().optional(),
  /** Cuándo respondió las preguntas de fase; solo ellas lo actualizan. */
  phaseAnsweredAt: z.string().optional(),
  /** «Notas para la IA», con sus palabras. Ver `notes.ts`. */
  notes: z.string().max(NOTES_MAX_LENGTH).optional(),
  notesAnalysis: notesAnalysisSchema.optional(),
});

export type MethodProfile = z.infer<typeof methodProfileSchema>;

/** Nunca lanza: una respuesta rota vale lo mismo que no haber respondido. */
export function parseMethodProfile(value: unknown): MethodProfile {
  const parsed = methodProfileSchema.safeParse(value ?? {});
  if (parsed.success) return parsed.data;
  // Un análisis viejo o roto no se lleva consigo el resto de respuestas.
  if (value && typeof value === "object") {
    const rest: Record<string, unknown> = { ...value };
    delete rest.notesAnalysis;
    const retry = methodProfileSchema.safeParse(rest);
    if (retry.success) return retry.data;
  }
  return {};
}

/**
 * Días que vale «acabo de terminar un déficit». El reverse diet sube por
 * escalones cada 1–2 semanas; pasadas ~8 semanas ya se llegó al nuevo
 * mantenimiento y la fase vuelve a decidirla el % de grasa.
 */
export const REVERSE_DIET_DAYS = 56;

/** Las respuestas que todavía cuentan para decidir la fase. */
export function phaseAnswers(
  profile: MethodProfile,
  today: Date = new Date(),
): { justFinishedDeficit?: boolean; tracksMacros?: boolean } {
  const answeredAt = profile.phaseAnsweredAt
    ? Date.parse(profile.phaseAnsweredAt)
    : NaN;
  const fresh =
    Number.isFinite(answeredAt) &&
    today.getTime() - answeredAt <= REVERSE_DIET_DAYS * 86_400_000;
  return {
    justFinishedDeficit: fresh ? profile.justFinishedDeficit : false,
    tracksMacros: profile.tracksMacros,
  };
}
