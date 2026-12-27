/**
 * Motor de fase y calculadora del Método AMS (Base §3–4; Guía de
 * personalización §3–4 y §9). «La IA conversa, el código decide y calcula»:
 * todo número sale de aquí y de `reglas.json`, nunca del modelo.
 *
 * Ninguna cifra del método va escrita a mano en este archivo (Guía §15.1):
 * se leen de `reglas.json`. Cada decisión guarda el ID de la regla que la
 * tomó, para que el chat pueda explicar «por qué» (Guía §16.8).
 *
 * Desviaciones de la guía, a propósito y dichas en el texto:
 * - Entre 14 y 16 % queriendo músculo: recomposición en mantenimiento, como
 *   manda la Base §3.5 (la guía no tiene objetivo en su perfil y va directo
 *   al déficit).
 * - Entre 12 y 14 % queriendo perder grasa: déficit hasta el 10–12 % (Guía
 *   §8.3: la transición a reverse diet es al llegar al 10–12 %).
 * - El trabajo físico y el atleta híbrido van antes que la regla de pasos.
 *
 * Desde el paso 4 es el único motor de nutrición (auditoría del paso 1,
 * §1.4): el basal y la edad viven en `energy.ts`, la disponibilidad
 * energética en `energy-availability.ts` y la recalibración en
 * `recalibration.ts`. Implementa la especificación §4.1–4.4 y la guarda de
 * calorías de la §9.1. Nunca corrige en silencio: todo lo que sube o recorta
 * una cifra deja un aviso en `warnings`.
 *
 * Puro: corre también en el cliente para la vista previa.
 */
import { validateHardLimits, type HardLimitResult } from "./hard-limits";
import reglas from "../reglas.json";
import {
  calculateBmr,
  type ActivityLevel,
  type BiologicalSex,
  type NutritionTargets,
  type PrimaryGoal,
} from "./energy";
import {
  calculateEnergyAvailability,
  EA_ALERT,
  estimateExercise,
  fatFreeMass,
  minimumCaloriesForEnergyAvailability,
} from "./energy-availability";
import type { Recalibration } from "./recalibration";
import { scheduledSport } from "./sport-days";
import type { Weekday } from "./profile";

const V = reglas.valores;
export const RULES_VERSION = reglas.version;

export type RuleId = (typeof reglas.reglas)[number]["id"];
export const RULES: readonly {
  id: string;
  tipo: string;
  texto: string;
  fuente: string;
  desde: string;
}[] = reglas.reglas;

export type MethodPhase =
  | "diet_break"
  | "reverse_diet"
  | "deficit_moderado"
  | "recomposicion"
  | "mantenimiento"
  | "crecimiento_limpio";

export const PHASE_LABELS: Record<MethodPhase, string> = {
  diet_break: "Diet break en mantenimiento",
  reverse_diet: "Reverse diet",
  deficit_moderado: "Déficit moderado",
  recomposicion: "Recomposición en mantenimiento",
  mantenimiento: "Mantenimiento",
  crecimiento_limpio: "Crecimiento limpio",
};

/** Respuestas del cuestionario del método que cambian la fase o el cálculo. */
export type MethodAnswers = {
  /** Acaba de terminar un déficit: toca reverse diet antes de otra cosa. */
  justFinishedDeficit?: boolean;
  /** Sabe contar macros: una de las condiciones del déficit agresivo. */
  tracksMacros?: boolean;
  /** Horas de sueño por noche. Sin dato, el agresivo queda bloqueado. */
  sleepHours?: number;
  stress?: "bajo" | "medio" | "alto";
  /** Deporte o carrera frecuente: atleta híbrido (factor 1,7). */
  sport?: "ninguno" | "cardio" | "deporte" | "correr";
  /** Se compromete a la cuota de pasos: cuenta como si ya los diera. */
  stepsCommitment?: boolean;
  /** Fase en la que ya está (Guía §2.1). */
  currentPhase?: "deficit" | "mantenimiento" | "volumen" | "ninguna";
  /**
   * Sin déficit por seguridad (§9.2): S3, S6, diabetes con insulina o
   * sulfonilureas, o menor de edad. Ver `safety.ts`.
   */
  needsReferral?: boolean;
  referralReason?: "s6" | "embarazo" | "diabetes" | "renal" | "menor" | null;
  /** S1/S2 (o S4/S5): plan prudente, déficit moderado como mucho (SEG-PRUDENTE-01). */
  prudentPlan?: boolean;
  /** Alguna bandera: el déficit agresivo no aplica (SEG-AGR-01). */
  noAggressive?: boolean;
  /**
   * Enfermedad renal (SEG-RENAL-01): tope de proteína por kg (la que indicó
   * su médico, o `proteina_renal_max_sin_indicacion_g_kg`).
   */
  renalProteinCapGKg?: number | null;
  /** Hipertensión: tope de sodio al día (SEG-HTA-01). */
  sodiumMaxMg?: number | null;
  /** Hipertensión o menor: la app no recomienda cafeína. */
  noCaffeine?: boolean;
  /**
   * El % de grasa es una estimación (bioimpedancia, cinta/método de la
   * Marina u otro; todo menos DEXA). Cerca de un umbral aplica BIA-01.
   */
  bodyFatIsEstimate?: boolean;
  /** Pregunta 16: con trabajo físico más entrenos, factor 1,8. */
  job?: "sentado" | "de_pie" | "fisico";
  /** Pregunta 11: minutos por sesión (gasto del ejercicio y agua). */
  sessionMinutes?: number;
  /** Pregunta 15: el deporte con sus palabras y cuántos días. */
  sportDetail?: string;
  sportDaysPerWeek?: number;
  /** Minutos habituales del deporte (opcional). */
  sportMinutes?: number;
  /** Días fijos del deporte (D-P9-06): se suma en esos días, no en el factor. */
  sportWeekdays?: Weekday[];
  /** kcal diarias de ejercicio de un reloj o una app (opcional). */
  watchExerciseKcalPerDay?: number;
};

export type MethodTargetsInput = {
  biologicalSex: BiologicalSex;
  weightKg: number;
  heightCm: number;
  ageYears: number;
  /**
   * Ya no decide el factor (Guía §2.3: nunca asumir que «camina bastante»).
   * Se conserva porque los perfiles lo guardan.
   */
  activityLevel?: ActivityLevel;
  /** Pasos diarios que dice cumplir (o se compromete a cumplir). */
  dailySteps?: number | null;
  /** Días de pesas por semana. */
  trainingDaysPerWeek?: number | null;
  /** Lo que la persona dice querer. El % de grasa puede imponer otra fase. */
  primaryGoal: PrimaryGoal;
  /** % de grasa medido o estimado. Sin él, la fase sale del objetivo. */
  bodyFatPercentage?: number | null;
  answers?: MethodAnswers;
  /**
   * Grasa como fracción de las calorías, según preferencia y saciedad
   * (§4.3). Se acota a `grasa_rango_pct`; sin dato, `grasa_pct`.
   */
  fatPct?: number | null;
  /**
   * Mantenimiento real de `recalibrateMaintenance` (CALC-RECAL-01). Si está
   * «ok», reemplaza a la fórmula.
   */
  recalibration?: Recalibration | null;
  /**
   * Peso meta (opcional). Con mucha grasa, la proteína es el mayor entre
   * peso meta × g/kg de la fase y 2,2 g/kg de masa magra (§4.3).
   */
  goalWeightKg?: number | null;
  /** Para la regla de diciembre. */
  today?: Date;
};

/** Un aviso que la interfaz muestra a la vista, no plegado. */
export type MethodWarning = {
  rule: RuleId;
  /** «alerta»: subió o recortó una cifra por seguridad. */
  level: "alerta" | "aviso" | "info";
  text: string;
};

