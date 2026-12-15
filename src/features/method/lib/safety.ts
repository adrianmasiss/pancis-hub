/**
 * Bloque de seguridad S1–S6 (especificación §3.3) y lo que activa cada «sí»
 * (§9.2). Puro: lo usan el registro, los cuestionarios, la generación de la
 * rutina y la de la dieta.
 *
 * Paso 7: cada «sí» hace lo que pide la §9.2 (SEG-SINNUM-01,
 * SEG-PRUDENTE-01, SEG-APROBACION-01, SEG-MENOR-01) en vez de quitar
 * siempre el déficit. Los límites numéricos los revisa `hard-limits.ts`.
 */
import reglas from "../reglas.json";
import type { MedicalCondition, MethodProfile, SafetyAnswers } from "./profile";

export type SafetyKey = keyof SafetyAnswers;

export type SafetyQuestion = {
  key: SafetyKey;
  label: string;
  hint?: string;
  /** S3 solo se pregunta a mujeres (§3.3). */
  onlyFemale?: boolean;
};

/**
 * Las preguntas, con la redacción de la §3.3. S6 va con cuidado: habla de
 * cómo se siente la persona, no de un diagnóstico, y nunca pide detalles.
 */
export const SAFETY_QUESTIONS: SafetyQuestion[] = [
  {
    key: "s1",
    label: "¿Tienes alguna condición médica diagnosticada?",
    hint: "Por ejemplo: corazón, presión, diabetes, riñón o tiroides.",
  },
  { key: "s2", label: "¿Tomas medicamentos con receta?" },
  {
    key: "s3",
    label: "¿Estás embarazada o en lactancia?",
    onlyFemale: true,
  },
  {
    key: "s4",
    label:
      "¿Has sentido dolor en el pecho, mareos o desmayos al hacer ejercicio?",
  },
  {
    key: "s5",
    label: "¿Tu médico te ha dicho que limites la actividad física?",
  },
  {
    key: "s6",
    label:
      "¿Has tenido una relación difícil con la comida o con tu peso que te preocupe?",
    hint: "Solo sí o no. No necesitas contar nada más.",
  },
];

type Sex = "masculino" | "femenino" | null | undefined;

/** Las preguntas que aplican a esta persona. */
export function safetyQuestionsFor(sex: Sex): SafetyQuestion[] {
  return SAFETY_QUESTIONS.filter((q) => !q.onlyFemale || sex === "femenino");
}

/** Las que siguen sin respuesta (solo esas se vuelven a preguntar). */
export function missingSafety(
  safety: SafetyAnswers | undefined,
  sex: Sex,
): SafetyKey[] {
  return safetyQuestionsFor(sex)
    .filter((q) => safety?.[q.key] === undefined)
    .map((q) => q.key);
}

export type SafetyStatus = {
  /** Todas las que aplican tienen respuesta. */
  complete: boolean;
  missing: SafetyKey[];
  /** Algún «sí». */
  anyYes: boolean;
  /**
   * §9.2: sin déficit. S3 (embarazo o lactancia), S6 (relación difícil con
   * la comida), diabetes con insulina o sulfonilureas y menores de edad.
   * S1/S2/S4/S5 sin caso especial reciben el plan prudente, no esto.
   */
  noDeficit: boolean;
  /** Por qué no hay déficit (para el texto y la regla). */
  noDeficitReason: "s6" | "embarazo" | "diabetes" | "renal" | "menor" | null;
  /** S6: se ofrece el «modo sin números» (SEG-SINNUM-01). */
  offerNoNumbers: boolean;
  /** S6 y la persona no lo apagó: sin calorías, macros ni pesajes a la vista. */
  noNumbers: boolean;
  /** §9.2, S3/S4/S5: entrenar solo con aprobación médica. */
  needsClearance: boolean;
  /** Confirmó la aprobación médica. */
  cleared: boolean;
  /** No se genera rutina hasta que confirme la aprobación médica. */
  routineBlocked: boolean;
  /**
   * S1/S2 (y S4/S5 en la dieta): plan general prudente con aviso de
   * consultar al médico; déficit moderado como mucho (SEG-PRUDENTE-01).
   */
  prudentPlan: boolean;
  /** Cualquier bandera o ser menor: el déficit agresivo no aplica (SEG-AGR-01). */
  noAggressive: boolean;
  /** Casos especiales de S1/S2 que marcó. */
  conditions: MedicalCondition[];
  /** Marcó S1 o S2 y todavía no dijo si aplica un caso especial. */
  conditionsMissing: boolean;
  /**
   * Hipertensión o menor de edad: sin estimulantes (pre-entrenos ni
   * suplementos de cafeína). Entrenar sí se puede (SEG-HTA-01).
   */
  noCaffeine: boolean;
  /** Hipertensión: tope de sodio al día (SEG-HTA-01), o null. */
  sodiumMaxMg: number | null;
  /**
   * Enfermedad renal (SEG-RENAL-01): tope de proteína por kg, la que indicó
   * su médico o, sin ella, `proteina_renal_max_sin_indicacion_g_kg`. Null si
   * no aplica. Sin suplementos de proteína ni creatina.
   */
  renalProteinCapGKg: number | null;
  /** Enfermedad renal sin la cifra de proteína de su médico. */
  renalProteinMissing: boolean;
  /** Menor de `edad_minima` (el registro lo bloquea; esto es la red). */
  minor: boolean;
};

