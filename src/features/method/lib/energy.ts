/**
 * Piezas base del motor de nutrición del Método AMS: tipos del perfil, edad y
 * metabolismo basal (CALC-BMR-01, especificación §4.2 punto 1).
 *
 * Vivían en `onboarding/lib/nutrition-targets.ts`, el motor de julio. Desde el
 * paso 4 hay un solo motor (`targets.ts`) y esto es lo único que se conservó
 * del anterior, con sus pruebas (auditoría del paso 1, §1.4).
 *
 * Puro: corre también en el cliente.
 */

export type BiologicalSex = "masculino" | "femenino";

/**
 * Actividad cotidiana que guarda el perfil. Ya no decide el factor (lo deciden
 * los pasos, los entrenos y el trabajo: CALC-FACTOR-01).
 *
 * «sedentario» salió de la interfaz (D-005): el factor mínimo es 1,4 y se
 * llama «ligero». La base todavía puede tenerlo guardado (no se modifican
 * columnas existentes), así que se lee con `normalizeActivityLevel`.
 */
export type ActivityLevel = "ligero" | "moderado" | "alto";
export const ACTIVITY_LEVELS: readonly ActivityLevel[] = [
  "ligero",
  "moderado",
  "alto",
];

export type PrimaryGoal =
  "recomposicion" | "perdida_grasa" | "ganancia_muscular" | "mantenimiento";

/** El valor guardado, con el «sedentario» de julio convertido en «ligero». */
export function normalizeActivityLevel(
  value: string | null | undefined,
): ActivityLevel | null {
  if (value === "sedentario") return "ligero";
  return ACTIVITY_LEVELS.includes(value as ActivityLevel)
    ? (value as ActivityLevel)
    : null;
}

export type BmrInput = {
  biologicalSex: BiologicalSex;
  weightKg: number;
  heightCm: number;
  ageYears: number;
};

/** Rango con extremos, para no comunicar una exactitud que no existe. */
export type Range = { min: number; max: number };

/**
 * Las seis cifras que se guardan en `nutrition_targets` y los avisos que
 * las acompañan.
 */
export type NutritionTargets = {
  calories: number;
  proteinG: number;
  /** De la proteína del plan a su tope (NUT-PROT-01). */
  proteinRangeG: Range;
  carbohydrateG: number;
  fatG: number;
  fiberG: number;
  waterMl: number;
  /**
   * true si las calorías quedaban bajo el piso (basal o 1 500/1 200 kcal) y
   * se subieron. Nunca en silencio: la interfaz lo dice (SEG-BMR-01).
   */
  safetyFloorApplied: boolean;
  /** Ritmo semanal de cambio de peso, en % del peso (NUT-004). */
  weeklyRatePercent: number | null;
  /** El ritmo cae fuera de la banda recomendada en déficit. */
  rateOutsideRecommendedBand: boolean;
  /**
   * Sin % de grasa no se puede aplicar la excepción de mucha grasa (§4.3):
   * con mucha grasa, la proteína sobre el peso total puede quedar alta.
   */
  proteinMayBeOverestimated: boolean;
};

export function calculateAge(
  birthDate: Date,
  today: Date = new Date(),
): number {
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && today.getDate() < birthDate.getDate())
  ) {
    age -= 1;
  }
  return age;
}

/**
 * Mifflin-St Jeor (CALC-BMR-01, claim NUT-001). Los coeficientes son la
 * ecuación publicada (Mifflin y cols., 1990), no parámetros del método: se
 * muestran tal cual en «Cómo se calculó».
 */
export function calculateBmr(input: BmrInput): number {
  const base = 10 * input.weightKg + 6.25 * input.heightCm - 5 * input.ageYears;
  return Math.round(base + (input.biologicalSex === "masculino" ? 5 : -161));
}