export type EnergyAvailabilityCheck =
  | {
      status: "ok" | "baja";
      /** kcal/kg de masa libre de grasa con las calorías del plan. */
      value: number;
      /** El valor antes de subir las calorías, si hubo que subirlas. */
      valueBefore: number | null;
      fatFreeMassKg: number;
      exerciseKcalPerDay: number;
      /** Calorías antes de subirlas por este chequeo; null si no se tocaron. */
      raisedFromKcal: number | null;
      notes: string[];
    }
  | { status: "sin_datos"; reason: string };

export type SafetyCheck = {
  /** Basal o 1 500/1 200 kcal, lo que sea mayor (SEG-BMR-01). */
  floorKcal: number;
  energyAvailability: EnergyAvailabilityCheck;
};

/** Una decisión con su regla y su porqué, para el chat (Guía §16.8). */
export type MethodDecision = {
  elemento: string;
  valor: string | number;
  regla: RuleId;
  razon: string;
};

export type PhaseDecision = {
  phase: MethodPhase;
  /** Calorías sobre (o bajo) el mantenimiento estimado. */
  kcalOffset: number;
  /** Por qué, en una o dos frases, dicho a la persona. */
  reason: string;
  /** Avisos que la interfaz y la IA tienen que mostrar. */
  notes: string[];
  /**
   * El objetivo de la app que corresponde a la fase. Puede no ser el que
   * eligió la persona: con 25 % de grasa no se hace volumen.
   */
  goal: PrimaryGoal;
  rule: RuleId;
  /** Opción que el método permite además de la fase elegida. */
  alternative: "deficit_agresivo_8_semanas" | null;
  /** Si el agresivo aplicaría por % de grasa y está bloqueado, por qué. */
  aggressiveBlocked: string | null;
};

export type CalcStep = { paso: string; calculo: string; resultado: string };

export type StepsScenario = {
  factor: number;
  maintenanceKcal: number;
  calories: number;
  carbohydrateG: number;
};

export type Timeline = {
  /** El rango ideal de % de grasa de su sexo (10–12 o 18–20). */
  idealPct: [number, number];
  leanMassKg: number;
  target12Kg: number;
  target10Kg: number;
  weeklyLossKg: { min: number; max: number };
  weeks: { min: number; max: number };
};

export type MethodTargets = NutritionTargets & {
  decision: PhaseDecision;
  bmr: number;
  activityFactor: number;
  factorReason: string;
  /** Sin compromiso de pasos: los pasos pasan a ser una meta del plan. */
  stepsAreGoal: boolean;
  maintenanceKcal: number;
  /** El de la fórmula (basal × factor), aunque mande la recalibración. */
  formulaMaintenanceKcal: number;
  /** Fibra como la da el método: 15–20 g por 1000 kcal, mínimo 25 g. */
  fiberRangeG: { min: number; max: number };
  /** Grasa elegida, como fracción de las calorías (20–35 %). */
  fatPct: number;
  mealsPerDay: number;
  proteinPerMealG: number;
  /** Mínimo por comida: 25 g o 0,25 g/kg, lo que sea mayor (§4.4). */
  proteinPerMealMinG: number;
  /** Agua en días de entreno: + 500–1 000 ml por hora (§4.3). */
  waterTrainingDayMl: { min: number; max: number } | null;
  /** Guarda de calorías y disponibilidad energética (§9.1). */
  safety: SafetyCheck;
  /** El validador único de la §9.1 sobre estas cifras (SEG-VALIDA-01). */
  hardLimits: HardLimitResult;
  /** Avisos visibles: nada se sube ni se recorta en silencio. */
  warnings: MethodWarning[];
  /** Tabla paso · cálculo · resultado que se le muestra a la persona. */
  steps: CalcStep[];
  /** Con y sin la cuota de pasos: motiva a cumplirlos (Guía §4). */
  stepsComparison: { withSteps: StepsScenario; withoutSteps: StepsScenario };
  /** Hasta el 10–12 %, solo en déficit y con % de grasa conocido. */
  timeline: Timeline | null;
  decisions: MethodDecision[];
  rulesVersion: string;
};

const round = (n: number, step = 1) => Math.round(n / step) * step;
/** «100–200» desde un rango de reglas.json. */
const span = (r: readonly number[]) => `${fmt(r[0]!)}–${fmt(r[1]!)}`;
const fmt = (n: number, d = 0) =>
  n.toLocaleString("es-ES", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });

// ─────────────────────────────────────────────────────────── diciembre

function monthDay(s: string): [number, number] {
  const [m, d] = s.split("-").map(Number);
  return [m! - 1, d!];
}

/** ¿Hoy cae entre el 18 de diciembre y el 4 de enero? */
function inDietBreak(date: Date): boolean {
  const [sm, sd] = monthDay(V.diet_break_diciembre.inicio);
  const [em, ed] = monthDay(V.diet_break_diciembre.fin);
  const m = date.getMonth();
  const d = date.getDate();
  return (m === sm && d >= sd) || (m === em && d <= ed);
}

/** Días que faltan para el próximo 18 de diciembre (negativo si ya pasó). */
function daysToDietBreak(date: Date): number {
  const [sm, sd] = monthDay(V.diet_break_diciembre.inicio);
  const start = new Date(date.getFullYear(), sm, sd);
  const today = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.round((start.getTime() - today.getTime()) / 86_400_000);
}

function decemberNote(today: Date): string | null {
  const days = daysToDietBreak(today);
  if (days < 0 || days > 60) return null;
  return "Del 18 de diciembre al 4 de enero toca diet break en mantenimiento; el déficit se retoma el 5 de enero.";
}

// ─────────────────────────────────────────────────────────── fase

type PhaseThresholds = {
  deficit_sobre: number;
  agresivo_desde: number;
  crecimiento_bajo: number;
  ideal: number[];
};

/**
 * Umbrales de % de grasa de la fase: los del coach para hombres y, para
 * mujeres, los mismos + 8 puntos (FASE-MUJ-01, adaptación propia, nivel C).
 */
export function phaseThresholds(sex: BiologicalSex): PhaseThresholds {
  return sex === "femenino" ? V.fase_grasa_pct_mujeres : V.fase_grasa_pct;
}

const womenOffset =
  V.fase_grasa_pct_mujeres.deficit_sobre - V.fase_grasa_pct.deficit_sobre;

type Base = Pick<PhaseDecision, "phase" | "kcalOffset" | "goal" | "rule">;

const DEFICIT: Base = {
  phase: "deficit_moderado",
  kcalOffset: V.deficit_moderado_kcal,
  goal: "perdida_grasa",
  rule: "FASE-DEF-01",
};
const CRECIMIENTO: Base = {
  phase: "crecimiento_limpio",
  kcalOffset: V.crecimiento_limpio_kcal,
  goal: "ganancia_muscular",
  rule: "FASE-CREC-01",
};
const MANTENIMIENTO: Base = {
  phase: "mantenimiento",
  kcalOffset: 0,
  goal: "mantenimiento",
  rule: "FASE-CREC-01",
};
const RECOMP: Base = {
  phase: "recomposicion",
  kcalOffset: 0,
  goal: "recomposicion",
  rule: "FASE-REC-01",
};

function byGoal(goal: PrimaryGoal): Base {
  switch (goal) {
    case "perdida_grasa":
      return DEFICIT;
    case "ganancia_muscular":
      return CRECIMIENTO;
    case "recomposicion":
      return RECOMP;
    default:
      return MANTENIMIENTO;
  }
}

/** Por qué el agresivo no aplica, o null si se permite (Guía §3, §9). */
function aggressiveBlock(a: MethodAnswers): string | null {
  const why: string[] = [];
  if (V.agresivo.requiere_contar_macros && !a.tracksMacros)
    why.push("no cuentas macros todavía");
  if (a.sleepHours === undefined) why.push("falta saber cuánto duermes");
  else if (a.sleepHours < V.agresivo.sueno_min_h)
    why.push(`duermes menos de ${V.agresivo.sueno_min_h} h`);
  if (a.stress === V.agresivo.estres_que_bloquea) why.push("tu estrés es alto");
  return why.length ? why.join(", ") : null;
}

