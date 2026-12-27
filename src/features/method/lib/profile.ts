/**
 * Las respuestas del cuestionario del método que viven en
 * `profiles.method_profile`. Ver la migración 20261125000000.
 */
import { z } from "zod";
import { NOTES_MAX_LENGTH, notesAnalysisSchema } from "./notes";
import { safetyStatus } from "./safety";
import reglas from "../reglas.json";

const KDOQI = reglas.valores.proteina_renal_kdoqi_g_kg as Record<
  string,
  number[]
>;

export const SPORTS = [
  { id: "ninguno", label: "Solo pesas" },
  { id: "cardio", label: "Pesas y cardio" },
  { id: "deporte", label: "Pesas y un deporte" },
  { id: "correr", label: "Pesas y correr (carrera)" },
] as const;

export const LAGGING = [
  { id: "ninguno", label: "Ninguno en especial" },
  { id: "brazos", label: "Brazos" },
  { id: "torso_v", label: "Hombros y espalda (torso en V)" },
  { id: "pierna_gluteo", label: "Pierna y glúteo" },
] as const;

// ──────────────────────────────── formato 2 (especificación §3 y §12)

/** Pregunta 6. El objetivo se comparte entre la rutina y la dieta (§3.0). */
export const GOALS = [
  { id: "perder_grasa", label: "Perder grasa" },
  { id: "recomposicion", label: "Recomposición" },
  { id: "ganar_musculo", label: "Ganar músculo" },
  { id: "ganar_fuerza", label: "Ganar fuerza" },
  { id: "rendimiento", label: "Rendimiento en un deporte" },
  { id: "salud", label: "Salud general" },
] as const;
export type Goal = (typeof GOALS)[number]["id"];

/**
 * Pregunta 8. Los ids son las claves de `series_semanales_por_experiencia`
 * en `reglas.json`, para que el motor de rutina (paso 5) los lea tal cual.
 */
export const EXPERIENCE = [
  { id: "menos_6_meses", label: "Nunca o menos de 6 meses" },
  { id: "6_24_meses", label: "De 6 a 24 meses, con constancia" },
  { id: "2_5_anos", label: "De 2 a 5 años" },
  { id: "mas_5_anos", label: "Más de 5 años" },
] as const;
export type Experience = (typeof EXPERIENCE)[number]["id"];

export const WEEKDAYS = [
  { id: "lun", label: "Lunes", short: "L" },
  { id: "mar", label: "Martes", short: "K" },
  { id: "mie", label: "Miércoles", short: "M" },
  { id: "jue", label: "Jueves", short: "J" },
  { id: "vie", label: "Viernes", short: "V" },
  { id: "sab", label: "Sábado", short: "S" },
  { id: "dom", label: "Domingo", short: "D" },
] as const;
export type Weekday = (typeof WEEKDAYS)[number]["id"];

/** Pregunta 13: zonas de la especificación. */
export const INJURY_ZONES = [
  { id: "hombro", label: "Hombro" },
  { id: "codo", label: "Codo" },
  { id: "muneca", label: "Muñeca" },
  { id: "espalda_baja", label: "Espalda baja" },
  { id: "rodilla", label: "Rodilla" },
  { id: "cadera", label: "Cadera" },
  { id: "otra", label: "Otra" },
] as const;
export type InjuryZone = (typeof INJURY_ZONES)[number]["id"];

/** Pregunta 14: hasta `prioridades_max` grupos (reglas.json). */
export const PRIORITY_GROUPS = [
  { id: "pecho", label: "Pecho" },
  { id: "espalda", label: "Espalda" },
  { id: "hombros", label: "Hombros" },
  { id: "brazos", label: "Brazos" },
  { id: "gluteo", label: "Glúteo" },
  { id: "pierna", label: "Pierna" },
  { id: "abdomen", label: "Abdomen" },
] as const;
export type PriorityGroup = (typeof PRIORITY_GROUPS)[number]["id"];

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

