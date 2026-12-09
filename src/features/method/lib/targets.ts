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
 * - El atleta híbrido va antes que la regla de pasos: con deporte frecuente
 *   el factor es 1,7 aunque también cumpla los pasos.
 * - En mujeres los umbrales de % de grasa no aplican (son de hombres): la
 *   fase sale del objetivo.
 *
 * Puro: corre también en el cliente para la vista previa.
 */
import reglas from "../reglas.json";
import {
  calculateBmr,
  type ActivityLevel,
  type BiologicalSex,
  type NutritionTargets,
  type PrimaryGoal,
} from "@/features/onboarding/lib/nutrition-targets";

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
  /** Embarazo, TCA, medicación o condición médica (Guía §2.3, §9). */
  needsReferral?: boolean;
  /**
   * El % de grasa es una estimación (bioimpedancia, cinta/método de la
   * Marina u otro; todo menos DEXA). Cerca de un umbral aplica BIA-01.
   */
  bodyFatIsEstimate?: boolean;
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
  /** Para la regla de diciembre. */
  today?: Date;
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
  /** Fibra como la da el método: 15–20 g por 1000 kcal. */
  fiberRangeG: { min: number; max: number };
  mealsPerDay: number;
  proteinPerMealG: number;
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
  return borderline(input, decidePhaseByRules(input));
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
  if (input.biologicalSex === "femenino") return d;
  if (["SEG-DERIVAR-01", "FASE-DIC-01", "FASE-REV-01"].includes(d.rule))
    return d;
  const F = V.fase_grasa_pct;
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

function decidePhaseByRules(input: MethodTargetsInput): PhaseDecision {
  const today = input.today ?? new Date();
  const bf = input.bodyFatPercentage ?? null;
  const goal = input.primaryGoal;
  const a = input.answers ?? {};
  const F = V.fase_grasa_pct;
  const idealMax = F.ideal[1] ?? 12;

  // Guardarraíl (Guía §2.3, §9): antes que cualquier otra regla.
  if (a.needsReferral)
    return plain(
      MANTENIMIENTO,
      "Por lo que nos contaste de tu salud, la app no arma un plan con déficit: te damos información general y lo ideal es que un profesional (médico o nutricionista) defina tus calorías.",
      [
        "Estas cifras son de mantenimiento, como referencia. Consulta con un profesional antes de cambiarlas.",
      ],
      { rule: "SEG-DERIVAR-01" },
    );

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
        "Estas cifras son el punto de llegada estimado. Sube hacia él en escalones de ~100–200 kcal cada 1–2 semanas, mirando la tendencia de peso.",
      ],
    );

  const dic = decemberNote(today);
  const withDic = (notes: string[], b: Base) =>
    b.kcalOffset < 0 && dic ? [...notes, dic] : notes;

  if (input.biologicalSex === "femenino") {
    const b = byGoal(goal);
    return plain(
      b,
      "Seguimos el objetivo que elegiste con las reglas de calorías y macros del método.",
      withDic(
        [
          "Los umbrales de % de grasa del método son de hombres, así que en tu caso la fase sale de tu objetivo (complemento, no regla del método).",
        ],
        b,
      ),
    );
  }

  if (bf === null) {
    const b = byGoal(goal);
    // Sin % de grasa no se puede descartar que haya demasiada para un
    // superávit, que es justo lo que el método prohíbe.
    if (b.phase === "crecimiento_limpio")
      return plain(
        RECOMP,
        "Para ganar músculo con superávit el método exige estar en ~10–14 % de grasa. Sin ese dato empezamos en mantenimiento (recomposición).",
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
    `Con ~${fmt(bf)} % de grasa toca crecimiento limpio: subir de peso sin subir el %, ajustando las calorías un poco cada ~15 días.`,
    [
      `El superávit inicial es pequeño a propósito (+${V.crecimiento_limpio_kcal} kcal). Si en 2–4 semanas el peso no sube, sube otras 100–200 kcal en carbohidratos.`,
    ],
  );
}

// ─────────────────────────────────────────────────────────── factor