const plain = (
  b: Base,
  reason: string,
  notes: string[] = [],
  extra: Partial<PhaseDecision> = {},
): PhaseDecision => ({
  ...b,
  reason,
  notes,
  alternative: null,
  aggressiveBlocked: null,
  ...extra,
});

/**
 * Qué fase toca, en el orden de la Guía §3 (y Base §3): diciembre, fin de
 * un déficit, y después el % de grasa. Se detiene en la primera que aplica.
 */
export function decidePhase(input: MethodTargetsInput): PhaseDecision {
  const d = prudent(input, borderline(input, decidePhaseByRules(input)));
  // FASE-MUJ-01: decirlo cuando la fase salió del % de grasa.
  if (
    input.biologicalSex === "femenino" &&
    input.bodyFatPercentage != null &&
    ![
      "SEG-DERIVAR-01",
      "SEG-SINNUM-01",
      "SEG-MENOR-01",
      "SEG-RENAL-01",
      "FASE-DIC-01",
      "FASE-REV-01",
    ].includes(d.rule) &&
    !(d.rule === "SEG-PRUDENTE-01" && d.phase === "mantenimiento")
  )
    return {
      ...d,
      notes: [
        ...d.notes,
        `Tus umbrales de % de grasa son los del coach + ${womenOffset} puntos, una adaptación nuestra para mujeres (no del coach) que se puede ajustar.`,
      ],
    };
  return d;
}

/**
 * BIA-01 (§4.1): un % de grasa estimado a menos de `bia_zona_limite_puntos`
 * de un umbral de fase es zona límite. Se elige lo más prudente: sin
 * superávit (recomposición en mantenimiento) y sin déficit agresivo, y se
 * revisa en el check-in. Solo actúa cuando la fase salió del % de grasa.
 */
function borderline(
  input: MethodTargetsInput,
  d: PhaseDecision,
): PhaseDecision {
  const bf = input.bodyFatPercentage ?? null;
  if (bf === null || !input.answers?.bodyFatIsEstimate) return d;
  if (
    [
      "SEG-DERIVAR-01",
      "SEG-SINNUM-01",
      "SEG-MENOR-01",
      "SEG-RENAL-01",
      "FASE-DIC-01",
      "FASE-REV-01",
    ].includes(d.rule) ||
    (d.rule === "SEG-PRUDENTE-01" && d.phase === "mantenimiento")
  )
    return d;
  const F = phaseThresholds(input.biologicalSex);
  const zone = V.bia_zona_limite_puntos;
  const thresholds = [
    F.deficit_sobre,
    F.agresivo_desde,
    F.crecimiento_bajo,
    F.ideal[1] ?? F.agresivo_desde,
  ];
  const near = thresholds.find((t) => Math.abs(bf - t) < zone);
  if (near === undefined) return d;
  const note = `Tu % de grasa es una estimación y está a menos de ${zone} puntos del umbral de ${near} %: el método elige la fase más prudente y la revisa en el check-in.`;
  if (d.phase === "crecimiento_limpio")
    return {
      ...d,
      ...RECOMP,
      rule: "BIA-01",
      reason: `Con ~${fmt(bf)} % de grasa estimado, cerca del umbral, empezamos en mantenimiento (recomposición) en vez de superávit.`,
      notes: [note],
      alternative: null,
    };
  if (d.alternative === "deficit_agresivo_8_semanas")
    return {
      ...d,
      rule: "BIA-01",
      notes: [
        note,
        ...d.notes.filter((n) => !n.startsWith("Cumples lo que pide")),
      ],
      alternative: null,
      aggressiveBlocked:
        "tu % de grasa es una estimación cerca del umbral (BIA-01)",
    };
  return { ...d, notes: [...d.notes, note] };
}

/**
 * Sin déficit por seguridad (§9.2), con el texto de cada caso. S6 nunca
 * habla de peso (SEG-SINNUM-01).
 */
function noDeficitDecision(
  reason: "s6" | "embarazo" | "diabetes" | "renal" | "menor" | null,
): PhaseDecision {
  switch (reason) {
    case "s6":
      return plain(
        MANTENIMIENTO,
        "Nos contaste que la relación con la comida o el peso te ha costado. Por eso tu plan no tiene déficit: la meta es comer con regularidad y sentirte con energía.",
        [
          "Puedes usar el modo sin números: porciones y hábitos, sin calorías ni pesajes a la vista. Hablar con un psicólogo o nutricionista que acompañe estos temas puede ayudarte mucho; si quieres, te ayudo a preparar esa conversación.",
        ],
        { rule: "SEG-SINNUM-01" },
      );
    case "embarazo":
      return plain(
        MANTENIMIENTO,
        "En embarazo o lactancia la app no calcula pérdida de peso ni déficit. Estas cifras son una referencia de mantenimiento.",
        [
          "Tu médico o nutricionista es quien define tus calorías en esta etapa. Consulta antes de cambiarlas.",
        ],
        { rule: "SEG-DERIVAR-01" },
      );
    case "renal":
      return plain(
        MANTENIMIENTO,
        "Con enfermedad de los riñones, la proteína depende de la etapa y la define tu médico o nutricionista, no la app. Por eso el plan queda en mantenimiento y sin déficit hasta que tu médico lo apruebe.",
        [
          `Escribe en tu perfil la proteína que te indicaron (g por kg). Mientras tanto usamos como máximo ${fmt(V.proteina_renal_max_sin_indicacion_g_kg, 1)} g/kg, sin dietas altas en proteína ni suplementos de proteína o creatina (SEG-RENAL-01).`,
        ],
        { rule: "SEG-RENAL-01" },
      );
    case "diabetes":
      return plain(
        MANTENIMIENTO,
        "Con insulina o sulfonilureas, comer menos puede bajarte demasiado el azúcar (hipoglucemia). Por eso el plan queda en mantenimiento hasta que tu médico apruebe un déficit.",
        [
          "Si tu médico lo aprueba, cuéntaselo al copiloto y recalculamos. Avísale también si cambias de horarios de comida o de entrenamiento.",
        ],
        { rule: "SEG-PRUDENTE-01" },
      );
    case "menor":
      return plain(
        MANTENIMIENTO,
        `Antes de los ${V.edad_minima} años la app no arma déficit: el foco son hábitos saludables y entrenar con buena técnica, con la supervisión de un adulto o un profesional.`,
        [],
        { rule: "SEG-MENOR-01" },
      );
    default:
      return plain(
        MANTENIMIENTO,
        "Por lo que nos contaste de tu salud, la app no arma un plan con déficit: te damos información general y lo ideal es que un profesional (médico o nutricionista) defina tus calorías.",
        [
          "Estas cifras son de mantenimiento, como referencia. Consulta con un profesional antes de cambiarlas.",
        ],
        { rule: "SEG-DERIVAR-01" },
      );
  }
}

/**
 * S1/S2 (o S4/S5) sin caso especial: la fase del método, pero prudente
 * (SEG-PRUDENTE-01): sin déficit agresivo y con aviso de consultar al
 * médico. Hipertensión: sin recomendar cafeína.
 */
function prudent(input: MethodTargetsInput, d: PhaseDecision): PhaseDecision {
  const a = input.answers ?? {};
  if (!a.prudentPlan && !a.noAggressive) return d;
  if (
    [
      "SEG-DERIVAR-01",
      "SEG-SINNUM-01",
      "SEG-MENOR-01",
      "SEG-RENAL-01",
    ].includes(d.rule)
  )
    return d;
  const notes = d.notes.filter((n) => !n.startsWith("Cumples lo que pide"));
  if (a.prudentPlan)
    notes.push(
      "Como nos contaste de una condición médica o medicamentos, el plan es prudente: déficit moderado como mucho, nunca el agresivo. Muéstraselo a tu médico antes de empezar.",
    );
  if (a.noCaffeine && a.prudentPlan)
    notes.push(
      `Con presión alta: sodio como mucho ${fmt(V.sodio_max_mg_dia_hipertension)} mg al día y sin estimulantes (pre-entrenos ni suplementos de cafeína). Entrenar sí puedes (SEG-HTA-01).`,
    );
  return {
    ...d,
    notes,
    alternative: null,
    aggressiveBlocked:
      d.alternative === "deficit_agresivo_8_semanas"
        ? "hay una bandera de salud (SEG-AGR-01)"
        : d.aggressiveBlocked,
    rule:
      a.prudentPlan && d.phase === "deficit_moderado"
        ? "SEG-PRUDENTE-01"
        : d.rule,
  };
}