/** Bloque de seguridad S1–S6 (§3.3). `undefined` = sin responder. */
export const safetySchema = z.object({
  s1: z.boolean().optional(),
  s2: z.boolean().optional(),
  s3: z.boolean().optional(),
  s4: z.boolean().optional(),
  s5: z.boolean().optional(),
  s6: z.boolean().optional(),
});
export type SafetyAnswers = z.infer<typeof safetySchema>;

/**
 * Casos especiales de S1/S2 (§9.2). Solo se pregunta si marcó S1 o S2, con
 * casillas y sin pedir detalles. «otra» = plan prudente sin caso especial.
 */
export const MEDICAL_CONDITIONS = [
  {
    id: "diabetes_hipoglucemiantes",
    label: "Diabetes con insulina o sulfonilureas",
    hint: "Por ejemplo glibenclamida o glimepirida.",
  },
  { id: "hipertension", label: "Presión alta (hipertensión)" },
  { id: "renal", label: "Enfermedad de los riñones" },
  { id: "otra", label: "Otra, o prefiero no decir" },
] as const;
export type MedicalCondition = (typeof MEDICAL_CONDITIONS)[number]["id"];

export const methodProfileSchema = z.object({
  /** 2 = formato de la especificación §3 (paso 3, dic 2026). */
  formatVersion: z.literal(2).optional(),
  goal: z.enum(GOALS.map((g) => g.id) as [Goal, ...Goal[]]).optional(),
  /**
   * Solo si la persona eligió que el cambio de objetivo NO se aplicara a la
   * dieta (§3.0: «preguntar si aplicarlo al otro»). Sin valor, la rutina
   * usa `goal`.
   */
  routineGoal: z.enum(GOALS.map((g) => g.id) as [Goal, ...Goal[]]).optional(),
  /** Pregunta 7. */
  pace: z.enum(["sostenible", "rapido"]).optional(),
  experience: z
    .enum(EXPERIENCE.map((e) => e.id) as [Experience, ...Experience[]])
    .optional(),
  /** Pregunta 10: qué días puede entrenar. */
  trainingDays: z
    .array(z.enum(WEEKDAYS.map((d) => d.id) as [Weekday, ...Weekday[]]))
    .max(7)
    .optional(),
  /** Pregunta 12, primera parte. El inventario vive en su tabla. */
  location: z.enum(["gimnasio", "casa", "ambos"]).optional(),
  /** Pregunta 13. `[]` = «Ninguna». */
  injuryZones: z
    .array(
      z.enum(INJURY_ZONES.map((z) => z.id) as [InjuryZone, ...InjuryZone[]]),
    )
    .max(7)
    .optional(),
  /** Movimientos que molestan, con sus palabras. */
  injuryMovements: z.string().max(300).optional(),
  /** Pregunta 14. `[]` = «Equilibrado». */
  priorities: z
    .array(
      z.enum(
        PRIORITY_GROUPS.map((g) => g.id) as [PriorityGroup, ...PriorityGroup[]],
      ),
    )
    .max(2)
    .optional(),
  /** Pregunta 15: días por semana e intensidad del cardio o deporte. */
  sportDaysPerWeek: z.number().int().min(1).max(7).optional(),
  sportIntensity: z.enum(["baja", "moderada", "alta"]).optional(),
  /**
   * Pregunta 15: qué días juega o hace su deporte (opcional). Con ellos el
   * deporte se suma en esos días (§4.6) y no va pierna pesada el día antes.
   */
  sportWeekdays: z
    .array(z.enum(WEEKDAYS.map((d) => d.id) as [Weekday, ...Weekday[]]))
    .max(7)
    .optional(),
  /** Pregunta 16: tipo de trabajo (los pasos viven en `daily_steps`). */
  job: z.enum(["sentado", "de_pie", "fisico"]).optional(),
  /** Pregunta 18: horario de despertar, entreno y sueño. */
  schedule: z
    .object({
      wake: hhmm.optional(),
      train: hhmm.optional(),
      sleep: hhmm.optional(),
    })
    .optional(),
  /** Pregunta 5: «No sé» (se estima después con medidas o la guía visual). */
  bodyFatUnknown: z.boolean().optional(),
  /**
   * Pregunta 5: de dónde sale el % de grasa. Todo menos DEXA es una
   * estimación (bioimpedancia, cinta con cuello y cintura —método de la
   * Marina— u otro) y activa la zona límite de BIA-01 cerca de los umbrales.
   */
  bodyFatMethod: z.enum(["bia", "marina", "dexa", "otro"]).optional(),
  /** Pregunta 20: marcas actuales en 2–3 ejercicios. */
  marks: z
    .array(
      z.object({
        exercise: z.string().trim().min(1).max(60),
        kg: z.number().min(0).max(500),
        reps: z.number().int().min(1).max(50),
      }),
    )
    .max(3)
    .optional(),
  /** Pregunta 21. */
  exercisesLiked: z.string().max(200).optional(),
  exercisesDisliked: z.string().max(200).optional(),
  /** Pregunta 22 (las horas son `sleepHours`). */
  sleepQuality: z.enum(["buena", "regular", "mala"]).optional(),
  /** Pregunta 28: bebidas por semana. */
  alcoholPerWeek: z.number().int().min(0).max(60).optional(),
  /**
   * §4.3: % de las calorías en grasa (dentro de `grasa_rango_pct`). Sin
   * valor, el del método. El motor lo vuelve a acotar.
   */
  fatPreferencePct: z.number().min(0).max(100).optional(),
  /** §4.3: peso meta (opcional), para la proteína con mucha grasa. */
  goalWeightKg: z.number().min(30).max(300).optional(),
  /** Pregunta 15: minutos habituales del deporte o cardio. */
  sportMinutes: z.number().int().min(10).max(300).optional(),
  /** Decisión 6: kcal diarias de ejercicio que marca un reloj o una app. */
  watchExerciseKcalPerDay: z.number().min(0).max(3000).optional(),
  // §6.4: preguntas extra, todas opcionales.
  trainingStyle: z.enum(["maquinas", "libre", "mixto"]).optional(),
  sessionStyle: z.enum(["cortas", "largas", "indistinto"]).optional(),
  fearedExercises: z.string().max(200).optional(),
  typicalMeals: z.string().max(300).optional(),
  cycleTracking: z.boolean().optional(),
  chronotype: z.enum(["manana", "noche", "indistinto"]).optional(),
  motivation: z
    .enum(["salud", "estetica", "rendimiento", "confianza"])
    .optional(),
  /** S1–S6. Ver `safety.ts`. */
  safety: safetySchema.optional(),
  safetyAnsweredAt: z.string().optional(),
  /**
   * Confirmó que tiene aprobación médica para entrenar (§9.2, S3/S4/S5).
   * Se borra si vuelve a marcar una de esas.
   */
  medicalClearanceAt: z.string().optional(),
  /** S1/S2: cuál de los casos especiales de la §9.2 aplica (SEG-PRUDENTE-01). */
  medicalConditions: z
    .array(
      z.enum(
        MEDICAL_CONDITIONS.map((c) => c.id) as [
          MedicalCondition,
          ...MedicalCondition[],
        ],
      ),
    )
    .max(4)
    .optional(),
  /**
   * S6: «modo sin números» (SEG-SINNUM-01). Se activa solo con S6; la
   * persona puede apagarlo (false). Sin valor, encendido si S6 = sí.
   */
  noNumbersMode: z.boolean().optional(),
  /**
   * Enfermedad renal (SEG-RENAL-01): la proteína por kg que indicó su médico
   * o nutricionista. La app no la calcula; solo la acota a los rangos de
   * KDOQI 2020.
   */
  renalProteinGKg: z
    .number()
    .min(Math.min(...Object.values(KDOQI).flat()))
    .max(Math.max(...Object.values(KDOQI).flat()))
    .optional(),
  /** Cuándo confirmó cada cuestionario («Esto entendí de ti»). */
  confirmedAt: z
    .object({
      registro: z.string().optional(),
      rutina: z.string().optional(),
      dieta: z.string().optional(),
    })
    .optional(),

  // ──────────────────────────────── formato 1 (Guía de personalización)
  justFinishedDeficit: z.boolean().optional(),
  tracksMacros: z.boolean().optional(),
  sleepHours: z.number().min(3).max(12).optional(),
  stress: z.enum(["bajo", "medio", "alto"]).optional(),
  sessionMinutes: z.number().int().min(20).max(120).optional(),
  sport: z.enum(["ninguno", "cardio", "deporte", "correr"]).optional(),
  lagging: z.enum(["ninguno", "brazos", "torso_v", "pierna_gluteo"]).optional(),
  /** Guía §2.1: en qué fase está hoy y desde hace cuántos meses. */
  currentPhase: z
    .enum(["deficit", "mantenimiento", "volumen", "ninguna"])
    .optional(),
  phaseSinceMonths: z.number().min(0).max(240).optional(),
  /** «A veces» no habilita el déficit agresivo: solo «sí». */
  macrosTracking: z.enum(["si", "no", "a_veces"]).optional(),
  /** Se compromete a la cuota de pasos (10 000; 8000 desde los 60): decide el factor (Guía §4). */
  stepsCommitment: z.boolean().optional(),
  equipment: z
    .enum(["gym_completo", "basico", "mancuernas", "casa"])
    .optional(),
  /** Con sus palabras («me duele la rodilla»). */
  injuries: z.string().max(300).optional(),
  /** Lesiones como lista corta («rodilla», «hombro»). */
  injuryList: z.array(z.string().max(40)).max(10).optional(),
  sportDetail: z.string().max(120).optional(),
  cooking: z.enum(["meal_prep", "diario", "no_cocina"]).optional(),
  eatingOut: z.enum(["nunca", "a_veces", "seguido"]).optional(),
  budget: z.enum(["bajo", "medio", "sin_limite"]).optional(),
  /** Guía §2.2 (opcionales). */
  weightTrend: z.enum(["bajando", "estable", "subiendo"]).optional(),
  eventDate: z.string().max(10).optional(),
  eventLabel: z.string().max(80).optional(),
  /**
   * Guía §2.3 y §9: con cualquiera de estos solo información general y
   * derivar a un profesional; nunca un plan con déficit.
   */
  medical: z
    .object({
      pregnant: z.boolean().optional(),
      eatingDisorder: z.boolean().optional(),
      medication: z.boolean().optional(),
      condition: z.boolean().optional(),
    })
    .optional(),
  /** Meta de pasos tras un ajuste semanal (+2500) y desde cuándo. */
  stepsGoal: z.number().int().min(0).max(40000).optional(),
  stepsGoalSince: z.string().optional(),
  /**
   * «Ahora no» a una pausa de dieta propuesta (AJ-PAUSA-0x): en qué racha de
   * déficit (fecha de inicio) y en qué semana. Se vuelve a proponer
   * `pausa_dieta_tras_semanas_deficit` semanas después.
   */
  pauseDeclined: z
    .object({ streakStart: z.string(), week: z.number().int().min(1) })
    .optional(),
  /** Avisos del coach (Guía §14.5); sin respuesta, encendidos. */
  proactive: z.boolean().optional(),
  /** Día (YYYY-MM-DD) en que cerró el aviso: no vuelve hasta mañana. */
  proactiveSeen: z.string().optional(),
  /**
   * El texto de las tarjetas del inicio que redactó el modelo rápido
   * (§7.2), para no llamarlo en cada visita. `key` cambia si cambia algún
   * dato de las tarjetas; entonces se redacta de nuevo.
   */
  coachCards: z
    .object({
      date: z.string(),
      key: z.string(),
      items: z
        .array(
          z.object({
            id: z.string().max(40),
            title: z.string().max(120),
            text: z.string().max(400),
          }),
        )
        .max(5),
    })
    .optional(),
  /**
   * El escalón de carga por equipo (§7.1), si la persona cambió el de por
   * defecto (`incrementos_carga`): parámetro de producto, no evidencia.
   */
  loadSteps: z
    .object({
      barra: z.number().positive().optional(),
      mancuernas: z.number().positive().optional(),
      maquina: z.number().positive().optional(),
    })
    .optional(),
  answeredAt: z.string().optional(),
  /** Cuándo respondió las preguntas de fase; solo ellas lo actualizan. */
  phaseAnsweredAt: z.string().optional(),
  /** «Notas para la IA», con sus palabras. Ver `notes.ts`. */
  notes: z.string().max(NOTES_MAX_LENGTH).optional(),
  notesAnalysis: notesAnalysisSchema.optional(),
});

