/**
 * Check-in semanal y motor de ajustes del Método AMS (especificación §7.3,
 * §7.4 y §7.5), en código. Decide con el promedio semanal de peso, no con el
 * InBody (la bioimpedancia se guarda pero no decide). La IA solo lo explica.
 * Todo ajuste se propone con el antes y el después y espera confirmación.
 */
import { validateHardLimits, type LimitPerson } from "./hard-limits";
import reglas from "../reglas.json";
import type { Experience } from "./profile";
import type { MethodPhase, RuleId } from "./targets";

const V = reglas.valores;
const A = V.ajustes;
const L = V.cargas_bajan;
const dec = (n: number) => String(n).replace(".", ",");
const F = V.fase_grasa_pct;
const FM = V.fase_grasa_pct_mujeres;

/** Umbrales de grasa por sexo (FASE-MUJ-01: las mujeres, +8 puntos). */
function fatThresholds(sex: WeeklyInput["sex"]) {
  const women = sex === "femenino";
  // El tope del crecimiento no tiene tabla para mujeres: se le suma la misma
  // diferencia que separa los umbrales de déficit (FASE-MUJ-01).
  const offset = women ? FM.deficit_sobre - F.deficit_sobre : 0;
  return {
    idealMax: (women ? FM.ideal : F.ideal)[1]!,
    ideal: (women ? FM.ideal : F.ideal) as number[],
    growthBelow: women ? FM.crecimiento_bajo : F.crecimiento_bajo,
    growthTop: A.crecimiento_tope_grasa + offset,
  };
}

export type GrowthLevel = "principiante" | "intermedio" | "avanzado";

/** La experiencia del cuestionario, en los tres niveles de la §7.4. */
export function growthLevel(e: Experience | null | undefined): GrowthLevel {
  if (e === "menos_6_meses") return "principiante";
  if (e === "6_24_meses") return "intermedio";
  if (e === "2_5_anos" || e === "mas_5_anos") return "avanzado";
  // Sin dato, el nivel con la meta más baja: lo prudente en superávit.
  return "avanzado";
}

/** Semanas de un mes de calendario (365,25 días / 12 / 7). */
const WEEKS_PER_MONTH = 365.25 / 12 / 7;

/** La meta de subida por semana, en % del peso, según el nivel (§7.4). */
export function growthBandPctWeek(level: GrowthLevel): [number, number] {
  const G = V.crecimiento_ritmo_pct_por_nivel;
  if (level === "principiante")
    return G.principiante_semana as [number, number];
  if (level === "intermedio") return G.intermedio_semana as [number, number];
  const [lo, hi] = G.avanzado_mes as [number, number];
  return [lo / WEEKS_PER_MONTH, hi / WEEKS_PER_MONTH];
}

export type WeeklyInput = {
  phase: MethodPhase;
  /**
   * Pausa de dieta en curso (AJ-PAUSA-01): semanas que lleva, y la fase y
   * las calorías a las que vuelve al terminar.
   */
  dietBreak?: {
    weeksIn: number;
    resumePhase: MethodPhase;
    resumeKcal: number;
    /** Semanas elegidas (2 por defecto, hasta `pausa_dieta_semanas_max`). */
    weeks?: number;
    /** «viaje»: pausa del modo viaje (VIAJE-01), con su fecha de fin. */
    reason?: "viaje" | null;
    /** Modo viaje: ya pasó la fecha de fin. */
    ended?: boolean;
  } | null;
  /** % de grasa al empezar la racha de déficit (AJ-PAUSA-02). */
  startBodyFatPct?: number | null;
  /** Semana en que dijo «Ahora no» a una pausa en esta racha de déficit. */
  pauseDeclinedWeek?: number | null;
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
  /* ── Paso 6 (todos opcionales: sin el dato, la regla no se activa) ── */
  sex?: "masculino" | "femenino" | null;
  /** Déficit agresivo de 8 semanas (FASE-AGR-01). */
  aggressive?: boolean;
  experience?: Experience | null;
  primaryGoal?: string | null;
  /** Promedio de 7 días de hace 2 semanas: la tendencia de 2 semanas (§7.4). */
  avgTwoWeeksAgo?: number | null;
  /** Semanas seguidas (hasta hoy) con hambre alta en el check-in. */
  hungerHighWeeks?: number;
  /** Estrés alto la mayoría de los días de la semana. */
  stressHigh?: boolean;
  /** Calorías del objetivo activo y su mantenimiento estimado. */
  calories?: number | null;
  maintenanceKcal?: number | null;
  /** La fuerza (1RM estimado) subió en la mayoría de los ejercicios. */
  strengthUp?: boolean;
  /** Cambio de cintura en el periodo (cm; negativo = bajó). */
  waistChange?: number | null;
};