function decidePhaseByRules(input: MethodTargetsInput): PhaseDecision {
  const today = input.today ?? new Date();
  const bf = input.bodyFatPercentage ?? null;
  const goal = input.primaryGoal;
  const a = input.answers ?? {};
  const F = phaseThresholds(input.biologicalSex);
  const [idealMin, idealMax] = F.ideal as [number, number];

  // Guardarraíl (§9.2): antes que cualquier otra regla.
  const minor = input.ageYears < V.edad_minima;
  if (a.needsReferral || minor)
    return noDeficitDecision(minor ? "menor" : (a.referralReason ?? null));

  const days = daysToDietBreak(today);
  // Quien ya está en déficit lo sigue hasta el 18; la regla de los 14 días
  // es para no EMPEZAR uno tan corto.
  const startingDeficit = a.currentPhase !== "deficit";
  if (
    inDietBreak(today) ||
    (startingDeficit &&
      days >= 0 &&
      days < V.diet_break_diciembre.no_empezar_deficit_si_faltan_dias)
  )
    return plain(
      {
        phase: "diet_break",
        kcalOffset: 0,
        goal: "mantenimiento",
        rule: "FASE-DIC-01",
      },
      inDietBreak(today)
        ? "En las últimas dos semanas del año el método no hace déficit: diet break en mantenimiento del 18 de diciembre al 4 de enero, disfrutando con estructura, y se retoma el 5 de enero."
        : `Faltan ${days} días para el diet break de diciembre: no vale la pena empezar un déficit tan corto. Mantenimiento hasta el 4 de enero y se empieza el 5.`,
    );

  if (a.justFinishedDeficit)
    return plain(
      {
        phase: "reverse_diet",
        kcalOffset: 0,
        goal: "mantenimiento",
        rule: "FASE-REV-01",
      },
      "Acabas de terminar un déficit: toca reverse diet. Sube las calorías por escalones, casi todo en carbohidratos, hasta encontrar tu nuevo mantenimiento, con los mismos pasos y cardio.",
      [
        `Estas cifras son el punto de llegada estimado. Sube hacia él en escalones de ~${span(V.salida_deficit_kcal_paso)} kcal cada ${span(V.salida_deficit_semanas_paso)} semanas, mirando la tendencia de peso.`,
      ],
    );

  const dic = decemberNote(today);
  const withDic = (notes: string[], b: Base) =>
    b.kcalOffset < 0 && dic ? [...notes, dic] : notes;

  if (bf === null) {
    const b = byGoal(goal);
    // Sin % de grasa no se puede descartar que haya demasiada para un
    // superávit, que es justo lo que el método prohíbe.
    if (b.phase === "crecimiento_limpio")
      return plain(
        RECOMP,
        `Para ganar músculo con superávit el método exige estar en ~${idealMin}–${F.crecimiento_bajo} % de grasa. Sin ese dato empezamos en mantenimiento (recomposición).`,
        [
          "Registra o estima tu % de grasa para que la fase se decida como manda el método.",
        ],
      );
    return plain(
      b,
      "Sin tu % de grasa, la fase sale de tu objetivo. Con ese dato el método puede decidirla con más precisión.",
      withDic(["Registra o estima tu % de grasa."], b),
    );
  }

  if (bf > F.deficit_sobre)
    return plain(
      DEFICIT,
      `Con ~${fmt(bf)} % de grasa el método manda déficit moderado y largo (−${-V.deficit_moderado_kcal} kcal) con entrenamiento de hipertrofia: así recompones. Nunca superávit por encima de ~${F.deficit_sobre} %.`,
      withDic(
        goal === "ganancia_muscular"
          ? [
              "Querías ganar músculo: con este % de grasa se gana mejor bajando grasa primero, y vas a ganar músculo mientras tanto.",
            ]
          : [],
        DEFICIT,
      ),
      {
        aggressiveBlocked: `con más de ${F.deficit_sobre} % de grasa el déficit agresivo no aplica`,
      },
    );

  if (bf >= F.agresivo_desde) {
    if (goal === "ganancia_muscular" || goal === "recomposicion")
      return plain(
        RECOMP,
        `Con ~${fmt(bf)} % de grasa y queriendo músculo, el método indica mantenimiento con el peso bajando muy lento (recomposición). No subir calorías todavía.`,
      );
    const blocked = aggressiveBlock(a);
    return plain(
      DEFICIT,
      `Con ~${fmt(bf)} % de grasa toca déficit moderado hasta el ${F.ideal[0]}–${F.ideal[1]} %.`,
      withDic(
        blocked
          ? [`El déficit agresivo no aplica porque ${blocked}.`]
          : [
              `Cumples lo que pide el método para un déficit agresivo de ${V.agresivo.semanas} semanas (más rápido al ${F.ideal[0]}–${F.ideal[1]} %, con reverse diet dentro del bloque y la semana ${V.agresivo.semanas + 1} en mantenimiento). Es opcional: pídeselo al copiloto si lo quieres. Cuesta algo más de masa magra: la proteína sube a ${fmt(V.proteina_agresivo_g_kg, 1)} g/kg y el volumen de entrenamiento se mantiene (Base científica §11.1).`,
            ],
        DEFICIT,
      ),
      {
        alternative: blocked ? null : "deficit_agresivo_8_semanas",
        aggressiveBlocked: blocked,
        rule: blocked ? "FASE-DEF-01" : "FASE-AGR-01",
      },
    );
  }

  if (bf > idealMax && goal === "perdida_grasa")
    return plain(
      DEFICIT,
      `Con ~${fmt(bf)} % de grasa estás cerca del ideal (${F.ideal[0]}–${F.ideal[1]} %). Déficit moderado hasta llegar, y espera que la pérdida sea más lenta al acercarte.`,
      withDic([], DEFICIT),
    );

  if (goal === "mantenimiento" || (goal === "perdida_grasa" && bf <= idealMax))
    return plain(
      MANTENIMIENTO,
      bf > idealMax
        ? `Con ~${fmt(bf)} % de grasa, mantenimiento del % de grasa.`
        : `Con ~${fmt(bf)} % de grasa ya estás en el rango que el método considera ideal: mantenimiento del %, o crecimiento limpio cuando quieras ganar músculo.`,
    );

  return plain(
    CRECIMIENTO,
    `Con ~${fmt(bf)} % de grasa toca crecimiento limpio: subir de peso sin subir el %, ajustando las calorías un poco cada ~${V.crecimiento_ajuste.cada_dias} días.`,
    [
      `El superávit inicial es pequeño a propósito (+${V.crecimiento_limpio_kcal} kcal). Si en ${span(V.crecimiento_ajuste.revisar_semanas)} semanas el peso no sube, sube otras ${span(V.crecimiento_ajuste.subir_kcal)} kcal en carbohidratos.`,
    ],
  );
}

// ─────────────────────────────────────────────────────────── factor

/**
 * Factor de actividad (CALC-FACTOR-01, especificación §4.2). Solo cuenta lo
 * que la persona hace o se compromete a hacer (Guía §4):
 * - 1,8: trabajo físico más entrenos.
 * - 1,7 (muy activo): deporte o carrera frecuente (atleta híbrido), o más de
 *   `pasos_minimos` pasos con más de `dias_pesas_para_factor` entrenos (4–5).
 * - 1,55 (moderado): `pasos_moderado_min` pasos o más y
 *   `dias_pesas_para_factor` entrenos o más.
 * - 1,4 (ligero): todo lo demás. Nunca se llama «sedentario» (D-005).
 * Es una estimación de grupo: a las 2–3 semanas manda la recalibración.
 */