export type MethodProfile = z.infer<typeof methodProfileSchema>;

/**
 * Nunca lanza: una respuesta rota vale lo mismo que no haber respondido.
 * Devuelve siempre el formato 2: las respuestas del formato viejo se
 * convierten (`upgradeMethodProfile`) y nadie tiene que volver a darlas.
 */
export function parseMethodProfile(value: unknown): MethodProfile {
  const parsed = methodProfileSchema.safeParse(value ?? {});
  if (parsed.success) return upgradeMethodProfile(parsed.data);
  // Un análisis viejo o roto no se lleva consigo el resto de respuestas.
  if (value && typeof value === "object") {
    const rest: Record<string, unknown> = { ...value };
    delete rest.notesAnalysis;
    const retry = methodProfileSchema.safeParse(rest);
    if (retry.success) return upgradeMethodProfile(retry.data);
  }
  return upgradeMethodProfile({});
}

/** Lesiones de la lista vieja (texto libre → palabras) a las zonas de §3.1. */
const LEGACY_ZONE: Record<string, InjuryZone> = {
  hombro: "hombro",
  codo: "codo",
  muñeca: "muneca",
  "espalda baja": "espalda_baja",
  rodilla: "rodilla",
  cadera: "cadera",
};

const LEGACY_PRIORITIES: Record<string, PriorityGroup[]> = {
  ninguno: [],
  brazos: ["brazos"],
  torso_v: ["hombros", "espalda"],
  pierna_gluteo: ["pierna", "gluteo"],
};

