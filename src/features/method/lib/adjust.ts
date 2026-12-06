/**
 * Check-in semanal y motor de ajustes del Método AMS (Guía §8.2 y §8.3), en
 * código. Decide con el promedio semanal de peso, no con el InBody (§8.1:
 * la bioimpedancia se guarda pero no decide). La IA solo lo explica.
 */
import reglas from "../reglas.json";
import type { MethodPhase, RuleId } from "./targets";

const A = reglas.valores.ajustes;
const IDEAL_MAX = reglas.valores.fase_grasa_pct.ideal[1] ?? 12;

export type WeeklyInput = {
  phase: MethodPhase;
  /** Semanas desde que empezó el objetivo activo (1 = la primera). */
  weekNumber: number;
  weightKg: number;
  /** Promedio de peso de los últimos 7 días y de los 7 anteriores. */
  avgCurrent: number | null;
  avgPrevious: number | null;
  /** Semanas entre los dos promedios (normalmente 1). */
  weeksBetween?: number;
  /** Fracción de días que cumplió la comida (0–1), o null si no hay datos. */
  adherence: number | null;
  /** Pasos promedio de la semana y su meta actual. */
  stepsAvg?: number | null;
  stepsGoal?: number;
  /** Ya se le subieron los pasos (+2500) en un ajuste anterior. */
  extraStepsActive: boolean;
  /** Las cargas bajaron 2 semanas seguidas. */
  loadsDown2Weeks: boolean;
  /** Promedio de horas de sueño de la semana. */
  sleepAvg: number | null;
  /** Energía baja la mayoría de los días (≤ 2 de 5). */
  lowEnergy: boolean;
  /** Perdió más de 1 kg por semana dos semanas seguidas. */
  fastLossSustained: boolean;
  bodyFatPct: number | null;
};

export type AdjustmentAction =
  | "sin_datos"
  | "ninguna"
  | "quitar_intervalos"
  | "subir_kcal"
  | "bajar_kcal"
  | "revisar_adherencia"
  | "subir_gasto"
  | "transicion";

export type Adjustment = {
  action: AdjustmentAction;
  rule: RuleId;
  title: string;
  message: string;
  /** Cambio de calorías y de qué macro sale. */
  kcalDelta?: number;
  macro?: "carbohidratos" | "grasa";
  stepsDelta?: number;
  review?: string[];
  transitionTo?: MethodPhase;
  /** Kg por semana (positivo = baja). */
  rateKg: number | null;
  alarms: string[];
};

const fmt = (n: number, d = 1) =>
  n.toLocaleString("es-ES", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });

/** Señales de alarma (§8.2): siempre se muestran, haya ajuste o no. */
export function alarms(i: WeeklyInput): string[] {
  const out: string[] = [];
  if (i.loadsDown2Weeks)
    out.push("Tus cargas bajaron 2 semanas seguidas: estás perdiendo fuerza.");
  if (i.sleepAvg !== null && i.sleepAvg < A.sueno_alarma_h)
    out.push(
      `Duermes ${fmt(i.sleepAvg)} h en promedio; el método pide al menos ${A.sueno_alarma_h}.`,
    );
  if (i.lowEnergy)
    out.push("Te has sentido sin energía la mayoría de los días.");
  if (i.fastLossSustained)
    out.push(
      `Estás bajando más de ${A.perdida_alarma_kg} kg por semana de forma sostenida.`,
    );
  return out;
}

