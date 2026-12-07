/**
 * Las respuestas del perfil como las ven los cuestionarios: un solo objeto
 * plano que junta las columnas de `profiles`, `method_profile` (formato 2),
 * las restricciones de `dietary_preferences` y la última medición.
 *
 * Al guardar se separan otra vez (`splitAnswers`). Las columnas viejas
 * (`primary_goal`, `experience_level`, `activity_level`) se siguen llenando
 * con la equivalencia más cercana porque los motores de hoy las leen; la
 * respuesta exacta de la especificación queda en `method_profile`.
 */
import {
  parseMethodProfile,
  type Experience,
  type Goal,
  type MethodProfile,
  type PriorityGroup,
} from "./profile";

export type Sex = "masculino" | "femenino";

/** Pregunta 17, como casillas. El valor guardado es la etiqueta. */
export const RESTRICTIONS = [
  { id: "vegetariano", label: "Vegetariano" },
  { id: "vegano", label: "Vegano" },
  { id: "sin_cerdo", label: "Sin cerdo" },
  { id: "sin_mariscos", label: "Sin mariscos" },
  { id: "sin_lactosa", label: "Sin lactosa" },
  { id: "sin_gluten", label: "Sin gluten" },
  { id: "religiosa", label: "Restricción religiosa" },
] as const;
export type Restriction = (typeof RESTRICTIONS)[number]["id"];

export type ProfileAnswers = MethodProfile & {
  displayName?: string;
  birthDate?: string;
  biologicalSex?: Sex;
  heightCm?: number;
  weightKg?: number;
  bodyFatPct?: number;
  bodyFatSource?: "manual" | "inbody";
  dailySteps?: number;
  mealsPerDay?: number;
  trainingDaysPerWeek?: number;
  /** `[]` = ninguna. */
  restrictions?: Restriction[];
  otherRestrictions?: string;
  allergies?: string;
  waistCm?: number;
  neckCm?: number;
};

type ProfileRow = {
  display_name?: string | null;
  birth_date?: string | null;
  biological_sex?: string | null;
  height_cm?: number | null;
  primary_goal?: string | null;
  experience_level?: string | null;
  training_days_per_week?: number | null;
  activity_level?: string | null;
  daily_steps?: number | null;
  meals_per_day?: number | null;
  usual_training_time?: string | null;
  method_profile?: unknown;
  onboarding_completed_at?: string | null;
};

type MeasurementRow = {
  weight_kg?: number | null;
  body_fat_percentage?: number | null;
  waist_cm?: number | null;
  neck_cm?: number | null;
  source?: string | null;
} | null;

type PreferenceRow = { preference_type: string; value: string };

// ─────────────────────────────── equivalencias con las columnas viejas

const GOAL_TO_COLUMN: Record<Goal, string> = {
  perder_grasa: "perdida_grasa",
  recomposicion: "recomposicion",
  ganar_musculo: "ganancia_muscular",
  // El método entrena igual para fuerza; en calorías se parte de
  // recomposición, y la fase la decide el % de grasa (§4.1).
  ganar_fuerza: "recomposicion",
  rendimiento: "mantenimiento",
  salud: "mantenimiento",
};

const COLUMN_TO_GOAL: Record<string, Goal> = {
  perdida_grasa: "perder_grasa",
  recomposicion: "recomposicion",
  ganancia_muscular: "ganar_musculo",
  mantenimiento: "salud",
};

export function goalToColumn(goal: Goal): string {
  return GOAL_TO_COLUMN[goal];
}

const EXPERIENCE_TO_LEVEL: Record<Experience, string> = {
  menos_6_meses: "principiante",
  "6_24_meses": "intermedio",
  "2_5_anos": "intermedio",
  mas_5_anos: "avanzado",
};

/**
 * Nivel viejo (3 opciones) → tramo nuevo (4). No hay equivalencia exacta;
 * se elige el tramo más prudente (menos volumen) y la persona lo ve en
 * «Esto entendí de ti» para corregirlo.
 */