/**
 * Formato 1 → formato 2, sin preguntar de nuevo lo que ya se respondió.
 * Idempotente: solo llena lo que falta, nunca pisa una respuesta nueva.
 *
 * Lo que no se puede deducir con seguridad queda sin responder y se pregunta:
 * - S4 y S5 no existían.
 * - S6 se reescribió más amplio («relación difícil con la comida») que el
 *   viejo «trastorno de la conducta alimentaria». Un «sí» viejo sigue siendo
 *   «sí»; un «no» viejo no responde la pregunta nueva, así que se vuelve a
 *   hacer (lo más prudente, §9).
 */
export function upgradeMethodProfile(p: MethodProfile): MethodProfile {
  if (p.formatVersion === 2) return p;
  const next: MethodProfile = { ...p, formatVersion: 2 };
  // Con `answeredAt`, las casillas sin marcar del formulario viejo eran «no».
  const answeredOld = Boolean(p.answeredAt);

  if (!next.safety && (p.medical || answeredOld)) {
    const m = p.medical ?? {};
    next.safety = {
      s1: Boolean(m.condition),
      s2: Boolean(m.medication),
      s3: Boolean(m.pregnant),
      ...(m.eatingDisorder ? { s6: true } : {}),
    };
  }

  if (next.priorities === undefined && p.lagging)
    next.priorities = LEGACY_PRIORITIES[p.lagging];

  if (next.injuryZones === undefined) {
    const list = p.injuryList ?? [];
    if (list.length > 0) {
      const zones = new Set<InjuryZone>();
      for (const z of list) zones.add(LEGACY_ZONE[z] ?? "otra");
      next.injuryZones = [...zones];
      if (!next.injuryMovements && p.injuries?.trim())
        next.injuryMovements = p.injuries.trim();
    } else if (answeredOld && p.injuries !== undefined && !p.injuries.trim()) {
      // Respondió el cuestionario viejo y dejó vacío «Lesiones o molestias».
      next.injuryZones = [];
    }
  }

  if (next.location === undefined && p.equipment)
    next.location =
      p.equipment === "gym_completo" || p.equipment === "basico"
        ? "gimnasio"
        : "casa";

  return next;
}

