/**
 * Fase y objetivos nutricionales según el Método DSF (secciones 3 y 4 de
 * `knowledge/base.md`). Reemplaza al cálculo por rangos de evidencia como
 * fuente de los objetivos de la app: el método es la base (decisión del
 * usuario, 2026-11-25).
 *
 * Reglas del coach: déficit de 500 kcal, proteína 1,6 g/kg, grasa 20 % de
 * las calorías, carbohidratos el resto, fibra 15–20 g por 1000 kcal, mínimo 4
 * comidas con más de 25 g de proteína. La fase sale del % de grasa.
 *
 * Complementos (marcados así en el documento o añadidos aquí, y dichos en el
 * texto que ve la persona): Mifflin-St Jeor con factor de actividad para el
 * mantenimiento inicial, el escalón de «ligera», el superávit inicial del
 * crecimiento limpio y la guarda sobre el basal.
 *
 * Puro: corre también en el cliente para la vista previa.
 */
import {
  calculateBmr,
  type ActivityLevel,
  type BiologicalSex,
  type NutritionTargets,
  type PrimaryGoal,
} from "@/features/onboarding/lib/nutrition-targets";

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

/** Respuestas del cuestionario del método que cambian la fase. */
export type MethodAnswers = {
  /** Acaba de terminar un déficit: toca reverse diet antes de otra cosa. */
  justFinishedDeficit?: boolean;
  /** Sabe contar macros: habilita la opción de déficit agresivo (14–16 %). */
  tracksMacros?: boolean;
};

export type MethodTargetsInput = {
  biologicalSex: BiologicalSex;
  weightKg: number;
  heightCm: number;
  ageYears: number;
  activityLevel: ActivityLevel;
  /** Lo que la persona dice querer. El % de grasa puede imponer otra fase. */
  primaryGoal: PrimaryGoal;
  /** % de grasa medido o estimado. Sin él, la fase sale del objetivo. */
  bodyFatPercentage?: number | null;
  answers?: MethodAnswers;
  /** Para la regla de diciembre. */
  today?: Date;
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
};

export type MethodTargets = NutritionTargets & {
  decision: PhaseDecision;
  maintenanceKcal: number;
  /** Fibra como la da el método: 15–20 g por 1000 kcal. */
  fiberRangeG: { min: number; max: number };
  mealsPerDay: number;
  proteinPerMealG: number;
};

/**
 * [Complemento] Factores de actividad del documento (1,4 / 1,55 / 1,7). La
 * app tiene cuatro niveles; «ligera» queda entre los dos primeros.
 */
export const METHOD_ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  sedentario: 1.4,
  ligero: 1.475,
  moderado: 1.55,
  alto: 1.7,
};

export const METHOD_RULES = {
  deficitKcal: 500,
  /** [Complemento] El método dice «subir poco a poco»; este es el primer paso. */
  leanGrowthSurplusKcal: 200,
  proteinGPerKg: 1.6,
  /** Tope de la lista de control: más que esto, a carbohidratos. */
  proteinMaxGPerKg: 2.0,
  fatPctOfCalories: 0.2,
  fiberGPer1000Kcal: { min: 15, max: 20 },
  minMeals: 4,
  minProteinPerMealG: 25,
  /** Meta de pérdida en déficit moderado. */
  weeklyLossKg: 0.5,
  /** [Complemento de la app] Sin cambio: el método no da cifra de agua. */
  waterMlPerKg: 35,
  /** [Complemento de la app] Guarda cruda sobre el basal; ver NUT-008. */
  safetyFloorFactor: 1.1,
} as const;

/** Las últimas dos semanas del año: diet break según el método. */
function isLateDecember(date: Date): boolean {
  return date.getMonth() === 11 && date.getDate() >= 18;
}

function byGoal(goal: PrimaryGoal): Omit<PhaseDecision, "reason" | "notes"> {
  switch (goal) {
    case "perdida_grasa":
      return {
        phase: "deficit_moderado",
        kcalOffset: -METHOD_RULES.deficitKcal,
        goal,
      };
    case "ganancia_muscular":
      return {
        phase: "crecimiento_limpio",
        kcalOffset: METHOD_RULES.leanGrowthSurplusKcal,
        goal,
      };
    case "recomposicion":
      return { phase: "recomposicion", kcalOffset: 0, goal };
    default:
      return { phase: "mantenimiento", kcalOffset: 0, goal: "mantenimiento" };
  }
}