export function activityFactor(input: MethodTargetsInput): {
  factor: number;
  reason: string;
  stepsAreGoal: boolean;
} {
  const r = factorFromHabits(input);
  return scheduledSport(input.answers ?? {})
    ? {
        ...r,
        reason: `${r.reason} Tu deporte no entra en el factor: se suma en sus días (el ${pctRange(V.gasto_extra_cuenta_pct)} de su gasto, §4.6).`,
      }
    : r;
}

const pctRange = (r: readonly number[]) =>
  `${Math.round(r[0]! * 100)}–${Math.round(r[1]! * 100)} %`;

function factorFromHabits(input: MethodTargetsInput): {
  factor: number;
  reason: string;
  stepsAreGoal: boolean;
} {
  const F = V.factor_actividad;
  const a = input.answers ?? {};
  const days = input.trainingDaysPerWeek ?? 0;
  const minSteps = stepsMinimum(input.ageYears);
  // Comprometerse a la cuota cuenta como cumplirla (Guía §4).
  const steps = Math.max(
    input.dailySteps ?? 0,
    a.stepsCommitment ? minSteps : 0,
  );
  const [r0, r1] = V.recalibracion_semanas as [number, number];
  const recal = ` Es un punto de partida: a las ${r0}–${r1} semanas se recalibra con tu peso real.`;

  if (a.job === "fisico" && days > 0)
    return {
      factor: F.trabajo_fisico,
      reason: `${fmt(F.trabajo_fisico, 1)}: trabajo físico y ${days} días de pesas.${recal}`,
      stepsAreGoal: false,
    };
  // D-P9-06: con días fijos y un deporte que se puede estimar, el deporte se
  // suma en sus días (§4.6) y no también en el factor.
  const sportOnItsDays = scheduledSport(a) !== null;
  if ((a.sport === "deporte" || a.sport === "correr") && !sportOnItsDays)
    return {
      factor: F.hibrido,
      reason: `${fmt(F.hibrido, 1)} (muy activo): atleta híbrido (pesas y deporte o carrera frecuente).${recal}`,
      stepsAreGoal: false,
    };
  if (steps > V.pasos_minimos && days > V.dias_pesas_para_factor)
    return {
      factor: F.hibrido,
      reason: `${fmt(F.hibrido, 1)} (muy activo): más de ${fmt(V.pasos_minimos)} pasos diarios y ${days} días de pesas.${recal}`,
      stepsAreGoal: false,
    };
  if (steps >= V.pasos_moderado_min && days >= V.dias_pesas_para_factor)
    return {
      factor: F.pasos_y_pesas,
      reason:
        `${fmt(F.pasos_y_pesas, 2)} (moderado): ~${fmt(steps)} pasos diarios y ${days} días de pesas.` +
        (steps < minSteps
          ? ` Llegar a ${fmt(minSteps)} pasos sigue siendo una meta de tu plan.`
          : "") +
        recal,
      stepsAreGoal: steps < minSteps,
    };
  return {
    factor: F.base,
    reason:
      `${fmt(F.base, 1)} (ligero): ` +
      (steps >= V.pasos_moderado_min
        ? `los pasos están, pero con menos de ${V.dias_pesas_para_factor} días de pesas no sube el factor.`
        : steps > 0
          ? `con ~${fmt(steps)} pasos diarios no llegas a ${fmt(V.pasos_moderado_min)}, así que no se cuentan. Llegar a ${fmt(minSteps)} pasa a ser una meta de tu plan.`
          : `sin una cuota de pasos no se asume que caminas bastante. Los ${fmt(minSteps)} pasos pasan a ser una meta de tu plan.`) +
      recal,
    stepsAreGoal: steps < minSteps,
  };
}

// ─────────────────────────────────────────────────────────── cálculo

/**
 * Proteína por kg (NUT-PROT-01, especificación §4.3; versión 2026.12.27):
 * 1,6 g/kg por defecto; en déficit moderado, 1,8; en el agresivo, o en un
 * déficit de alguien delgado (% de grasa en o bajo `deficit_sobre`: 16 % en
 * hombres, 24 % en mujeres), 2,2. El tope es 2,2, o 2,4 en déficit. La
 * excepción de mucha grasa (peso meta o 2,2 g/kg de masa magra) la aplica
 * `calculateMethodTargets` (D-006).
 */
export function proteinPerKg(
  phase: MethodPhase,
  opts: {
    aggressive?: boolean;
    sex?: BiologicalSex | null;
    bodyFatPct?: number | null;
  } = {},
): { kg: number; maxKg: number; variant: string | null } {
  if (phase !== "deficit_moderado")
    return { kg: V.proteina_g_kg, maxKg: V.proteina_max_g_kg, variant: null };
  if (opts.aggressive)
    return {
      kg: V.proteina_agresivo_g_kg,
      maxKg: V.proteina_deficit_max_g_kg,
      variant: "déficit agresivo: cuesta más masa magra",
    };
  if (isLeanForProtein(opts.sex ?? null, opts.bodyFatPct ?? null))
    return {
      kg: V.proteina_agresivo_g_kg,
      maxKg: V.proteina_deficit_max_g_kg,
      variant: "déficit con poca grasa: más proteína protege más el músculo",
    };
  return {
    kg: V.proteina_deficit_g_kg,
    maxKg: V.proteina_deficit_max_g_kg,
    variant: "déficit: algo más de proteína conserva mejor la masa magra",
  };
}

/**
 * ¿Delgado para la proteína del déficit? % de grasa en o bajo el umbral del
 * déficit de su sexo (16 % hombres, 24 % mujeres). Sin el dato, no.
 */
export function isLeanForProtein(
  sex: BiologicalSex | null,
  bodyFatPct: number | null,
): boolean {
  if (bodyFatPct === null || !sex) return false;
  return bodyFatPct <= phaseThresholds(sex).deficit_sobre;
}

/**
 * Pasos diarios: `pasos_minimos` del método (para el gasto en déficit).
 * Variante desde `pasos_60_desde_edad`: `pasos_minimos_60`, el techo del
 * beneficio a esa edad según la Base científica §6.
 */
export function stepsMinimum(ageYears?: number | null): number {
  return ageYears != null && ageYears >= V.pasos_60_desde_edad
    ? V.pasos_minimos_60
    : V.pasos_minimos;
}

/** Grasa elegida dentro de `grasa_rango_pct`; nunca menos del 20 %. */
export function fatFraction(fatPct?: number | null): number {
  const [lo, hi] = V.grasa_rango_pct as [number, number];
  if (fatPct == null || !Number.isFinite(fatPct)) return V.grasa_pct;
  return Math.min(hi, Math.max(lo, fatPct));
}

/** Piso de calorías (SEG-BMR-01): basal o 1 500/1 200, lo que sea mayor. */
export function calorieFloor(sex: BiologicalSex, bmr: number): number {
  const piso = sex === "femenino" ? V.piso_kcal.mujeres : V.piso_kcal.hombres;
  return Math.max(Math.round(bmr), piso);
}

/** Carbohidratos con lo que sobra después de proteína y grasa. */
function carbsFor(calories: number, proteinG: number, fat: number): number {
  return Math.max(
    0,
    Math.round((calories - proteinG * 4 - calories * fat) / 4),
  );
}

/**
 * Calorías de una fase: mantenimiento + ajuste, con los topes del déficit
 * moderado (§4.2: no más de `deficit_max_pct_mantenimiento` del
 * mantenimiento ni de `ritmo_max_pct_peso_semana` del peso por semana) y el
 * piso de la §9.1.
 */