const LEVEL_TO_EXPERIENCE: Record<string, Experience> = {
  principiante: "menos_6_meses",
  intermedio: "6_24_meses",
  avanzado: "2_5_anos",
};

export function experienceToLevel(
  e: Experience,
): "principiante" | "intermedio" | "avanzado" {
  return EXPERIENCE_TO_LEVEL[e] as "principiante" | "intermedio" | "avanzado";
}

const JOB_TO_ACTIVITY = {
  sentado: "ligero",
  de_pie: "moderado",
  fisico: "alto",
} as const;
const ACTIVITY_TO_JOB: Record<string, MethodProfile["job"]> = {
  sedentario: "sentado",
  ligero: "sentado",
  moderado: "de_pie",
  alto: "fisico",
};

/** Prioridades (hasta 2) → el «grupo rezagado» que usa el generador actual. */
export function laggingFrom(
  priorities: PriorityGroup[] | undefined,
): "ninguno" | "brazos" | "torso_v" | "pierna_gluteo" {
  const p = priorities ?? [];
  if (p.includes("brazos")) return "brazos";
  if (p.includes("hombros") || p.includes("espalda")) return "torso_v";
  if (p.includes("pierna") || p.includes("gluteo")) return "pierna_gluteo";
  return "ninguno";
}

/** Prioridades → grupos de la biblioteca (énfasis del generador actual). */
export function emphasisFrom(
  priorities: PriorityGroup[] | undefined,
): string[] {
  const map: Record<PriorityGroup, string[]> = {
    pecho: ["pecho"],
    espalda: ["espalda"],
    hombros: ["hombros"],
    brazos: ["biceps", "triceps"],
    gluteo: ["gluteos"],
    pierna: ["cuadriceps", "isquios"],
    abdomen: ["abdomen"],
  };
  return [...new Set((priorities ?? []).flatMap((p) => map[p]))].slice(0, 4);
}

const hhmm = (t: string | null | undefined) =>
  t && /^\d{2}:\d{2}/.test(t) ? t.slice(0, 5) : undefined;

/** Las restricciones guardadas → casillas + texto libre. */
export function restrictionsFrom(rows: PreferenceRow[]): {
  restrictions: Restriction[];
  otherRestrictions?: string;
  allergies?: string;
} {
  const restrictions: Restriction[] = [];
  const other: string[] = [];
  for (const r of rows.filter((r) => r.preference_type === "restriccion")) {
    const hit = RESTRICTIONS.find(
      (x) => x.label.toLowerCase() === r.value.trim().toLowerCase(),
    );
    if (hit) restrictions.push(hit.id);
    else other.push(r.value.trim());
  }
  const allergies = rows
    .filter((r) => r.preference_type === "alergia")
    .map((r) => r.value.trim())
    .join(", ");
  return {
    restrictions: [...new Set(restrictions)],
    ...(other.length ? { otherRestrictions: other.join(", ") } : {}),
    ...(allergies ? { allergies } : {}),
  };
}

/**
 * Todo lo que ya se sabe de la persona, en el formato de los cuestionarios.
 * Lo del formato viejo se convierte aquí y en `parseMethodProfile`.
 */