export function weeklyAdjustment(i: WeeklyInput): Adjustment {
  const alarmList = alarms(i);
  const rate =
    i.avgCurrent !== null && i.avgPrevious !== null
      ? (i.avgPrevious - i.avgCurrent) / (i.weeksBetween ?? 1)
      : null;
  const base = { rateKg: rate, alarms: alarmList };
  const rateText =
    rate === null
      ? ""
      : rate >= 0
        ? `Bajaste ${fmt(rate, 2)} kg esta semana (promedio). `
        : `Subiste ${fmt(-rate, 2)} kg esta semana (promedio). `;

  if (i.phase === "diet_break")
    return {
      ...base,
      action: "ninguna",
      rule: "FASE-DIC-01",
      title: "Diet break",
      message:
        "Estás en el diet break de fin de año: se come en mantenimiento y no se ajusta nada hasta el 4 de enero.",
    };

  // Transiciones (§8.3), antes que el ritmo.
  const inDeficit = i.phase === "deficit_moderado";
  if (inDeficit && i.bodyFatPct !== null && i.bodyFatPct <= IDEAL_MAX)
    return {
      ...base,
      action: "transicion",
      rule: "AJ-TRANS-REV-01",
      transitionTo: "reverse_diet",
      title: "Llegaste a tu meta de grasa",
      message: `Con ${fmt(i.bodyFatPct)} % de grasa toca dejar el déficit: reverse diet (subir calorías por escalones, casi todo en carbohidratos) y después crecimiento limpio.`,
    };
  if (
    i.phase === "crecimiento_limpio" &&
    i.bodyFatPct !== null &&
    i.bodyFatPct >= A.crecimiento_tope_grasa
  )
    return {
      ...base,
      action: "transicion",
      rule: "AJ-TRANS-CREC-01",
      transitionTo: "deficit_moderado",
      title: "Toca un bloque corto de déficit",
      message: `Llegaste a ${fmt(i.bodyFatPct)} % de grasa en crecimiento: un bloque corto de déficit te devuelve al 10–12 %.`,
    };

  if (i.weekNumber <= 1)
    return {
      ...base,
      action: "ninguna",
      rule: "AJ-SEM1-01",
      title: "Semana 1: todavía no se ajusta",
      message:
        "Es normal subir 0,5–1,5 kg de agua por los carbohidratos y por volver a entrenar. El primer ajuste se decide la semana que viene.",
    };

  if (rate === null)
    return {
      ...base,
      action: "sin_datos",
      rule: "AJ-OK-01",
      title: "Faltan pesos para decidir",
      message:
        "El ajuste se decide con el promedio de peso de 7 días contra el de la semana anterior. Pésate en ayunas casi todos los días.",
    };

  if (i.loadsDown2Weeks && inDeficit)
    return {
      ...base,
      action: "quitar_intervalos",
      rule: "AJ-CARGAS-01",
      title: "Quita los intervalos esta semana",
      message: `${rateText}Tus cargas bajaron 2 semanas seguidas: quita la sesión de intervalos y revisa el sueño, los carbohidratos y el tamaño del déficit.`,
      review: ["sueño", "carbohidratos", "tamaño del déficit"],
    };

  const ritmoMax =
    (reglas.valores.ritmo_max_pct_peso_semana / 100) * i.weightKg;

  if (i.phase === "reverse_diet") {
    if (rate > -A.ritmo_min_kg_semana)
      return {
        ...base,
        action: "subir_kcal",
        rule: "AJ-REV-01",
        kcalDelta: A.kcal_paso,
        macro: "carbohidratos",
        title: `Siguiente escalón: +${A.kcal_paso} kcal`,
        message: `${rateText}Tu peso se mantiene: sube ${A.kcal_paso} kcal, casi todo en carbohidratos.`,
      };
    return {
      ...base,
      action: "ninguna",
      rule: "AJ-REV-01",
      title: "Mantén este escalón",
      message: `${rateText}Subiste algo de peso: quédate en estas calorías una semana más antes del siguiente escalón.`,
    };
  }

  if (i.phase === "crecimiento_limpio") {
    const gainPct = (-rate / i.weightKg) * 100;
    const [lo, hi] = A.crecimiento_ritmo_pct as [number, number];
    if (gainPct < lo)
      return {
        ...base,
        action: "subir_kcal",
        rule: "AJ-CREC-01",
        kcalDelta: A.kcal_paso,
        macro: "carbohidratos",
        title: `Sube ${A.kcal_paso} kcal`,
        message: `${rateText}No estás subiendo: suma ${A.kcal_paso} kcal en carbohidratos.`,
      };
    if (gainPct > hi)
      return {
        ...base,
        action: "bajar_kcal",
        rule: "AJ-CREC-01",
        kcalDelta: -A.kcal_paso,
        macro: "carbohidratos",
        title: `Baja ${A.kcal_paso} kcal`,
        message: `${rateText}Estás subiendo más rápido de lo que conviene (más del ${hi} % por semana): quita ${A.kcal_paso} kcal de carbohidratos.`,
      };
    return {
      ...base,
      action: "ninguna",
      rule: "AJ-CREC-01",
      title: "Vas perfecto",
      message: `${rateText}Subes al ritmo del crecimiento limpio.`,
    };
  }

  if (!inDeficit)
    return {
      ...base,
      action: "ninguna",
      rule: "AJ-OK-01",
      title: "Sin cambios",
      message: `${rateText}En ${i.phase === "recomposicion" ? "recomposición" : "mantenimiento"} el peso se queda estable; el progreso se ve en la cintura, las fotos y las cargas.`,
    };

  if (rate > ritmoMax && i.weekNumber > 2)
    return {
      ...base,
      action: "subir_kcal",
      rule: "AJ-RAPIDO-01",
      kcalDelta: A.kcal_paso,
      macro: "carbohidratos",
      title: `Vas muy rápido: +${A.kcal_paso} kcal`,
      message: `${rateText}Es más del 1 % de tu peso por semana (${fmt(ritmoMax, 2)} kg): sube ${A.kcal_paso} kcal en carbohidratos para no perder músculo.`,
    };

  if (rate < A.ritmo_min_kg_semana) {
    if (i.adherence !== null && i.adherence < A.adherencia_min)
      return {
        ...base,
        action: "revisar_adherencia",
        rule: "AJ-LENTO-ADH-01",
        title: "Primero, revisar cómo vas con la comida",
        message: `${rateText}Cumpliste el plan ${Math.round(i.adherence * 100)} % de los días. Antes de tocar calorías: porciones, aceites y fines de semana.`,
        review: ["porciones", "aceites", "fines de semana"],
      };
    // Subir la meta no sirve si no llega a la que tiene.
    if (i.stepsAvg != null && i.stepsGoal && i.stepsAvg < i.stepsGoal * 0.9)
      return {
        ...base,
        action: "revisar_adherencia",
        rule: "AJ-LENTO-PASOS-01",
        title: "Primero, llega a tu meta de pasos",
        message: `${rateText}Vas más lento de ${fmt(A.ritmo_min_kg_semana, 2)} kg por semana y caminas ~${i.stepsAvg.toLocaleString("es-ES")} pasos de ${i.stepsGoal.toLocaleString("es-ES")}. Llegar a tu meta es el primer ajuste, antes de comer menos.`,
        review: ["pasos diarios"],
      };
    if (!i.extraStepsActive)
      return {
        ...base,
        action: "subir_gasto",
        rule: "AJ-LENTO-PASOS-01",
        stepsDelta: A.pasos_extra,
        title: `Suma ${A.pasos_extra.toLocaleString("es-ES")} pasos al día`,
        message: `${rateText}Vas más lento de ${fmt(A.ritmo_min_kg_semana, 2)} kg por semana. Antes de comer menos, sube el gasto: tu meta pasa a ${(reglas.valores.pasos_minimos + A.pasos_extra).toLocaleString("es-ES")} pasos.`,
      };
    return {
      ...base,
      action: "bajar_kcal",
      rule: "AJ-LENTO-KCAL-01",
      kcalDelta: -A.kcal_paso,
      // Base científica §3: la grasa no baja de 20 % de las calorías; el
      // recorte sale de los carbohidratos.
      macro: "carbohidratos",
      title: `Baja ${A.kcal_paso} kcal`,
      message: `${rateText}Ya subiste los pasos y sigue lento: quita ${A.kcal_paso} kcal de los carbohidratos (último recurso; la grasa no baja de 20 %).`,
    };
  }

  return {
    ...base,
    action: "ninguna",
    rule: "AJ-OK-01",
    title: "Vas perfecto",
    message: `${rateText}Estás en el ritmo del método: no se cambia nada.`,
  };
}