/**
 * Días que vale «acabo de terminar un déficit». El reverse diet sube por
 * escalones cada 1–2 semanas; pasadas ~8 semanas ya se llegó al nuevo
 * mantenimiento y la fase vuelve a decidirla el % de grasa.
 */
export const REVERSE_DIET_DAYS = 56;

/** Las respuestas que todavía cuentan para decidir la fase. */
export function phaseAnswers(
  profile: MethodProfile,
  today: Date = new Date(),
): {
  justFinishedDeficit?: boolean;
  tracksMacros?: boolean;
  sleepHours?: number;
  stress?: MethodProfile["stress"];
  sport?: MethodProfile["sport"];
  stepsCommitment?: boolean;
  currentPhase?: MethodProfile["currentPhase"];
  needsReferral?: boolean;
  referralReason?: "s6" | "embarazo" | "diabetes" | "renal" | "menor" | null;
  prudentPlan?: boolean;
  noAggressive?: boolean;
  renalProteinCapGKg?: number | null;
  sodiumMaxMg?: number | null;
  noCaffeine?: boolean;
  bodyFatIsEstimate?: boolean;
  job?: MethodProfile["job"];
  sessionMinutes?: number;
  sportDetail?: string;
  sportDaysPerWeek?: number;
  sportMinutes?: number;
  sportWeekdays?: Weekday[];
  watchExerciseKcalPerDay?: number;
} {
  const answeredAt = profile.phaseAnsweredAt
    ? Date.parse(profile.phaseAnsweredAt)
    : NaN;
  const fresh =
    Number.isFinite(answeredAt) &&
    today.getTime() - answeredAt <= REVERSE_DIET_DAYS * 86_400_000;
  return {
    justFinishedDeficit: fresh ? profile.justFinishedDeficit : false,
    tracksMacros: profile.macrosTracking
      ? profile.macrosTracking === "si"
      : profile.tracksMacros,
    sleepHours: profile.sleepHours,
    stress: profile.stress,
    sport: profile.sport,
    stepsCommitment: profile.stepsCommitment,
    currentPhase: profile.currentPhase,
    ...(() => {
      const st = safetyStatus(profile, null);
      return {
        needsReferral: st.noDeficit,
        referralReason: st.noDeficitReason,
        prudentPlan: st.prudentPlan,
        noAggressive: st.noAggressive,
        renalProteinCapGKg: st.renalProteinCapGKg,
        sodiumMaxMg: st.sodiumMaxMg,
        noCaffeine: st.noCaffeine,
      };
    })(),
    // Sin origen conocido también es estimación: lo prudente (BIA-01).
    bodyFatIsEstimate: profile.bodyFatMethod !== "dexa",
    // Factor 1,8, gasto del ejercicio y agua (paso 4).
    job: profile.job,
    sessionMinutes: profile.sessionMinutes,
    sportDetail: profile.sportDetail,
    sportDaysPerWeek: profile.sportDaysPerWeek,
    sportMinutes: profile.sportMinutes,
    sportWeekdays: profile.sportWeekdays,
    watchExerciseKcalPerDay: profile.watchExerciseKcalPerDay,
  };
}

/**
 * Sin déficit por seguridad (§9.2): S3, S6, diabetes con insulina o
 * sulfonilureas. S1/S2/S4/S5 sin caso especial ya no quitan el déficit:
 * reciben el plan prudente (`prudentPlan`). Ver `safety.ts`.
 */
export function needsReferral(profile: MethodProfile): boolean {
  return safetyStatus(profile, null).noDeficit;
}