export function answersFromRows(
  profile: ProfileRow | null,
  measurement: MeasurementRow,
  preferences: PreferenceRow[],
): ProfileAnswers {
  const mp = parseMethodProfile(profile?.method_profile);
  const registered = Boolean(profile?.onboarding_completed_at);
  const out: ProfileAnswers = { ...mp };
  const set = <K extends keyof ProfileAnswers>(
    k: K,
    v: ProfileAnswers[K] | null | undefined,
  ) => {
    if (out[k] === undefined && v !== null && v !== undefined) out[k] = v;
  };

  set("displayName", profile?.display_name ?? undefined);
  set("birthDate", profile?.birth_date ?? undefined);
  if (
    profile?.biological_sex === "masculino" ||
    profile?.biological_sex === "femenino"
  )
    set("biologicalSex", profile.biological_sex);
  set("heightCm", profile?.height_cm ?? undefined);
  set("dailySteps", profile?.daily_steps ?? undefined);
  set("mealsPerDay", profile?.meals_per_day ?? undefined);
  set("trainingDaysPerWeek", profile?.training_days_per_week ?? undefined);
  if (profile?.primary_goal) set("goal", COLUMN_TO_GOAL[profile.primary_goal]);
  if (profile?.experience_level)
    set("experience", LEVEL_TO_EXPERIENCE[profile.experience_level]);
  if (profile?.activity_level)
    set("job", ACTIVITY_TO_JOB[profile.activity_level]);
  const train = hhmm(profile?.usual_training_time);
  if (train && !out.schedule?.train) out.schedule = { ...out.schedule, train };

  if (measurement) {
    set("weightKg", measurement.weight_kg ?? undefined);
    set("bodyFatPct", measurement.body_fat_percentage ?? undefined);
    set("waistCm", measurement.waist_cm ?? undefined);
    set("neckCm", measurement.neck_cm ?? undefined);
    if (measurement.body_fat_percentage != null)
      set(
        "bodyFatSource",
        measurement.source === "inbody" ? "inbody" : "manual",
      );
  }

  const prefs = restrictionsFrom(preferences);
  // Quien ya pasó el registro viejo respondió las restricciones (vacío = ninguna).
  if (registered || prefs.restrictions.length || prefs.otherRestrictions)
    set("restrictions", prefs.restrictions);
  set("otherRestrictions", prefs.otherRestrictions);
  set("allergies", prefs.allergies);
  return out;
}

/** Lo que vive fuera de `method_profile` (columnas, mediciones, preferencias). */
const NOT_METHOD = new Set<string>([
  "displayName",
  "birthDate",
  "biologicalSex",
  "heightCm",
  "weightKg",
  "bodyFatPct",
  "bodyFatSource",
  "dailySteps",
  "mealsPerDay",
  "trainingDaysPerWeek",
  "restrictions",
  "otherRestrictions",
  "allergies",
  "waistCm",
  "neckCm",
]);

/** Lo que va a cada lugar al guardar. */
export function splitAnswers(a: ProfileAnswers): {
  columns: Record<string, unknown>;
  method: MethodProfile;
} {
  const {
    displayName,
    birthDate,
    biologicalSex,
    heightCm,
    dailySteps,
    mealsPerDay,
    trainingDaysPerWeek,
  } = a;
  const method = Object.fromEntries(
    Object.entries(a).filter(([k]) => !NOT_METHOD.has(k)),
  ) as MethodProfile;
  const columns: Record<string, unknown> = {};
  if (displayName !== undefined) columns.display_name = displayName;
  if (birthDate !== undefined) columns.birth_date = birthDate;
  if (biologicalSex !== undefined) columns.biological_sex = biologicalSex;
  if (heightCm !== undefined) columns.height_cm = heightCm;
  if (dailySteps !== undefined) columns.daily_steps = dailySteps;
  if (mealsPerDay !== undefined) columns.meals_per_day = mealsPerDay;
  if (trainingDaysPerWeek !== undefined)
    columns.training_days_per_week = trainingDaysPerWeek;
  if (method.goal) columns.primary_goal = goalToColumn(method.goal);
  if (method.experience)
    columns.experience_level = experienceToLevel(method.experience);
  if (method.job) columns.activity_level = JOB_TO_ACTIVITY[method.job];
  if (method.schedule?.train)
    columns.usual_training_time = method.schedule.train;
  return { columns, method };
}

/** Edad en años cumplidos a una fecha. */
export function ageOn(birthDate: string, today: Date = new Date()): number {
  const b = new Date(`${birthDate}T00:00:00`);
  let age = today.getFullYear() - b.getFullYear();
  const m = today.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < b.getDate())) age -= 1;
  return age;
}
