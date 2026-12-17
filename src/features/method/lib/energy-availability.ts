/**
 * Disponibilidad energética (SEG-DE-01, especificación §9.1, claim NUT-008).
 *
 *   disponibilidad = (calorías − gasto del ejercicio) ÷ kg de masa libre de grasa
 *
 * El piso del basal no protege de comer demasiado poco: no resta el
 * ejercicio, así que da luz verde justo a quien más entrena. Este chequeo sí.
 *
 * Decisiones del dueño (DECISIONS.md, 2026-12-07, puntos 5 y 6):
 * - La masa libre de grasa sale de cualquier % de grasa registrado y se marca
 *   como aproximada. Si el % es una estimación, se le restan
 *   `masa_magra_estimada_resta_puntos_grasa` puntos (el extremo prudente:
 *   más masa magra, la alerta salta antes). Sin % de grasa no se calcula y la
 *   app lo dice: **nunca se infiere solo del peso**.
 * - El gasto sale de los MET del Compendio 2024 (kcal = MET × kg × h). De
 *   relojes o apps cuenta el `reloj_cuenta_pct`.
 *
 * Limitaciones que viajan al aviso: es una señal de alerta, no un
 * diagnóstico (COI 2023: no se mide con precisión fuera del laboratorio), y
 * los umbrales se describieron en mujeres (Sims 2023). Se aplica a todos,
 * diciéndolo.
 *
 * Puro: corre también en el cliente. Todo número sale de `reglas.json`.
 */
import reglas from "../reglas.json";

const V = reglas.valores;

export type MetKey = keyof typeof V.met;

/** El umbral de alerta (kcal por kg de masa libre de grasa y día). */
export const EA_ALERT = V.disponibilidad_energetica_alerta_kcal_kg_mlg;

export type FatFreeMass = {
  kg: number;
  /** Siempre: sale de un % de grasa, no de una medición directa. */
  approximate: true;
  /** El % que se usó, ya con la resta si era una estimación. */
  bodyFatUsedPct: number;
};

/**
 * Masa libre de grasa desde el % registrado. Null sin %: no se inventa.
 */
export function fatFreeMass(input: {
  weightKg: number;
  bodyFatPct: number | null | undefined;
  bodyFatIsEstimate?: boolean;
}): FatFreeMass | null {
  const bf = input.bodyFatPct;
  if (bf == null || !(bf > 0) || bf >= 100 || !(input.weightKg > 0))
    return null;
  const used = input.bodyFatIsEstimate
    ? Math.max(0, bf - V.masa_magra_estimada_resta_puntos_grasa)
    : bf;
  return {
    kg: Math.round(input.weightKg * (1 - used / 100) * 10) / 10,
    approximate: true,
    bodyFatUsedPct: used,
  };
}

export type ExerciseActivity = {
  met: MetKey;
  minutesPerSession: number;
  sessionsPerWeek: number;
};

/** kcal = MET × kg × horas (Compendio 2024), promediado por día. */
export function exerciseKcalPerDay(
  activities: ExerciseActivity[],
  weightKg: number,
): number {
  const weekly = activities.reduce(
    (s, a) =>
      s +
      V.met[a.met] * weightKg * (a.minutesPerSession / 60) * a.sessionsPerWeek,
    0,
  );
  return Math.round(weekly / 7);
}

/** Lo que cuenta de un reloj o una app: el `reloj_cuenta_pct` de lo que dice. */
export function watchKcalCounted(kcal: number): { min: number; max: number } {
  const [lo, hi] = V.reloj_cuenta_pct as [number, number];
  return { min: Math.round(kcal * lo), max: Math.round(kcal * hi) };
}

export type EnergyAvailabilityStatus = "baja" | "adecuada";

export type EnergyAvailabilityResult = {
  /** kcal por kg de masa libre de grasa y día, a un decimal. */
  value: number;
  status: EnergyAvailabilityStatus;
  /** Calorías que harían falta para llegar al umbral. 0 si ya se supera. */
  missingKcal: number;
};

export function classifyEnergyAvailability(
  value: number,
): EnergyAvailabilityStatus {
  return value < EA_ALERT ? "baja" : "adecuada";
}

/**
 * Null cuando falta la masa libre de grasa o una entrada es inválida.
 */
export function calculateEnergyAvailability(input: {
  caloriesTarget: number;
  exerciseKcalPerDay: number;
  fatFreeMassKg: number;
}): EnergyAvailabilityResult | null {
  const { caloriesTarget, exerciseKcalPerDay, fatFreeMassKg } = input;
  if (!(fatFreeMassKg > 0)) return null;
  if (!(caloriesTarget > 0)) return null;
  if (!(exerciseKcalPerDay >= 0)) return null;
  const value = (caloriesTarget - exerciseKcalPerDay) / fatFreeMassKg;
  return {
    value: Math.round(value * 10) / 10,
    status: classifyEnergyAvailability(value),
    missingKcal: Math.max(
      0,
      Math.ceil(EA_ALERT * fatFreeMassKg + exerciseKcalPerDay - caloriesTarget),
    ),
  };
}

/**
 * Calorías mínimas para no quedar bajo el umbral, dado el gasto del
 * ejercicio: el piso que sí descuenta el entrenamiento.
 */