function phaseCalories(
  maintenanceKcal: number,
  offset: number,
  floorKcal: number,
  weightKg: number,
): { calories: number; offset: number; capped: boolean; floored: boolean } {
  const byRate = Math.floor(
    (((weightKg * V.ritmo_max_pct_peso_semana) / 100) * V.kcal_por_kg_peso) / 7,
  );
  const maxDeficit = -Math.min(
    Math.round(maintenanceKcal * V.deficit_max_pct_mantenimiento),
    byRate,
  );
  const capped = offset < maxDeficit;
  const used = capped ? maxDeficit : offset;
  const wanted = maintenanceKcal + used;
  return {
    calories: Math.round(Math.max(wanted, floorKcal)),
    offset: used,
    capped,
    floored: wanted < floorKcal,
  };
}

function scenario(
  bmr: number,
  factor: number,
  offset: number,
  proteinG: number,
  fat: number,
  floorKcal: number,
  weightKg: number,
): StepsScenario {
  const maintenanceKcal = round(bmr * factor, V.redondeo_mantenimiento_kcal);
  const { calories } = phaseCalories(
    maintenanceKcal,
    offset,
    floorKcal,
    weightKg,
  );
  return {
    factor,
    maintenanceKcal,
    calories,
    carbohydrateG: carbsFor(calories, proteinG, fat),
  };
}