export type AdjustmentAction =
  | "sin_datos"
  | "ninguna"
  | "quitar_intervalos"
  | "subir_kcal"
  | "bajar_kcal"
  | "revisar_adherencia"
  | "subir_gasto"
  | "revisar_hambre"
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
  /** Pasar a crecimiento limpio sobre el mantenimiento (AJ-TRANS-MANT-01). */
  transitionKcal?: "mantenimiento" | "crecimiento" | "reverse" | "retomar";
  /** Calorías a las que se vuelve al terminar la pausa de dieta. */
  resumeKcal?: number;
  /** Consejo de hambre alta que acompaña al ajuste (AJ-HAMBRE-01). */
  hunger?: string;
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
    out.push(
      `Tus cargas bajaron ${L.semanas} semanas seguidas: estás perdiendo fuerza.`,
    );
  if (i.sleepAvg !== null && i.sleepAvg < A.sueno_alarma_h)
    out.push(
      `Duermes ${fmt(i.sleepAvg)} h en promedio; el método pide al menos ${A.sueno_alarma_h}.`,
    );
  if (i.lowEnergy)
    out.push("Te has sentido sin energía la mayoría de los días.");
  if (i.stressHigh)
    out.push(
      "Tu estrés estuvo alto la mayoría de los días: cuida el sueño y no sumes más déficit ni más volumen esta semana.",
    );
  if (i.fastLossSustained)
    out.push(
      `Estás bajando más de ${A.perdida_alarma_kg} kg por semana de forma sostenida.`,
    );
  return out;
}

const HUNGER_TEXT = `Llevas ${V.hambre_alta_semanas} semanas o más con hambre alta: suma volumen de comida (verduras, papa, frutas) y prioriza la proteína y la fibra en cada comida.`;

export function weeklyAdjustment(i: WeeklyInput): Adjustment {
  const a = baseAdjustment(i);
  const hungry = (i.hungerHighWeeks ?? 0) >= V.hambre_alta_semanas;
  if (!hungry || a.rule === "AJ-PAUSA-01" || a.rule === "AJ-PAUSA-FIN-01")
    return a;
  // Hambre alta sin otro ajuste: es el mensaje principal (AJ-HAMBRE-01).
  if (a.action === "ninguna" || a.action === "sin_datos")
    return {
      ...a,
      action: "revisar_hambre",
      rule: "AJ-HAMBRE-01",
      title: "Mucha hambre: más volumen, no menos comida",
      message: `${a.action === "ninguna" ? a.message + " " : ""}${HUNGER_TEXT}`,
      review: ["verduras y papa", "frutas", "proteína en cada comida", "fibra"],
    };
  return { ...a, hunger: HUNGER_TEXT };
}