/** Factor de actividad de la Guía §4: solo cuenta lo que se compromete. */
export function activityFactor(input: MethodTargetsInput): {
  factor: number;
  reason: string;
  stepsAreGoal: boolean;
} {
  const F = V.factor_actividad;
  const sport = input.answers?.sport;
  if (sport === "deporte" || sport === "correr")
    return {
      factor: F.hibrido,
      reason: `${fmt(F.hibrido, 1)}: atleta híbrido (pesas y deporte o carrera frecuente).`,
      stepsAreGoal: false,
    };
  // Comprometerse a la cuota cuenta como cumplirla (Guía §4).
  const steps = Math.max(
    input.dailySteps ?? 0,
    input.answers?.stepsCommitment ? stepsMinimum(input.ageYears) : 0,
  );
  const days = input.trainingDaysPerWeek ?? 0;
  const minSteps = stepsMinimum(input.ageYears);
  if (steps >= minSteps && days >= V.dias_pesas_para_factor)
    return {
      factor: F.pasos_y_pesas,
      reason: `${fmt(F.pasos_y_pesas, 2)}: ${fmt(minSteps)} pasos diarios y ${days} días de pesas.`,
      stepsAreGoal: false,
    };
  const [r0, r1] = V.recalibracion_semanas as [number, number];
  const recal = ` Es un punto de partida: a las ${r0}–${r1} semanas se recalibra con tu peso real.`;
  return {
    factor: F.base,
    reason:
      `${fmt(F.base, 1)} (ligero): ` +
      (steps >= minSteps
        ? `los pasos están, pero con menos de ${V.dias_pesas_para_factor} días de pesas no sube el factor.`
        : steps > 0
          ? `con ~${fmt(steps)} pasos diarios no llegas a la cuota de ${fmt(minSteps)}, así que no se cuentan. Llegar a ${fmt(minSteps)} pasa a ser una meta de tu plan.`
          : `sin una cuota de pasos no se asume que caminas bastante. Los ${fmt(minSteps)} pasos pasan a ser una meta de tu plan.`) +
      recal,
    stepsAreGoal: steps < minSteps,
  };
}

// ─────────────────────────────────────────────────────────── cálculo

/**
 * Proteína por kg (NUT-PROT-01, especificación §4.3): 1,6 g/kg por defecto;
 * en déficit moderado, 2,0; en el agresivo, 2,2. El tope es 2,2, o 2,4 en
 * déficit. La regla de mucha grasa (peso meta o 2,2 g/kg de masa magra) llega
 * con el motor del paso 4.
 */
export function proteinPerKg(
  phase: MethodPhase,
  opts: { aggressive?: boolean } = {},
): { kg: number; maxKg: number; variant: string | null } {
  if (phase !== "deficit_moderado")
    return { kg: V.proteina_g_kg, maxKg: V.proteina_max_g_kg, variant: null };
  if (opts.aggressive)
    return {
      kg: V.proteina_agresivo_g_kg,
      maxKg: V.proteina_deficit_max_g_kg,
      variant: "déficit agresivo: cuesta más masa magra",
    };
  return {
    kg: V.proteina_deficit_g_kg,
    maxKg: V.proteina_deficit_max_g_kg,
    variant: "déficit: más proteína conserva mejor la masa magra",
  };
}

/**
 * Pasos diarios: 10 000 del método (para el gasto en déficit). Variante
 * desde los 60 años: 8000, el techo del beneficio a esa edad según la Base
 * científica §6.
 */
export function stepsMinimum(ageYears?: number | null): number {
  return ageYears != null && ageYears >= 60
    ? V.pasos_minimos_60
    : V.pasos_minimos;
}

/** Carbohidratos con lo que sobra; la grasa entra a su 20 % exacto. */
function carbsFor(calories: number, proteinG: number): number {
  return Math.max(
    0,
    Math.round((calories - proteinG * 4 - calories * V.grasa_pct) / 4),
  );
}