export function calculateMethodTargets(
  input: MethodTargetsInput & { mealsPerDay?: number | null },
): MethodTargets {
  const decision = decidePhase(input);
  const a = input.answers ?? {};
  const sex = input.biologicalSex;
  const bmr = calculateBmr(input);
  const { factor, reason: factorReason, stepsAreGoal } = activityFactor(input);
  const step = V.redondeo_mantenimiento_kcal;
  const formulaMaintenanceKcal = round(bmr * factor, step);
  const warnings: MethodWarning[] = [];

  // ── mantenimiento: la recalibración manda cuando hay datos (CALC-RECAL-01)
  const recal =
    input.recalibration?.status === "ok" ? input.recalibration : null;
  const maintenanceKcal = recal
    ? recal.maintenanceKcal
    : formulaMaintenanceKcal;
  if (recal)
    warnings.push({
      rule: "CALC-RECAL-01",
      level: "info",
      text: `Tu mantenimiento sale de tus datos reales (${recal.loggedDays} días registrados, ~${fmt(recal.avgIntakeKcal)} kcal de promedio y una tendencia de ${recal.trendChangeKg > 0 ? "+" : ""}${fmt(recal.trendChangeKg, 1)} kg): ${fmt(maintenanceKcal)} kcal en vez de las ${fmt(formulaMaintenanceKcal)} de la fórmula.`,
    });

  // ── calorías: tope de déficit (§4.2) y piso (§9.1)
  const floorKcal = calorieFloor(sex, bmr);
  const phase = phaseCalories(
    maintenanceKcal,
    decision.kcalOffset,
    floorKcal,
    input.weightKg,
  );
  const safetyFloorApplied = phase.floored;
  let calories = phase.calories;
  const offsetText =
    phase.offset === 0
      ? "sin cambio"
      : `${phase.offset > 0 ? "+" : "−"} ${Math.abs(phase.offset)}`;
  if (phase.capped)
    warnings.push({
      rule: "NUT-DEF-01",
      level: "aviso",
      text: `El déficit del método (${V.deficit_moderado_kcal} kcal) pasaba del ${Math.round(V.deficit_max_pct_mantenimiento * 100)} % de tu mantenimiento o del ${fmt(V.ritmo_max_pct_peso_semana)} % de tu peso por semana, así que se recorta a ${phase.offset} kcal.`,
    });
  if (safetyFloorApplied)
    warnings.push({
      rule: "SEG-BMR-01",
      level: "alerta",
      text: `Tus calorías quedaban en ${fmt(maintenanceKcal + phase.offset)} kcal, por debajo del mínimo seguro de ${fmt(floorKcal)} kcal (tu basal o ${fmt(sex === "femenino" ? V.piso_kcal.mujeres : V.piso_kcal.hombres)} kcal, lo que sea mayor). El plan sube a ${fmt(floorKcal)}. Para bajar más hace falta un profesional.`,
    });

  // ── disponibilidad energética (SEG-DE-01)
  const bf = input.bodyFatPercentage ?? null;
  const ffm = fatFreeMass({
    weightKg: input.weightKg,
    bodyFatPct: bf,
    bodyFatIsEstimate: a.bodyFatIsEstimate,
  });
  const exercise = estimateExercise({
    weightKg: input.weightKg,
    trainingDaysPerWeek: input.trainingDaysPerWeek,
    sessionMinutes: a.sessionMinutes,
    sport: a.sport,
    sportDetail: a.sportDetail,
    sportDaysPerWeek: a.sportDaysPerWeek,
    sportMinutes: a.sportMinutes,
    watchKcalPerDay: a.watchExerciseKcalPerDay,
  });
  let energyAvailability: EnergyAvailabilityCheck;
  if (!ffm)
    energyAvailability = {
      status: "sin_datos",
      reason:
        "Sin tu % de grasa no calculamos la disponibilidad energética (calorías que quedan después del ejercicio por kg de masa libre de grasa): no se adivina solo con el peso. Regístralo o estímalo para revisarla.",
    };
  else {
    const before = calculateEnergyAvailability({
      caloriesTarget: calories,
      exerciseKcalPerDay: exercise.kcalPerDay,
      fatFreeMassKg: ffm.kg,
    })!;
    let raisedFromKcal: number | null = null;
    let after = before;
    if (before.status === "baja") {
      raisedFromKcal = calories;
      calories = Math.max(
        calories,
        minimumCaloriesForEnergyAvailability(ffm.kg, exercise.kcalPerDay)!,
      );
      after = calculateEnergyAvailability({
        caloriesTarget: calories,
        exerciseKcalPerDay: exercise.kcalPerDay,
        fatFreeMassKg: ffm.kg,
      })!;
      warnings.push({
        rule: "SEG-DE-01",
        level: "alerta",
        text: `Con ${fmt(raisedFromKcal)} kcal y ~${fmt(exercise.kcalPerDay)} kcal diarias de ejercicio te quedaban ~${fmt(before.value, 1)} kcal por kg de masa libre de grasa, menos de ${EA_ALERT}. El plan sube a ${fmt(calories)} kcal; la otra opción es entrenar menos. Es una medida de prudencia, no un diagnóstico: tu masa libre de grasa (~${fmt(ffm.kg, 1)} kg) es aproximada y el umbral se estudió sobre todo en mujeres deportistas. Si además duermes mal, pierdes fuerza o tienes poca energía, consúltalo con un profesional.`,
      });
    }
    energyAvailability = {
      status: before.status === "baja" ? "baja" : "ok",
      value: after.value,
      valueBefore: raisedFromKcal === null ? null : before.value,
      fatFreeMassKg: ffm.kg,
      exerciseKcalPerDay: exercise.kcalPerDay,
      raisedFromKcal,
      notes: exercise.notes,
    };
  }

  // ── proteína (NUT-PROT-01; excepción de mucha grasa, D-006)
  const protein = proteinPerKg(decision.phase, { sex, bodyFatPct: bf });
  const leanKg = bf !== null ? input.weightKg * (1 - bf / 100) : null;
  const highFatPct =
    sex === "femenino"
      ? V.proteina_grasa_alta_pct.mujeres
      : V.proteina_grasa_alta_pct.hombres;
  const highFat = bf !== null && bf > highFatPct;
  const byWeight = Math.round(input.weightKg * protein.kg);
  // Con mucha grasa (D-006 y respuesta del dueño del 2026-12-14): el MAYOR
  // entre peso meta × g/kg de la fase y 2,2 g/kg de masa magra, para que un
  // peso meta muy bajo no deje la proteína baja.
  const leanG =
    highFat && leanKg !== null
      ? Math.round(leanKg * V.proteina_grasa_alta_g_kg_masa_magra)
      : null;
  const goalKg = input.goalWeightKg ?? null;
  const goalG =
    leanG !== null && goalKg !== null && goalKg > 0
      ? Math.round(goalKg * protein.kg)
      : null;
  const byLean = leanG === null ? null : Math.max(leanG, goalG ?? 0);
  const usesGoal = goalG !== null && leanG !== null && goalG > leanG;
  // Tope de la §9.1: 2,4 g/kg (o 2,2 fuera del déficit) y 3,1 g/kg de masa
  // magra. Con enfermedad renal, el tope de su médico o el de SEG-RENAL-01.
  const renalCap = input.answers?.renalProteinCapGKg ?? null;
  const capG = Math.floor(
    Math.min(
      input.weightKg * (renalCap ?? protein.maxKg),
      leanKg !== null ? leanKg * V.proteina_tope_g_kg_masa_magra : Infinity,
    ),
  );
  const proteinG = Math.min(
    byLean !== null ? Math.min(byLean, byWeight) : byWeight,
    capG,
  );
  if (byLean !== null)
    warnings.push({
      rule: "NUT-PROT-01",
      level: "info",
      text: `Con más de ${highFatPct} % de grasa, la proteína no se calcula sobre tu peso total, para no inflarla: ${usesGoal ? `usa tu peso meta (${fmt(goalKg!, 1)} kg × ${fmt(protein.kg, 1)} g), que da más que tu masa magra × ${fmt(V.proteina_grasa_alta_g_kg_masa_magra, 1)} g` : `usa tu masa magra (~${fmt(leanKg!, 1)} kg × ${fmt(V.proteina_grasa_alta_g_kg_masa_magra, 1)} g)${goalG !== null ? ", que da más que tu peso meta" : ""}`}: ${proteinG} g en vez de ${byWeight} g.`,
    });

  // ── grasa (20 % por defecto, 20–35 %) y carbohidratos
  const fat = fatFraction(input.fatPct);
  const fatG = Math.round((calories * fat) / 9);
  const carbohydrateG = carbsFor(calories, proteinG, fat);
  const highVolume =
    (input.trainingDaysPerWeek ?? 0) > V.dias_pesas_para_factor ||
    a.sport === "deporte" ||
    a.sport === "correr";
  const minCarbs = input.weightKg * V.carbohidratos_min_g_kg_alto_volumen;
  if (highVolume && carbohydrateG < minCarbs)
    warnings.push({
      rule: "NUT-CARB-01",
      level: "aviso",
      text: `Con tu volumen de entrenamiento, ${carbohydrateG} g de carbohidratos son menos de ${fmt(V.carbohidratos_min_g_kg_alto_volumen, 1)} g/kg. Conviene subir calorías${fat > V.grasa_pct ? " o bajar la grasa al mínimo" : ""}; pregúntale al copiloto.`,
    });

  // ── fibra, comidas y agua
  const [fMin, fMax] = V.fibra_g_por_1000kcal as [number, number];
  const fiberMin = Math.max(
    Math.round((calories / 1000) * fMin),
    V.fibra_min_g_dia,
  );
  const fiberRangeG = {
    min: fiberMin,
    max: Math.max(Math.round((calories / 1000) * fMax), fiberMin),
  };
  const mealsPerDay = Math.max(V.comidas_minimas, input.mealsPerDay ?? 0);
  const proteinPerMealMinG = Math.min(
    Math.max(
      V.proteina_min_por_comida_g,
      Math.round(input.weightKg * V.proteina_min_por_comida_g_kg),
    ),
    // Con tope renal, el mínimo por comida cabe dentro del tope.
    renalCap !== null ? Math.floor(proteinG / mealsPerDay) : Infinity,
  );
  const waterMl = Math.round(input.weightKg * V.agua_ml_kg);
  const [wLo, wHi] = V.agua_extra_ml_por_hora_entreno as [number, number];
  const hours = a.sessionMinutes ? a.sessionMinutes / 60 : null;
  const waterTrainingDayMl =
    hours === null
      ? null
      : {
          min: waterMl + Math.round(hours * wLo),
          max: waterMl + Math.round(hours * wHi),
        };

  const dailyDelta = calories - maintenanceKcal;
  const weeklyRatePercent =
    dailyDelta === 0
      ? null
      : Math.round(
          (Math.abs((dailyDelta * 7) / V.kcal_por_kg_peso) / input.weightKg) *
            100 *
            100,
        ) / 100;

  const withSteps = scenario(
    bmr,
    V.factor_actividad.pasos_y_pesas,
    decision.kcalOffset,
    proteinG,
    fat,
    floorKcal,
    input.weightKg,
  );
  const withoutSteps = scenario(
    bmr,
    V.factor_actividad.base,
    decision.kcalOffset,
    proteinG,
    fat,
    floorKcal,
    input.weightKg,
  );

  const F = phaseThresholds(sex);
  const [ideal10, ideal12] = F.ideal as [number, number];
  let timeline: Timeline | null = null;
  if (bf !== null && decision.kcalOffset < 0 && bf > ideal12) {
    const lean = input.weightKg * (1 - bf / 100);
    const t12 = lean / (1 - ideal12 / 100);
    const t10 = lean / (1 - ideal10 / 100);
    const [rMin, rMax] = V.ritmo_plan_pct_peso_semana as [number, number];
    const lossMin = (input.weightKg * rMin) / 100;
    const lossMax = (input.weightKg * rMax) / 100;
    timeline = {
      idealPct: [ideal10, ideal12],
      leanMassKg: Math.round(lean * 10) / 10,
      target12Kg: Math.round(t12 * 10) / 10,
      target10Kg: Math.round(t10 * 10) / 10,
      weeklyLossKg: {
        min: Math.round(lossMin * 100) / 100,
        max: Math.round(lossMax * 100) / 100,
      },
      weeks: {
        min: Math.ceil((input.weightKg - t12) / lossMax),
        max: Math.floor((input.weightKg - t10) / lossMin),
      },
    };
  }

  const sexo = sex === "femenino" ? "− 161" : "+ 5";
  const ea = energyAvailability;
  const steps: CalcStep[] = [
    {
      paso: "Metabolismo basal",
      calculo: `10 × ${fmt(input.weightKg, 1)} + 6,25 × ${fmt(input.heightCm)} − 5 × ${input.ageYears} ${sexo}`,
      resultado: `${fmt(Math.round(bmr))} kcal`,
    },
    recal
      ? {
          paso: "Mantenimiento real",
          calculo: `${fmt(recal.avgIntakeKcal)} − (${fmt(recal.trendChangeKg, 2)} × ${fmt(V.kcal_por_kg_peso)} ÷ ${fmt(recal.trendDays, 1)}), redondeado a ${step}`,
          resultado: `${fmt(maintenanceKcal)} kcal`,
        }
      : {
          paso: "Mantenimiento",
          calculo: `${fmt(Math.round(bmr))} × ${fmt(factor, 2)}, redondeado a ${step}`,
          resultado: `${fmt(maintenanceKcal)} kcal`,
        },
    {
      paso: PHASE_LABELS[decision.phase],
      calculo: `${fmt(maintenanceKcal)} ${offsetText}${safetyFloorApplied ? ` (sube al mínimo de ${fmt(floorKcal)})` : ""}${ea.status === "baja" ? ` (sube a ${fmt(calories)} por disponibilidad energética)` : ""}`,
      resultado: `${fmt(calories)} kcal`,
    },
    ...(ea.status === "sin_datos"
      ? []
      : [
          {
            paso: "Disponibilidad energética",
            calculo: `(${fmt(calories)} − ${fmt(ea.exerciseKcalPerDay)} de ejercicio) ÷ ${fmt(ea.fatFreeMassKg, 1)} kg de masa libre de grasa (aprox.)`,
            resultado: `~${fmt(ea.value, 1)} kcal/kg (alerta bajo ${EA_ALERT})`,
          },
        ]),
    {
      paso: "Proteína",
      calculo:
        byLean !== null
          ? usesGoal
            ? `${fmt(protein.kg, 1)} × ${fmt(goalKg!, 1)} kg de peso meta (mayor que ${fmt(V.proteina_grasa_alta_g_kg_masa_magra, 1)} × ${fmt(leanKg!, 1)} kg de masa magra)`
            : `${fmt(V.proteina_grasa_alta_g_kg_masa_magra, 1)} × ${fmt(leanKg!, 1)} kg de masa magra`
          : `${fmt(protein.kg, 1)} × ${fmt(input.weightKg, 1)} kg`,
      resultado: `${proteinG} g`,
    },
    {
      paso: "Grasa",
      calculo: `${Math.round(fat * 100)} % de ${fmt(calories)} ÷ 9`,
      resultado: `${fatG} g`,
    },
    {
      paso: "Carbohidratos",
      calculo: `(${fmt(calories)} − ${proteinG} × 4 − ${fmt(Math.round(calories * fat))}) ÷ 4`,
      resultado: `${carbohydrateG} g`,
    },
    {
      paso: "Fibra",
      calculo: `${fMin}–${fMax} g por 1000 kcal, mínimo ${V.fibra_min_g_dia} g`,
      resultado: `${fiberRangeG.min}–${fiberRangeG.max} g`,
    },
    {
      paso: "Comidas",
      calculo: `mínimo ${V.comidas_minimas}, cada una con al menos ${V.proteina_min_por_comida_g} g de proteína o ${fmt(V.proteina_min_por_comida_g_kg, 2)} g/kg, lo que sea mayor`,
      resultado: `${mealsPerDay} · ~${Math.round(proteinG / mealsPerDay)} g de proteína c/u (mínimo ${proteinPerMealMinG})`,
    },
    {
      paso: "Agua",
      calculo: `~${V.agua_ml_kg} ml × ${fmt(input.weightKg, 1)} kg${waterTrainingDayMl ? ` + ${wLo}–${wHi} ml por hora de entreno` : ""} (parámetro de producto)`,
      resultado: waterTrainingDayMl
        ? `${fmt(waterMl)} ml; entrenando ${fmt(waterTrainingDayMl.min)}–${fmt(waterTrainingDayMl.max)} ml`
        : `${fmt(waterMl)} ml`,
    },
  ];

  const calorieRule: RuleId =
    ea.status === "baja"
      ? "SEG-DE-01"
      : safetyFloorApplied
        ? "SEG-BMR-01"
        : decision.kcalOffset < 0
          ? "NUT-DEF-01"
          : decision.rule;
  const decisions: MethodDecision[] = [
    {
      elemento: "fase",
      valor: decision.phase,
      regla: decision.rule,
      razon: decision.reason,
    },
    ...(sex === "femenino" && bf !== null
      ? [
          {
            elemento: "umbrales",
            valor: `+${womenOffset}`,
            regla: "FASE-MUJ-01" as RuleId,
            razon: `Umbrales de % de grasa del coach + ${womenOffset} puntos (adaptación propia, nivel C).`,
          },
        ]
      : []),
    {
      elemento: "factor",
      valor: factor,
      regla: "CALC-FACTOR-01",
      razon: factorReason,
    },
    ...(recal
      ? [
          {
            elemento: "mantenimiento",
            valor: maintenanceKcal,
            regla: "CALC-RECAL-01" as RuleId,
            razon: `Mantenimiento real con ${recal.loggedDays} días registrados (fórmula: ${fmt(formulaMaintenanceKcal)}).`,
          },
        ]
      : []),
    {
      elemento: "calorias",
      valor: calories,
      regla: calorieRule,
      razon: `Mantenimiento ${fmt(maintenanceKcal)} ${offsetText}${safetyFloorApplied ? `; no baja de ${fmt(floorKcal)}` : ""}${ea.status === "baja" ? `; sube por disponibilidad energética` : ""}.`,
    },
    {
      elemento: "proteina",
      valor: proteinG,
      regla: "NUT-PROT-01",
      razon:
        byLean !== null
          ? `${usesGoal ? `${fmt(protein.kg, 1)} g por kg de peso meta` : `${fmt(V.proteina_grasa_alta_g_kg_masa_magra, 1)} g por kg de masa magra`} (el mayor de los dos): con más de ${highFatPct} % de grasa el peso total la inflaría.`
          : decision.phase === "deficit_moderado"
            ? `${fmt(protein.kg, 1)} g/kg por ${protein.variant} (regla del método dentro del rango de la evidencia: Morton 2018, Helms 2014, Refalo 2025).`
            : `${fmt(protein.kg, 1)} g/kg, la regla del método (puede llegar a ${fmt(protein.maxKg, 1)}).`,
    },
    {
      elemento: "grasa",
      valor: fatG,
      regla: fat === V.grasa_pct ? "NUT-GRASA-01" : "DIET-GRASA-01",
      razon: `${Math.round(fat * 100)} % de las calorías${fat === V.grasa_pct ? "" : `, por tu preferencia (rango ${V.grasa_rango_pct.map((x) => Math.round(x * 100)).join("–")} %)`}.`,
    },
    {
      elemento: "carbohidratos",
      valor: carbohydrateG,
      regla: "NUT-CARB-01",
      razon: "Lo que sobra, igual todos los días.",
    },
    {
      elemento: "comidas",
      valor: mealsPerDay,
      regla: "NUT-COMIDAS-01",
      razon: `Al menos ${proteinPerMealMinG} g de proteína en cada una.`,
    },
  ];

  return {
    calories,
    proteinG,
    proteinRangeG: { min: proteinG, max: capG },
    carbohydrateG,
    fatG,
    fiberG: fiberRangeG.min,
    fiberRangeG,
    waterMl,
    safetyFloorApplied,
    weeklyRatePercent,
    rateOutsideRecommendedBand:
      weeklyRatePercent !== null &&
      decision.kcalOffset < 0 &&
      (weeklyRatePercent < V.ritmo_min_pct_peso_semana ||
        weeklyRatePercent > V.ritmo_max_pct_peso_semana),
    // Sin % de grasa no se puede revisar la excepción de mucha grasa.
    proteinMayBeOverestimated: bf === null,
    decision,
    bmr: Math.round(bmr),
    activityFactor: factor,
    factorReason,
    stepsAreGoal,
    maintenanceKcal,
    formulaMaintenanceKcal,
    fatPct: fat,
    mealsPerDay,
    proteinPerMealG: Math.round(proteinG / mealsPerDay),
    proteinPerMealMinG,
    waterTrainingDayMl,
    safety: { floorKcal, energyAvailability },
    // SEG-VALIDA-01: lo generado pasa por el mismo validador que las
    // propuestas. Si algo lo violara, se ve (nunca se corrige en silencio).
    hardLimits: validateHardLimits({
      person: {
        sex,
        ageYears: input.ageYears,
        weightKg: input.weightKg,
        bmr,
        leanMassKg: leanKg,
        bodyFatPct: bf,
        tracksMacros: a.tracksMacros,
        safety: {
          noDeficit: Boolean(a.needsReferral),
          noAggressive: Boolean(a.noAggressive),
          noCaffeine: Boolean(a.noCaffeine),
          renalProteinCapGKg: a.renalProteinCapGKg ?? null,
          sodiumMaxMg: a.sodiumMaxMg ?? null,
          minor: input.ageYears < V.edad_minima,
        },
      },
      nutrition: {
        calories,
        proteinG,
        fatG,
        maintenanceKcal,
        exerciseKcalPerDay:
          energyAvailability.status === "sin_datos"
            ? null
            : energyAvailability.exerciseKcalPerDay,
        fatFreeMassKg:
          energyAvailability.status === "sin_datos"
            ? null
            : energyAvailability.fatFreeMassKg,
        weeklyLossPct: decision.kcalOffset < 0 ? weeklyRatePercent : null,
        planned: true,
      },
    }),
    warnings,
    steps,
    stepsComparison: { withSteps, withoutSteps },
    timeline,
    decisions,
    rulesVersion: RULES_VERSION,
  };
}