/** Macros nuevos tras un cambio de calorías (carbos 4 kcal/g, grasa 9). */
export function applyKcalDelta(
  t: { calories: number; carbohydrateG: number; fatG: number },
  delta: number,
  macro: "carbohidratos" | "grasa",
) {
  return {
    calories: t.calories + delta,
    carbohydrateG:
      macro === "carbohidratos"
        ? Math.max(0, Math.round(t.carbohydrateG + delta / 4))
        : t.carbohydrateG,
    fatG:
      macro === "grasa" ? Math.max(0, Math.round(t.fatG + delta / 9)) : t.fatG,
  };
}

/** Promedio de los pesos de una ventana (null con menos de 3 pesos). */
export function weeklyAverage(weights: number[]): number | null {
  if (weights.length < 3) return null;
  return weights.reduce((s, w) => s + w, 0) / weights.length;
}

/**
 * ¿Bajaron las cargas 2 semanas seguidas? Por ejercicio, el mejor 1RM
 * estimado (Epley) de cada semana; cuenta si bajó en la mayoría de los
 * ejercicios que aparecen en las 3 semanas.
 */
export function loadsDownTwoWeeks(
  weeks: [Map<string, number>, Map<string, number>, Map<string, number>],
): boolean {
  const [w0, w1, w2] = weeks; // de la más vieja a la más nueva
  const common = [...w2.keys()].filter((k) => w1.has(k) && w0.has(k));
  if (common.length < 2) return false;
  const down = common.filter(
    (k) => w1.get(k)! < w0.get(k)! * 0.99 && w2.get(k)! < w1.get(k)! * 0.99,
  ).length;
  return down / common.length > 0.5;
}

export const epley = (kg: number, reps: number) => kg * (1 + reps / 30);