/**
 * Qué fase toca (sección 3), en el orden del documento: diciembre, fin de un
 * déficit, y después el % de grasa. Los umbrales son de hombres; en mujeres
 * el método no da cifras y se respeta el objetivo elegido, diciéndolo.
 */
export function decidePhase(input: MethodTargetsInput): PhaseDecision {
  const today = input.today ?? new Date();
  const bf = input.bodyFatPercentage ?? null;
  const goal = input.primaryGoal;
  const answers = input.answers ?? {};

  if (isLateDecember(today))
    return {
      phase: "diet_break",
      kcalOffset: 0,
      goal: "mantenimiento",
      reason:
        "En las últimas dos semanas del año el método no hace déficit: diet break en mantenimiento, disfrutando con estructura, y se retoma en enero.",
      notes: [],
    };

  if (answers.justFinishedDeficit)
    return {
      phase: "reverse_diet",
      kcalOffset: 0,
      goal: "mantenimiento",
      reason:
        "Acabas de terminar un déficit: toca reverse diet. Sube las calorías por escalones, casi todo en carbohidratos, hasta encontrar tu nuevo mantenimiento, con los mismos pasos y cardio.",
      notes: [
        "Estas cifras son el punto de llegada estimado. Sube hacia él en escalones de ~100–200 kcal cada 1–2 semanas, mirando la tendencia de peso.",
      ],
    };

  if (input.biologicalSex === "femenino") {
    return {
      ...byGoal(goal),
      reason:
        "Seguimos el objetivo que elegiste con las reglas de calorías y macros del método.",
      notes: [
        "El método está pensado sobre todo para hombres: sus umbrales de % de grasa para elegir la fase no aplican igual en mujeres, así que la fase sale de tu objetivo.",
      ],
    };
  }

  if (bf === null) {
    const decision = byGoal(goal);
    // Sin % de grasa no se puede descartar que haya demasiada para un
    // superávit, que es justo lo que el método prohíbe.
    if (decision.phase === "crecimiento_limpio")
      return {
        phase: "recomposicion",
        kcalOffset: 0,
        goal: "recomposicion",
        reason:
          "Para ganar músculo con superávit el método exige estar en ~10–14 % de grasa. Sin ese dato empezamos en mantenimiento (recomposición).",
        notes: [
          "Registra o estima tu % de grasa para que la fase se decida como manda el método.",
        ],
      };
    return {
      ...decision,
      reason:
        "Sin tu % de grasa, la fase sale de tu objetivo. Con ese dato el método puede decidirla con más precisión.",
      notes: ["Registra o estima tu % de grasa."],
    };
  }

  if (bf > 16)
    return {
      phase: "deficit_moderado",
      kcalOffset: -METHOD_RULES.deficitKcal,
      goal: "perdida_grasa",
      reason: `Con ~${bf} % de grasa el método manda déficit moderado y largo (−500 kcal, ~0,5 kg por semana) con entrenamiento de hipertrofia: así recompones. Nunca superávit por encima de ~16 %.`,
      notes:
        goal === "ganancia_muscular"
          ? [
              "Querías ganar músculo: con este % de grasa se gana mejor bajando grasa primero, y vas a ganar músculo mientras tanto.",
            ]
          : [],
    };

  if (bf > 14) {
    if (goal === "ganancia_muscular" || goal === "recomposicion")
      return {
        phase: "recomposicion",
        kcalOffset: 0,
        goal: "recomposicion",
        reason: `Con ~${bf} % de grasa y queriendo músculo, el método indica mantenimiento con el peso bajando muy lento (recomposición). No subir calorías todavía.`,
        notes: [],
      };
    return {
      phase: "deficit_moderado",
      kcalOffset: -METHOD_RULES.deficitKcal,
      goal: "perdida_grasa",
      reason: `Con ~${bf} % de grasa toca seguir con el déficit moderado hasta el 10–12 %.`,
      notes: answers.tracksMacros
        ? [
            "Como ya cuentas macros, el método también admite un déficit agresivo de 8 semanas para llegar rápido al 10–12 %, con reverse diet dentro del bloque y semana 9 en mantenimiento. Pídeselo al copiloto si lo quieres.",
          ]
        : [],
    };
  }

  if (bf > 12 && goal === "perdida_grasa")
    return {
      phase: "deficit_moderado",
      kcalOffset: -METHOD_RULES.deficitKcal,
      goal: "perdida_grasa",
      reason: `Con ~${bf} % de grasa estás cerca del ideal (10–12 %). Déficit moderado, y espera que la pérdida sea más lenta al acercarte.`,
      notes: [],
    };

  if (goal === "ganancia_muscular" || goal === "recomposicion")
    return {
      phase: "crecimiento_limpio",
      kcalOffset: METHOD_RULES.leanGrowthSurplusKcal,
      goal: "ganancia_muscular",
      reason: `Con ~${bf} % de grasa toca crecimiento limpio: subir de peso sin subir el %, ajustando las calorías un poco cada ~15 días.`,
      notes: [
        "El superávit inicial es pequeño a propósito (+200 kcal). Si en 2–4 semanas el peso no sube, sube otras 100–200 kcal en carbohidratos.",
      ],
    };

  return {
    phase: "mantenimiento",
    kcalOffset: 0,
    goal: "mantenimiento",
    reason:
      bf > 12
        ? `Con ~${bf} % de grasa, mantenimiento del % de grasa.`
        : `Con ~${bf} % de grasa ya estás en el rango que el método considera ideal: mantenimiento del % de grasa.`,
    notes: [],
  };
}

