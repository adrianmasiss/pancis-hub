/**
 * Bloque de seguridad S1–S6 (especificación §3.3) y lo que activa cada «sí»
 * (§9.2). Puro: lo usan el registro, los cuestionarios, la generación de la
 * rutina y la de la dieta.
 *
 * En el paso 3 la app guarda las marcas y bloquea lo que corresponde; el
 * validador completo de la §9 (casos especiales de S1/S2, «modo sin
 * números» de S6) es el paso 7.
 */
import type { MethodProfile, SafetyAnswers } from "./profile";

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
  /** §9.2: sin déficit (cualquier «sí», más prudente hasta el paso 7). */
  noDeficit: boolean;
  /** §9.2, S6: «modo sin números» (lo implementa el paso 7). */
  noNumbers: boolean;
  /** §9.2, S3/S4/S5: entrenar solo con aprobación médica. */
  needsClearance: boolean;
  /** Confirmó la aprobación médica. */
  cleared: boolean;
  /** No se genera rutina hasta que confirme la aprobación médica. */
  routineBlocked: boolean;
  /** S1/S2: plan prudente con aviso de consultar al médico. */
  prudentPlan: boolean;
};

export function safetyStatus(p: MethodProfile, sex: Sex): SafetyStatus {
  const s = p.safety ?? {};
  const m = p.medical ?? {};
  const yes = (k: SafetyKey) => s[k] === true;
  const missing = missingSafety(p.safety, sex);
  // Las marcas del formato viejo siguen contando hasta que responda las nuevas.
  const s3 = yes("s3") || Boolean(m.pregnant);
  const s6 = yes("s6") || Boolean(m.eatingDisorder);
  const prudentPlan =
    yes("s1") || yes("s2") || Boolean(m.condition || m.medication);
  const needsClearance = s3 || yes("s4") || yes("s5");
  const cleared = Boolean(p.medicalClearanceAt);
  const anyYes = prudentPlan || needsClearance || s6;
  return {
    complete: missing.length === 0,
    missing,
    anyYes,
    noDeficit: anyYes,
    noNumbers: s6,
    needsClearance,
    cleared,
    routineBlocked: needsClearance && !cleared,
    prudentPlan,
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
