/**
 * Contratos del asistente contextual (docs/08_AI_ENGINE.md).
 *
 * La UI y las acciones dependen solo de estos tipos: un proveedor real
 * de IA podra sustituir al deterministico sin tocar el resto.
 */
import type { notesForPrompt } from "@/features/method/lib/notes-method";

export type AssistantConfidence = "baja" | "media" | "alta";

/** Formato estructurado obligatorio de respuesta. */
/**
 * Una opcion concreta para agregar a hoy («Usar»). Los alimentos son de la
 * biblioteca y los macros los calcula el servidor desde el catalogo.
 */
export type AssistantOption = {
  title: string;
  items: { foodId: string; name: string; grams: number }[];
  calories: number;
  proteinG: number;
  carbohydrateG: number;
  fatG: number;
};

export type AssistantReply = {
  /** Resultado real de buscar/importar: lo adjunta el servidor, no el modelo. */
  foodResearch?: import("@/features/foods/lib/web-food").WebFoodResult[];
  /**
   * Que modelo contesto. `rapida` ofrece "Analizar a fondo" (la misma
   * pregunta con el modelo fino); sin el campo, contesto el motor propio.
   */
  depth?: "rapida" | "detallada";
  observation: string;
  interpretation: string;
  confidence: AssistantConfidence;
  action: string;
  alternative?: string;
  reason: string;
  reevaluate: string;
  /** Opciones para agregar a hoy con un toque. La vista movil las muestra. */
  options?: AssistantOption[];
  /** Entreno para registrar con un toque (log_workout); lo pone el servidor. */
  workoutLog?: import("@/server/tools/plan-tools").PendingWorkout & {
    date: string;
  };
  /** Botones para seguir (Guia §14.4); los resuelve el servidor. */
  actions?: { key: string; label: string; href: string }[];
  /**
   * De donde salen las cifras que menciona la respuesta. Se resuelven desde
   * `formula_versions`, no las inventa el modelo: si esta vacio, es que la
   * respuesta no se apoya en ninguna constante trazable.
   */
  sources?: {
    title: string;
    identifier: string | null;
    evidenceGrade: "A" | "B" | "C" | "D" | null;
    population: string | null;
    /** `sustenta`, `matiza` o `contradice`: que hace esta fuente por la cifra. */
    role: string | null;
    /** El matiz registrado al aprobar el claim, si lo hay. */
    note: string | null;
    isProductParameter: boolean;
  }[];
};

export type AssistantContext = {
  displayName: string;
  /** Fecha de hoy en la zona horaria del usuario (YYYY-MM-DD). */
  today: string;
  primaryGoal: string | null;
  targets: {
    calories: number;
    proteinG: number;
    carbohydrateG: number;
    fatG: number;
  } | null;
  /**
   * «Notas para la IA» de la persona y como las aplica el Metodo AMS (ver
   * `method/lib/notes.ts`).
   */
  personalNotes?: ReturnType<typeof notesForPrompt>;
  /** Modo sin números (S6, §9.2): sin calorías ni peso en la respuesta. */
  noNumbers?: boolean;
  /**
   * Enfermedad renal (SEG-RENAL-01): tope de proteína por kg (de su médico o
   * el prudente). Con él, la app no explica la proteína con 1,6 g/kg.
   */
  renalProteinCapGKg?: number;
  /** Contexto diario del Metodo AMS (Guia §14.1): semana, check-in, perfil. */
  methodDaily?:
    import("@/features/method/lib/daily-context").DailyContext | null;
  /** Fase del Metodo AMS con la que se calculo el objetivo activo. */
  methodPhase?: {
    phase: string;
    fromMethod: boolean;
    bodyFatPercentage: number | null;
  } | null;
  consumedToday: {
    calories: number;
    proteinG: number;
    carbohydrateG: number;
    fatG: number;
  };
  weightWeeklyChange: number | null;
  weightTrend: "sube" | "baja" | "estable" | null;
  sleepHoursToday: number | null;
  activePlanName: string | null;
  /**
   * Explicacion de la constante por la que se pregunto, leida de
   * `formula_versions`. La rellena la server action.
   */
  formulaExplanation?: {
    label: string;
    value: string;
    rationale: string;
    limitations: string | null;
    isProductParameter: boolean;
  } | null;
  /** Comidas del dia que siguen pendientes. */
  pendingMeals: number;
  /** Hallazgo mas prioritario de la rutina activa, si lo hay. */
  routineTopFinding: { priority: string; title: string; detail: string } | null;
  /** Series semanales por musculo de la rutina activa. */
  weeklySetsByMuscle: { muscle: string; sets: number }[];
  activeDiet: {
    name: string;
    meals: {
      name: string;
      items: { foodName: string; quantityG: number }[];
    }[];
  } | null;
};

export type AssistantIntent =
  | { kind: "foodMissing"; foodName: string }
  | { kind: "exerciseMissing" }
  | { kind: "eatingOut" }
  | { kind: "proteinShort" }
  | { kind: "poorSleep" }
  | { kind: "weightStall" }
  | { kind: "recipeIdea"; ingredients: string }
  | { kind: "timingShift" }
  | { kind: "exerciseSubstitute"; exerciseName: string }
  | { kind: "setsAndReps"; exerciseName: string }
  | { kind: "routineReview" }
  /**
   * Sintoma que necesita a un profesional, no a una app. Se detecta ANTES que
   * cualquier otra intencion y corta: no se ofrecen ajustes de plan encima.
   */
  | { kind: "clinicalSymptom" }
  /**
   * "por que mi objetivo de proteina es ese numero". Se responde SIN IA:
   * el valor, su justificacion y sus fuentes estan en formula_versions.
   */
  | { kind: "whyThisNumber"; formulaKey: string }
  | { kind: "fallback" };

export type FoodAlternativeSuggestion = {
  name: string;
  suggestedQuantityG: number;
  caloriesDiff: number;
};

/** Alternativa de ejercicio ya comparada por el motor biomecanico. */
export type ExerciseAlternativeSuggestion = {
  name: string;
  compatibility: number;
  recommendation: string;
};

/** Esquema sugerido por el motor de prescripcion. */
export type PrescriptionSuggestion = {
  exerciseName: string;
  summary: string;
  topReason: string;
  progression: string;
};

export interface AssistantProvider {
  generateReply(input: {
    context: AssistantContext;
    intent: AssistantIntent;
    foodAlternatives?: FoodAlternativeSuggestion[];
    exerciseAlternatives?: ExerciseAlternativeSuggestion[];
    prescription?: PrescriptionSuggestion | null;
  }): AssistantReply;
}