function baseAdjustment(i: WeeklyInput): Adjustment {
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
      message: `Estás en el diet break de fin de año: se come en mantenimiento y no se ajusta nada hasta el ${Number(V.diet_break_diciembre.fin.split("-")[1])} de enero.`,
    };

  // Pausa de dieta en curso (AJ-PAUSA-01/02/03): las semanas elegidas (2 por
  // defecto) en mantenimiento y, al terminar, aviso para retomar
  // (AJ-PAUSA-FIN-01). La del modo viaje termina en su fecha (VIAJE-FIN-01).
  if (i.dietBreak && i.phase === "mantenimiento") {
    const weeks = breakWeeks(i.dietBreak.weeks);
    if (i.dietBreak.reason === "viaje")
      return i.dietBreak.ended
        ? {
            ...base,
            action: "transicion",
            rule: "VIAJE-FIN-01",
            transitionTo: i.dietBreak.resumePhase,
            transitionKcal: "retomar",
            resumeKcal: i.dietBreak.resumeKcal,
            title: "Volviste del viaje",
            message:
              "Toca volver a tu plan con las calorías de antes del viaje; confírmalo cuando estés listo.",
          }
        : {
            ...base,
            action: "ninguna",
            rule: "VIAJE-01",
            title: "Modo viaje",
            message:
              "Comes en mantenimiento y no se ajusta nada hasta que vuelvas.",
          };
    if (i.dietBreak.weeksIn >= weeks)
      return {
        ...base,
        action: "transicion",
        rule: "AJ-PAUSA-FIN-01",
        transitionTo: i.dietBreak.resumePhase,
        transitionKcal: "retomar",
        resumeKcal: i.dietBreak.resumeKcal,
        title: "Terminó tu pausa de dieta",
        message: `Cumpliste las ${weeks} semanas en mantenimiento. Toca retomar el plan con las calorías de antes de la pausa; confírmalo cuando estés listo.`,
      };
    return {
      ...base,
      action: "ninguna",
      rule: "AJ-PAUSA-01",
      title: `Pausa de dieta: semana ${i.dietBreak.weeksIn + 1} de ${weeks}`,
      message: `Comes en mantenimiento y no se ajusta nada. Al cumplir ${weeks} semanas te aviso para retomar el plan.`,
    };
  }

  // Transiciones (§7.5), antes que el ritmo.
  const T = fatThresholds(i.sex);
  const inDeficit = i.phase === "deficit_moderado";
  if (inDeficit && i.bodyFatPct !== null && i.bodyFatPct <= T.idealMax)
    return {
      ...base,
      action: "transicion",
      rule: "AJ-TRANS-REV-01",
      transitionTo: "reverse_diet",
      transitionKcal: "reverse",
      title: "Llegaste a tu meta de grasa",
      message: `Con ${fmt(i.bodyFatPct)} % de grasa toca dejar el déficit: reverse diet (subir calorías por escalones, casi todo en carbohidratos) y después crecimiento limpio.`,
    };
  if (inDeficit && i.aggressive && i.weekNumber > V.agresivo.semanas)
    return {
      ...base,
      action: "transicion",
      rule: "AJ-TRANS-AGR-01",
      transitionTo: "reverse_diet",
      transitionKcal: "reverse",
      title: `Terminaron tus ${V.agresivo.semanas} semanas de déficit agresivo`,
      message: `El déficit agresivo dura ${V.agresivo.semanas} semanas fijas. Toca salir subiendo calorías de a poco (reverse diet), casi todo en carbohidratos, hasta tu nuevo mantenimiento.`,
    };
  if (
    i.phase === "crecimiento_limpio" &&
    i.bodyFatPct !== null &&
    i.bodyFatPct >= T.growthTop
  )
    return {
      ...base,
      action: "transicion",
      rule: "AJ-TRANS-CREC-01",
      transitionTo: "deficit_moderado",
      title: "Toca un bloque corto de déficit",
      message: `Llegaste a ${fmt(i.bodyFatPct)} % de grasa en crecimiento: un bloque corto de déficit te devuelve al ${T.ideal[0]}–${T.ideal[1]} %.`,
    };
  if (
    i.phase === "reverse_diet" &&
    i.calories != null &&
    i.maintenanceKcal != null &&
    i.calories >= i.maintenanceKcal
  ) {
    const grow =
      i.primaryGoal === "ganancia_muscular" &&
      i.bodyFatPct !== null &&
      i.bodyFatPct < T.growthBelow;
    return {
      ...base,
      action: "transicion",
      rule: "AJ-TRANS-MANT-01",
      transitionTo: grow ? "crecimiento_limpio" : "mantenimiento",
      transitionKcal: grow ? "crecimiento" : "mantenimiento",
      title: grow
        ? "Llegaste a tu mantenimiento: puedes pasar a crecimiento limpio"
        : "Llegaste a tu nuevo mantenimiento",
      message: grow
        ? `Ya comes tu mantenimiento (${i.maintenanceKcal.toLocaleString("es-ES")} kcal) y estás bajo el ${T.growthBelow} % de grasa: toca crecimiento limpio, con un superávit pequeño.`
        : `Ya comes tu mantenimiento (${i.maintenanceKcal.toLocaleString("es-ES")} kcal): termina la reverse diet y te quedas en mantenimiento.`,
    };
  }
  // Hambre alta y un déficit largo: pausa de dieta (§7.4).
  if (
    inDeficit &&
    (i.hungerHighWeeks ?? 0) >= V.hambre_alta_semanas &&
    i.weekNumber > V.pausa_dieta_tras_semanas_deficit
  )
    return {
      ...base,
      action: "transicion",
      rule: "AJ-PAUSA-01",
      transitionTo: "mantenimiento",
      transitionKcal: "mantenimiento",
      title: "Una pausa de dieta te vendría bien",
      message: `Llevas ${i.weekNumber} semanas en déficit y ${i.hungerHighWeeks} con hambre alta. Una pausa de ${V.pausa_dieta_semanas} semanas en mantenimiento baja el hambre y te devuelve energía; al terminar te aviso para retomar el déficit.`,
    };

  // Pausa de dieta sin hambre (2026.12.27), siempre como propuesta: cada
  // `pausa_dieta_tras_semanas_deficit` semanas si empezó con mucha grasa
  // (AJ-PAUSA-02), y para todos al llegar a `pausa_dieta_continuo_max_semanas`
  // seguidas (AJ-PAUSA-03). Con «Ahora no» vuelve 12 semanas después.
  const pause = inDeficit && !i.aggressive ? planned(i) : null;
  if (pause) return { ...base, ...pause };

  if (i.weekNumber <= 1)
    return {
      ...base,
      action: "ninguna",
      rule: "AJ-SEM1-01",
      title: "Semana 1: todavía no se ajusta",
      message: `Es normal subir ${dec(V.agua_glucogeno_inicio_kg[0]!)}–${dec(V.agua_glucogeno_inicio_kg[1]!)} kg de agua por los carbohidratos y por volver a entrenar. El primer ajuste se decide la semana que viene.`,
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
      message: `${rateText}Tus cargas bajaron ${L.semanas} semanas seguidas: quita la sesión de intervalos y revisa el sueño, los carbohidratos y el tamaño del déficit.`,
      review: ["sueño", "carbohidratos", "tamaño del déficit"],
    };

  const ritmoMax =
    (reglas.valores.ritmo_max_pct_peso_semana / 100) * i.weightKg;
  // §7.4: «pierde menos de ~0,25 % del peso por semana».
  const minRate = (A.ritmo_min_pct_semana / 100) * i.weightKg;

  if (i.phase === "reverse_diet") {
    if (rate > -minRate)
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

  if (i.phase === "crecimiento_limpio" && i.experience !== undefined) {
    // AJ-CREC-NIVEL-01: tendencia de 2 semanas contra la meta del nivel.
    if (i.avgTwoWeeksAgo == null || i.avgCurrent === null)
      return {
        ...base,
        action: "sin_datos",
        rule: "AJ-CREC-NIVEL-01",
        title: `Faltan ${V.ajuste_dieta_cada_semanas} semanas de pesos`,
        message: `En crecimiento se ajusta cada ${V.ajuste_dieta_cada_semanas} semanas con la tendencia del peso. Pésate casi todos los días para tener el promedio.`,
      };
    const weeks = V.ajuste_dieta_cada_semanas;
    const gainPct =
      ((i.avgCurrent - i.avgTwoWeeksAgo) / weeks / i.weightKg) * 100;
    const level = growthLevel(i.experience);
    const [lo, hi] = growthBandPctWeek(level);
    const step = V.crecimiento_kcal_paso;
    const trend = `En ${weeks} semanas tu promedio ${gainPct >= 0 ? "subió" : "bajó"} ${fmt(Math.abs(i.avgCurrent - i.avgTwoWeeksAgo), 2)} kg (${fmt(gainPct, 2)} % por semana); la meta para tu nivel (${level}) es ${fmt(lo, 2)}–${fmt(hi, 2)} %. `;
    if (gainPct < lo)
      return {
        ...base,
        action: "subir_kcal",
        rule: "AJ-CREC-NIVEL-01",
        kcalDelta: step,
        macro: "carbohidratos",
        title: `Sube ${step} kcal`,
        message: `${trend}Vas por debajo: suma ${step} kcal en carbohidratos.`,
      };
    if (gainPct > hi)
      return {
        ...base,
        action: "bajar_kcal",
        rule: "AJ-CREC-NIVEL-01",
        kcalDelta: -step,
        macro: "carbohidratos",
        title: `Baja ${step} kcal`,
        message: `${trend}Subes más rápido de lo planeado: quita ${step} kcal de carbohidratos.`,
      };
    return {
      ...base,
      action: "ninguna",
      rule: "AJ-CREC-NIVEL-01",
      title: "Vas en el ritmo de tu nivel",
      message: `${trend}No se cambia nada.`,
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

  if (
    i.phase === "recomposicion" &&
    i.strengthUp &&
    i.waistChange != null &&
    i.waistChange < 0 &&
    Math.abs(rate) < minRate
  )
    return {
      ...base,
      action: "ninguna",
      rule: "AJ-RECOMP-01",
      title: "La recomposición está funcionando",
      message: `${rateText}El peso se mantiene, tu fuerza sube y la cintura bajó ${fmt(-i.waistChange)} cm: no se cambia nada.`,
    };

  if (!inDeficit)
    return {
      ...base,
      action: "ninguna",
      rule: "AJ-OK-01",
      title: "Sin cambios",
      message: `${rateText}En ${i.phase === "recomposicion" ? "recomposición" : "mantenimiento"} el peso se queda estable; el progreso se ve en la cintura, las fotos y las cargas.`,
    };

  if (rate > ritmoMax && i.weekNumber > V.ritmo_max_semanas_iniciales)
    return {
      ...base,
      action: "subir_kcal",
      rule: "AJ-RAPIDO-01",
      kcalDelta: A.kcal_paso,
      macro: "carbohidratos",
      title: `Vas muy rápido: +${A.kcal_paso} kcal`,
      message: `${rateText}Es más del ${dec(V.ritmo_max_pct_peso_semana)} % de tu peso por semana (${fmt(ritmoMax, 2)} kg): sube ${A.kcal_paso} kcal en carbohidratos para no perder músculo.`,
    };

  if (rate < minRate) {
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
        message: `${rateText}Vas más lento de ${fmt(minRate, 2)} kg por semana (${fmt(A.ritmo_min_pct_semana, 2)} % de tu peso) y caminas ~${i.stepsAvg.toLocaleString("es-ES")} pasos de ${i.stepsGoal.toLocaleString("es-ES")}. Llegar a tu meta es el primer ajuste, antes de comer menos.`,
        review: ["pasos diarios"],
      };
    if (!i.extraStepsActive)
      return {
        ...base,
        action: "subir_gasto",
        rule: "AJ-LENTO-PASOS-01",
        stepsDelta: A.pasos_extra,
        title: `Suma ${A.pasos_extra.toLocaleString("es-ES")} pasos al día`,
        message: `${rateText}Vas más lento de ${fmt(minRate, 2)} kg por semana (${fmt(A.ritmo_min_pct_semana, 2)} % de tu peso). Antes de comer menos, sube el gasto: tu meta pasa a ${(reglas.valores.pasos_minimos + A.pasos_extra).toLocaleString("es-ES")} pasos.`,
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
      message: `${rateText}Ya subiste los pasos y sigue lento: quita ${A.kcal_paso} kcal de los carbohidratos (último recurso; la grasa no baja de ${Math.round(V.grasa_pct * 100)} %).`,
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
  if (common.length < L.ejercicios_min) return false;
  const keep = 1 - L.caida_pct;
  const down = common.filter(
    (k) => w1.get(k)! < w0.get(k)! * keep && w2.get(k)! < w1.get(k)! * keep,
  ).length;
  return down / common.length > L.mayoria;
}

export { epley } from "./progression";

/* ── Propuesta con el antes y el después (§7.3, §8.4) ──────────────────── */

export type MacroTargets = {
  calories: number;
  carbohydrateG: number;
  fatG: number;
};

export type ProposalContext = {
  targets: MacroTargets;
  maintenanceKcal: number | null;
  /** Piso de la §9.1 (SEG-BMR-01): basal o 1 500/1 200. */
  floorKcal: number;
  /** Datos de la disponibilidad energética guardados con el objetivo. */
  energy: { exerciseKcalPerDay: number; fatFreeMassKg: number } | null;
  stepsGoal: number;
  /** Quién es (sexo, edad, banderas §9.2) para el validador. */
  person?: Omit<LimitPerson, "floorKcal">;
};

export type Proposal =
  | {
      kind: "kcal";
      rule: RuleId;
      before: MacroTargets;
      after: MacroTargets;
      kcalDelta: number;
      macro: "carbohidratos" | "grasa";
      transitionTo?: MethodPhase;
      /** Por qué no se puede aplicar (piso o disponibilidad energética). */
      blocked?: { rule: RuleId; text: string };
    }
  | { kind: "pasos"; rule: RuleId; before: number; after: number };

/**
 * El cambio que propone un ajuste, ya calculado: lo que la persona ve antes
 * de confirmar y lo que se aplica si confirma. Null si no cambia nada.
 * Nunca baja las calorías bajo el piso ni deja la disponibilidad energética
 * bajo el umbral (SEG-BMR-01, SEG-DE-01): en esos casos la propuesta llega
 * bloqueada y lo dice.
 */
export function proposeChange(
  a: Adjustment,
  ctx: ProposalContext,
): Proposal | null {
  if (a.action === "subir_gasto" && a.stepsDelta)
    return {
      kind: "pasos",
      rule: a.rule,
      before: ctx.stepsGoal,
      after: ctx.stepsGoal + a.stepsDelta,
    };
  const now = ctx.targets.calories;
  let delta: number | null = null;
  if (a.action === "subir_kcal" || a.action === "bajar_kcal")
    delta = a.kcalDelta ?? 0;
  else if (a.action === "transicion") {
    if (a.transitionKcal === "retomar" && a.resumeKcal)
      delta = a.resumeKcal - now;
    else if (
      a.transitionKcal === "reverse" ||
      a.transitionTo === "reverse_diet"
    )
      delta = A.kcal_paso;
    else if (a.transitionTo === "deficit_moderado")
      delta = V.deficit_moderado_kcal - V.crecimiento_limpio_kcal;
    else if (a.transitionKcal === "mantenimiento" && ctx.maintenanceKcal)
      delta = ctx.maintenanceKcal - now;
    else if (a.transitionKcal === "crecimiento" && ctx.maintenanceKcal)
      delta = ctx.maintenanceKcal + V.crecimiento_limpio_kcal - now;
  }
  if (delta === null) return null;
  const macro = a.macro ?? "carbohidratos";
  const after = applyKcalDelta(ctx.targets, delta, macro);
  const out: Proposal = {
    kind: "kcal",
    rule: a.rule,
    before: ctx.targets,
    after,
    kcalDelta: delta,
    macro,
    ...(a.transitionTo ? { transitionTo: a.transitionTo } : {}),
  };
  // SEG-VALIDA-01: el ajuste pasa por el validador único. Subir calorías
  // nunca rompe un límite de abajo; bajarlas puede romper el piso, la
  // disponibilidad energética o el «sin déficit» de la §9.2.
  if (delta < 0) {
    const { violations } = validateHardLimits({
      person: {
        sex: null,
        ...ctx.person,
        floorKcal: ctx.floorKcal,
      },
      nutrition: {
        calories: after.calories,
        fatG: after.fatG,
        maintenanceKcal: ctx.maintenanceKcal,
        exerciseKcalPerDay: ctx.energy?.exerciseKcalPerDay ?? null,
        fatFreeMassKg: ctx.energy?.fatFreeMassKg ?? null,
      },
    });
    const v = violations.find((x) => x.blocking);
    if (v)
      return {
        ...out,
        blocked: { rule: v.rule, text: `${v.text} ${v.alternative}` },
      };
  }
  return out;
}

/** Semanas de la pausa: las elegidas dentro de 2–`pausa_dieta_semanas_max`. */
export function breakWeeks(chosen?: number | null): number {
  if (chosen == null || !Number.isFinite(chosen)) return V.pausa_dieta_semanas;
  return Math.min(
    V.pausa_dieta_semanas_max,
    Math.max(V.pausa_dieta_semanas, Math.round(chosen)),
  );
}

/** ¿Empezó el déficit con mucha grasa (AJ-PAUSA-02)? */
export function startedHighFat(
  sex: "masculino" | "femenino" | null | undefined,
  startBodyFatPct: number | null | undefined,
): boolean {
  if (startBodyFatPct == null || !sex) return false;
  const T = V.pausa_dieta_grasa_inicial_pct;
  return startBodyFatPct > (sex === "femenino" ? T.mujeres : T.hombres);
}

/** La pausa planificada que toca esta semana (AJ-PAUSA-02/03), o null. */
function planned(
  i: WeeklyInput,
): Pick<
  Adjustment,
  "action" | "rule" | "transitionTo" | "transitionKcal" | "title" | "message"
> | null {
  const every = V.pausa_dieta_tras_semanas_deficit;
  const declined = i.pauseDeclinedWeek ?? null;
  if (declined !== null && i.weekNumber < declined + every) return null;
  const high = startedHighFat(i.sex, i.startBodyFatPct);
  const rule =
    high && i.weekNumber > every
      ? "AJ-PAUSA-02"
      : i.weekNumber > V.pausa_dieta_continuo_max_semanas
        ? "AJ-PAUSA-03"
        : null;
  if (!rule) return null;
  const weeksText = `${V.pausa_dieta_semanas} semanas (puedes elegir hasta ${V.pausa_dieta_semanas_max})`;
  return {
    action: "transicion",
    rule,
    transitionTo: "mantenimiento",
    transitionKcal: "mantenimiento",
    title: "Te toca una pausa de dieta",
    message:
      rule === "AJ-PAUSA-02"
        ? `Empezaste el déficit con ${fmtPct(i.startBodyFatPct!)} % de grasa y llevas ${i.weekNumber - 1} semanas seguidas. Con un déficit largo, el método propone una pausa en mantenimiento cada ${every} semanas: ${weeksText}. No frena la pérdida de grasa y baja el hambre (ICECAP). Al terminar te aviso para retomar.`
        : `Llevas ${i.weekNumber - 1} semanas seguidas en déficit. El método no recomienda pasar de ${V.pausa_dieta_continuo_max_semanas} semanas seguidas sin parar: una pausa en mantenimiento de ${weeksText}. Al terminar te aviso para retomar.`,
  };
}

const fmtPct = (x: number) =>
  x.toLocaleString("es-ES", { maximumFractionDigits: 1 });