export function calculateMethodTargets(
  input: MethodTargetsInput & { mealsPerDay?: number | null },
): MethodTargets {
  const decision = decidePhase(input);
  const bmr = calculateBmr(input);
  const maintenanceKcal = Math.round(
    bmr * METHOD_ACTIVITY_FACTORS[input.activityLevel],
  );

  const wanted = maintenanceKcal + decision.kcalOffset;
  const floor = bmr * METHOD_RULES.safetyFloorFactor;
  const safetyFloorApplied = wanted < floor;
  const calories = Math.round(Math.max(wanted, floor));

  const proteinG = Math.round(input.weightKg * METHOD_RULES.proteinGPerKg);
  const fatG = Math.round((calories * METHOD_RULES.fatPctOfCalories) / 9);
  const carbohydrateG = Math.max(
    0,
    Math.round((calories - proteinG * 4 - fatG * 9) / 4),
  );
  const fiberRangeG = {
    min: Math.round((calories / 1000) * METHOD_RULES.fiberGPer1000Kcal.min),
    max: Math.round((calories / 1000) * METHOD_RULES.fiberGPer1000Kcal.max),
  };
  const mealsPerDay = Math.max(METHOD_RULES.minMeals, input.mealsPerDay ?? 0);

  const dailyDelta = calories - maintenanceKcal;
  const weeklyRatePercent =
    dailyDelta === 0
      ? null
      : Math.round(
          (Math.abs((dailyDelta * 7) / 7700) / input.weightKg) * 100 * 100,
        ) / 100;

  const bmi = input.weightKg / (input.heightCm / 100) ** 2;

  return {
    calories,
    proteinG,
    proteinRangeG: {
      min: proteinG,
      max: Math.round(input.weightKg * METHOD_RULES.proteinMaxGPerKg),
    },
    carbohydrateG,
    fatG,
    fiberG: fiberRangeG.min,
    fiberRangeG,
    waterMl: Math.round(input.weightKg * METHOD_RULES.waterMlPerKg),
    safetyFloorApplied,
    weeklyRatePercent,
    // El método fija ~0,5 kg/semana; Helms 2014 (sección 12) da 0,5–1 %.
    rateOutsideRecommendedBand:
      weeklyRatePercent !== null &&
      decision.kcalOffset < 0 &&
      (weeklyRatePercent < 0.5 || weeklyRatePercent > 1),
    proteinMayBeOverestimated: bmi >= 30,
    decision,
    maintenanceKcal,
    mealsPerDay,
    proteinPerMealG: Math.round(proteinG / mealsPerDay),
  };
}