export function safetyStatus(
  p: MethodProfile,
  sex: Sex,
  ageYears?: number | null,
): SafetyStatus {
  const s = p.safety ?? {};
  const m = p.medical ?? {};
  const yes = (k: SafetyKey) => s[k] === true;
  const missing = missingSafety(p.safety, sex);
  // Las marcas del formato viejo siguen contando hasta que responda las nuevas.
  const s3 = yes("s3") || Boolean(m.pregnant);
  const s6 = yes("s6") || Boolean(m.eatingDisorder);
  const s1s2 = yes("s1") || yes("s2") || Boolean(m.condition || m.medication);
  const needsClearance = s3 || yes("s4") || yes("s5");
  const conditions = s1s2 ? (p.medicalConditions ?? []) : [];
  const minor =
    typeof ageYears === "number" && ageYears < reglas.valores.edad_minima;
  const diabetes = conditions.includes("diabetes_hipoglucemiantes");
  const renal = conditions.includes("renal");
  const hypertension = conditions.includes("hipertension");
  const noDeficitReason = s6
    ? "s6"
    : s3
      ? "embarazo"
      : diabetes
        ? "diabetes"
        : renal
          ? "renal"
          : minor
            ? "menor"
            : null;
  const cleared = Boolean(p.medicalClearanceAt);
  const anyYes = s1s2 || needsClearance || s6;
  return {
    complete: missing.length === 0,
    missing,
    anyYes,
    noDeficit: noDeficitReason !== null,
    noDeficitReason,
    offerNoNumbers: s6,
    noNumbers: s6 && p.noNumbersMode !== false,
    needsClearance,
    cleared,
    routineBlocked: needsClearance && !cleared,
    prudentPlan: noDeficitReason === null && (s1s2 || yes("s4") || yes("s5")),
    noAggressive: anyYes || minor,
    conditions,
    conditionsMissing: s1s2 && p.medicalConditions === undefined,
    noCaffeine: hypertension || minor,
    sodiumMaxMg: hypertension
      ? reglas.valores.sodio_max_mg_dia_hipertension
      : null,
    renalProteinCapGKg: renal
      ? (p.renalProteinGKg ??
        reglas.valores.proteina_renal_max_sin_indicacion_g_kg)
      : null,
    renalProteinMissing: renal && p.renalProteinGKg === undefined,
    minor,
  };
}

/**
 * Al guardar respuestas nuevas: si una de S3/S4/S5 pasa de «no» (o sin
 * responder) a «sí», la aprobación médica anterior ya no cubre la situación
 * nueva y se borra.
 */
export function clearanceAfter(
  before: SafetyAnswers | undefined,
  after: SafetyAnswers,
  clearanceAt: string | undefined,
): string | undefined {
  const turnedOn = (["s3", "s4", "s5"] as const).some(
    (k) => after[k] === true && before?.[k] !== true,
  );
  return turnedOn ? undefined : clearanceAt;
}