function scenario(
  bmr: number,
  factor: number,
  offset: number,
  proteinG: number,
): StepsScenario {
  const maintenanceKcal = round(bmr * factor, V.redondeo_mantenimiento_kcal);
  const calories = Math.round(Math.max(maintenanceKcal + offset, bmr));
  return {
    factor,
    maintenanceKcal,
    calories,
    carbohydrateG: carbsFor(calories, proteinG),
  };
}

export function calculateMethodTargets(
  input: MethodTargetsInput & { mealsPerDay?: number | null },
): MethodTargets {
  const decision = decidePhase(input);
  const bmr = calculateBmr(input);
  const { factor, reason: factorReason, stepsAreGoal } = activityFactor(input);
  const maintenanceKcal = round(bmr * factor, V.redondeo_mantenimiento_kcal);

  // Guarda (Guía §9): nunca por debajo del basal sin revisión.
  const wanted = maintenanceKcal + decision.kcalOffset;
  const safetyFloorApplied = wanted < bmr;
  const calories = Math.round(Math.max(wanted, bmr));

  const protein = proteinPerKg(decision.phase);
  const proteinG = Math.round(input.weightKg * protein.kg);
  const fatG = Math.round((calories * V.grasa_pct) / 9);
  const carbohydrateG = carbsFor(calories, proteinG);
  const [fMin, fMax] = V.fibra_g_por_1000kcal as [number, number];
  const fiberRangeG = {
    min: Math.round((calories / 1000) * fMin),
    max: Math.round((calories / 1000) * fMax),
  };
  const mealsPerDay = Math.max(V.comidas_minimas, input.mealsPerDay ?? 0);

  const dailyDelta = calories - maintenanceKcal;
  const weeklyRatePercent =
    dailyDelta === 0
      ? null
      : Math.round(
          (Math.abs((dailyDelta * 7) / 7700) / input.weightKg) * 100 * 100,
        ) / 100;

  const withSteps = scenario(
    bmr,
    V.factor_actividad.pasos_y_pesas,
    decision.kcalOffset,
    proteinG,
  );
  const withoutSteps = scenario(
    bmr,
    V.factor_actividad.base,
    decision.kcalOffset,
    proteinG,
  );

  const bf = input.bodyFatPercentage ?? null;
  const [ideal10, ideal12] = V.fase_grasa_pct.ideal as [number, number];
  let timeline: Timeline | null = null;
  if (bf !== null && decision.kcalOffset < 0 && bf > ideal12) {
    const lean = input.weightKg * (1 - bf / 100);
    const t12 = lean / (1 - ideal12 / 100);
    const t10 = lean / (1 - ideal10 / 100);
    const [rMin, rMax] = V.ritmo_plan_pct_peso_semana as [number, number];
    const lossMin = (input.weightKg * rMin) / 100;
    const lossMax = (input.weightKg * rMax) / 100;
    timeline = {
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

  const sexo = input.biologicalSex === "femenino" ? "− 161" : "+ 5";
  const offsetText =
    decision.kcalOffset === 0
      ? "sin cambio"
      : `${decision.kcalOffset > 0 ? "+" : "−"} ${Math.abs(decision.kcalOffset)}`;
  const steps: CalcStep[] = [
    {
      paso: "Metabolismo basal",
      calculo: `10 × ${fmt(input.weightKg, 1)} + 6,25 × ${fmt(input.heightCm)} − 5 × ${input.ageYears} ${sexo}`,
      resultado: `${fmt(Math.round(bmr))} kcal`,
    },
    {
      paso: "Mantenimiento",
      calculo: `${fmt(Math.round(bmr))} × ${fmt(factor, 2)}, redondeado a ${V.redondeo_mantenimiento_kcal}`,
      resultado: `${fmt(maintenanceKcal)} kcal`,
    },
    {
      paso: PHASE_LABELS[decision.phase],
      calculo: `${fmt(maintenanceKcal)} ${offsetText}${safetyFloorApplied ? " (sube al basal)" : ""}`,
      resultado: `${fmt(calories)} kcal`,
    },
    {
      paso: "Proteína",
      calculo: `${fmt(protein.kg, 1)} × ${fmt(input.weightKg, 1)} kg`,
      resultado: `${proteinG} g`,
    },
    {
      paso: "Grasa",
      calculo: `${Math.round(V.grasa_pct * 100)} % de ${fmt(calories)} ÷ 9`,
      resultado: `${fatG} g`,
    },
    {
      paso: "Carbohidratos",
      calculo: `(${fmt(calories)} − ${proteinG} × 4 − ${fmt(Math.round(calories * V.grasa_pct))}) ÷ 4`,
      resultado: `${carbohydrateG} g`,
    },
    {
      paso: "Fibra",
      calculo: `${fMin}–${fMax} g por 1000 kcal`,
      resultado: `${fiberRangeG.min}–${fiberRangeG.max} g`,
    },
    {
      paso: "Comidas",
      calculo: `mínimo ${V.comidas_minimas}, cada una con más de ${V.proteina_min_por_comida_g} g de proteína`,
      resultado: `${mealsPerDay} · ~${Math.round(proteinG / mealsPerDay)} g de proteína c/u`,
    },
  ];

  const decisions: MethodDecision[] = [
    {
      elemento: "fase",
      valor: decision.phase,
      regla: decision.rule,
      razon: decision.reason,
    },
    {
      elemento: "factor",
      valor: factor,
      regla: "CALC-FACTOR-01",
      razon: factorReason,
    },
    {
      elemento: "calorias",
      valor: calories,
      regla: safetyFloorApplied
        ? "SEG-BMR-01"
        : decision.kcalOffset < 0
          ? "NUT-DEF-01"
          : decision.rule,
      razon: `Mantenimiento ${fmt(maintenanceKcal)} ${offsetText}${safetyFloorApplied ? "; no baja del basal" : ""}.`,
    },
    {
      elemento: "proteina",
      valor: proteinG,
      regla: "NUT-PROT-01",
      razon:
        decision.phase === "deficit_moderado"
          ? protein.variant
            ? `${fmt(protein.kg, 1)} g/kg por ${protein.variant} (la Base científica da 1,9–2,4 en déficit).`
            : `${fmt(protein.kg, 1)} g/kg, la regla del método; puede subir hasta ${fmt(protein.maxKg, 1)} si cuesta conservar músculo.`
          : `${fmt(protein.kg, 1)} g/kg, la regla del método (puede llegar a ${fmt(protein.maxKg, 1)}).`,
    },
    {
      elemento: "grasa",
      valor: fatG,
      regla: "NUT-GRASA-01",
      razon: `${Math.round(V.grasa_pct * 100)} % de las calorías.`,
    },
    {
      elemento: "carbohidratos",
      valor: carbohydrateG,
      regla: "NUT-CARB-01",
      razon: "Lo que sobra, igual todos los días.",
    },
  ];

  const bmi = input.weightKg / (input.heightCm / 100) ** 2;

  return {
    calories,
    proteinG,
    proteinRangeG: {
      min: proteinG,
      max: Math.round(input.weightKg * protein.maxKg),
    },
    carbohydrateG,
    fatG,
    fiberG: fiberRangeG.min,
    fiberRangeG,
    waterMl: Math.round(input.weightKg * V.agua_ml_kg),
    safetyFloorApplied,
    weeklyRatePercent,
    rateOutsideRecommendedBand:
      weeklyRatePercent !== null &&
      decision.kcalOffset < 0 &&
      (weeklyRatePercent < 0.5 ||
        weeklyRatePercent > V.ritmo_max_pct_peso_semana),
    proteinMayBeOverestimated: bmi >= 30,
    decision,
    bmr: Math.round(bmr),
    activityFactor: factor,
    factorReason,
    stepsAreGoal,
    maintenanceKcal,
    mealsPerDay,
    proteinPerMealG: Math.round(proteinG / mealsPerDay),
    steps,
    stepsComparison: { withSteps, withoutSteps },
    timeline,
    decisions,
    rulesVersion: RULES_VERSION,
  };
}
