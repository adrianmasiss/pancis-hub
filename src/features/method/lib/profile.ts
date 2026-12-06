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
  /** Guía §2.1: en qué fase está hoy y desde hace cuántos meses. */
  currentPhase: z
    .enum(["deficit", "mantenimiento", "volumen", "ninguna"])
    .optional(),
  phaseSinceMonths: z.number().min(0).max(240).optional(),
  /** «A veces» no habilita el déficit agresivo: solo «sí». */
  macrosTracking: z.enum(["si", "no", "a_veces"]).optional(),
  /** Se compromete a la cuota de pasos (10 000; 8000 desde los 60): decide el factor (Guía §4). */
  stepsCommitment: z.boolean().optional(),
  equipment: z
    .enum(["gym_completo", "basico", "mancuernas", "casa"])
    .optional(),
  /** Con sus palabras («me duele la rodilla»). */
  injuries: z.string().max(300).optional(),
  /** Lesiones como lista corta («rodilla», «hombro»). */
  injuryList: z.array(z.string().max(40)).max(10).optional(),
  sportDetail: z.string().max(120).optional(),
  cooking: z.enum(["meal_prep", "diario", "no_cocina"]).optional(),
  eatingOut: z.enum(["nunca", "a_veces", "seguido"]).optional(),
  budget: z.enum(["bajo", "medio", "sin_limite"]).optional(),
  /** Guía §2.2 (opcionales). */
  weightTrend: z.enum(["bajando", "estable", "subiendo"]).optional(),
  eventDate: z.string().max(10).optional(),
  eventLabel: z.string().max(80).optional(),
  /**
   * Guía §2.3 y §9: con cualquiera de estos solo información general y
   * derivar a un profesional; nunca un plan con déficit.
   */
  medical: z
    .object({
      pregnant: z.boolean().optional(),
      eatingDisorder: z.boolean().optional(),
      medication: z.boolean().optional(),
      condition: z.boolean().optional(),
    })
    .optional(),
  /** Meta de pasos tras un ajuste semanal (+2500) y desde cuándo. */
  stepsGoal: z.number().int().min(0).max(40000).optional(),
  stepsGoalSince: z.string().optional(),
  /** Avisos del coach (Guía §14.5); sin respuesta, encendidos. */
  proactive: z.boolean().optional(),
  /** Día (YYYY-MM-DD) en que cerró el aviso: no vuelve hasta mañana. */
  proactiveSeen: z.string().optional(),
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
): {
  justFinishedDeficit?: boolean;
  tracksMacros?: boolean;
  sleepHours?: number;
  stress?: MethodProfile["stress"];
  sport?: MethodProfile["sport"];
  stepsCommitment?: boolean;
  currentPhase?: MethodProfile["currentPhase"];
  needsReferral?: boolean;
} {
  const answeredAt = profile.phaseAnsweredAt
    ? Date.parse(profile.phaseAnsweredAt)
    : NaN;
  const fresh =
    Number.isFinite(answeredAt) &&
    today.getTime() - answeredAt <= REVERSE_DIET_DAYS * 86_400_000;
  return {
    justFinishedDeficit: fresh ? profile.justFinishedDeficit : false,
    tracksMacros: profile.macrosTracking
      ? profile.macrosTracking === "si"
      : profile.tracksMacros,
    sleepHours: profile.sleepHours,
    stress: profile.stress,
    sport: profile.sport,
    stepsCommitment: profile.stepsCommitment,
    currentPhase: profile.currentPhase,
    needsReferral: needsReferral(profile),
  };
}

/** Guía §2.3: embarazo, TCA, medicación o condición médica → derivar. */
export function needsReferral(profile: MethodProfile): boolean {
  const m = profile.medical;
  return Boolean(
    m?.pregnant || m?.eatingDisorder || m?.medication || m?.condition,
  );
}