export function minimumCaloriesForEnergyAvailability(
  fatFreeMassKg: number,
  exerciseKcalPerDay: number,
): number | null {
  if (!(fatFreeMassKg > 0) || !(exerciseKcalPerDay >= 0)) return null;
  return Math.ceil(EA_ALERT * fatFreeMassKg + exerciseKcalPerDay);
}

// ─────────────────────────────── del perfil a las actividades

/**
 * Palabras de `sportDetail` → MET del Compendio. Solo lo inequívoco; lo que
 * no coincide queda «sin estimar» y la app lo dice.
 */
const SPORT_WORDS: [RegExp, MetKey][] = [
  [/p[aá]del/i, "padel"],
  [/tenis/i, "tenis"],
  [/f[uú]tbol|futbol|fut\b|mejenga/i, "futbol_casual"],
  [/baloncesto|basket|b[aá]squet/i, "baloncesto"],
  [/bici|ciclismo|spinning/i, "bici_estatica"],
  [/el[ií]ptica/i, "eliptica_moderada"],
  [/correr|trotar|running|carrera/i, "correr_8_kmh"],
  [/caminar|caminata/i, "caminata_5_6_kmh"],
];

/** El MET del deporte de la persona (pregunta 15), si su nombre es inequívoco. */
export function sportMet(
  sport: "ninguno" | "cardio" | "deporte" | "correr" | undefined,
  detail: string | undefined,
): MetKey | null {
  if (!sport || sport === "ninguno") return null;
  const text = `${detail ?? ""} ${sport === "correr" ? "correr" : ""}`;
  return SPORT_WORDS.find(([re]) => re.test(text))?.[1] ?? null;
}

export type ExerciseEstimate = {
  kcalPerDay: number;
  activities: ExerciseActivity[];
  /** Lo que se usó como aproximación o no se pudo estimar, dicho al usuario. */
  notes: string[];
};

/**
 * Gasto medio diario del ejercicio con lo que dice el perfil: pesas
 * (`pesas_8_15_reps`) por los días y minutos de sesión, y el deporte si su
 * nombre corresponde a un MET del Compendio.
 */
export function estimateExercise(input: {
  weightKg: number;
  trainingDaysPerWeek?: number | null;
  sessionMinutes?: number | null;
  sport?: "ninguno" | "cardio" | "deporte" | "correr";
  sportDetail?: string;
  sportDaysPerWeek?: number;
  /** Minutos habituales del deporte; sin dato, los de la sesión de pesas. */
  sportMinutes?: number | null;
  /**
   * Lo que marca un reloj o una app (kcal por día). Si está, reemplaza la
   * estimación con MET. Cuenta el `reloj_cuenta_pct`; para la alerta se usa
   * el extremo alto, que la hace saltar antes (lo prudente).
   */
  watchKcalPerDay?: number | null;
}): ExerciseEstimate {
  const activities: ExerciseActivity[] = [];
  const notes: string[] = [];
  if (input.watchKcalPerDay != null && input.watchKcalPerDay > 0) {
    const counted = watchKcalCounted(input.watchKcalPerDay);
    const [lo, hi] = (V.reloj_cuenta_pct as [number, number]).map((x) =>
      Math.round(x * 100),
    );
    notes.push(
      `El gasto del ejercicio sale de tu reloj o app (~${input.watchKcalPerDay} kcal al día). Contamos el ${lo}–${hi} % (${counted.min}–${counted.max} kcal), porque suelen sobreestimar; para esta alerta usamos ${counted.max}, lo prudente.`,
    );
    return { kcalPerDay: counted.max, activities, notes };
  }
  const days = input.trainingDaysPerWeek ?? 0;
  const minutes = input.sessionMinutes ?? null;
  if (days > 0) {
    if (minutes)
      activities.push({
        met: "pesas_8_15_reps",
        minutesPerSession: minutes,
        sessionsPerWeek: days,
      });
    else
      notes.push(
        "No sabemos cuánto dura tu sesión de pesas: su gasto no se pudo estimar.",
      );
  }
  const sportDays = input.sportDaysPerWeek ?? 0;
  if (input.sport && input.sport !== "ninguno" && sportDays > 0) {
    const met = sportMet(input.sport, input.sportDetail);
    const sportMinutes = input.sportMinutes ?? minutes;
    if (met && sportMinutes) {
      activities.push({
        met,
        minutesPerSession: sportMinutes,
        sessionsPerWeek: sportDays,
      });
      const approx = (V.met_aproximados as Record<string, string>)[met];
      const name = input.sportDetail?.trim() || "deporte";
      notes.push(
        `El gasto de tu ${name} usa ${input.sportMinutes ? `${input.sportMinutes} min por sesión` : "la duración de tu sesión de pesas (dinos cuánto dura tu deporte para afinarlo)"} (MET ${String(V.met[met]).replace(".", ",")}, Compendio 2024)${approx ? `; ${approx.charAt(0).toLowerCase()}${approx.slice(1)}` : "."}`,
      );
    } else
      notes.push(
        "No pudimos estimar el gasto de tu deporte o cardio: si es mucho, la disponibilidad energética real es más baja que la calculada.",
      );
  }
  return {
    kcalPerDay: exerciseKcalPerDay(activities, input.weightKg),
    activities,
    notes,
  };
}
