import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { parseMethodProfile } from "./lib/profile";
import {
  epley,
  loadsDownTwoWeeks,
  proposeChange,
  weeklyAdjustment,
  weeklyAverage,
  type Adjustment,
  type Proposal,
  type WeeklyInput,
} from "./lib/adjust";
import {
  calorieFloor,
  stepsMinimum,
  PHASE_LABELS,
  type MethodPhase,
} from "./lib/targets";
import { safetyStatus } from "./lib/safety";
import reglas from "./reglas.json";

const DAY = 86_400_000;
const iso = (d: Date) => d.toISOString().slice(0, 10);

export type WeeklyCheckin = {
  adjustment: Adjustment;
  /** El cambio con el antes y el después; null si el ajuste no cambia nada. */
  proposal: Proposal | null;
  input: WeeklyInput;
  /** Promedios 1–5 de la semana del check-in (§7.3); null sin datos. */
  hungerAvg: number | null;
  stressAvg: number | null;
  /** Ya se aplicó un ajuste hace menos de 7 días: no se propone otro. */
  appliedRecently: { what: string; nextOn: string } | null;
  stepsGoal: number;
  stepsAvg: number | null;
  waistChange: number | null;
  targets: { calories: number; carbohydrateG: number; fatG: number } | null;
  phaseLabel: string;
  phase: MethodPhase;
  /** Cuándo empezó la fase actual (ISO). */
  phaseStart: string;
  /** Pasos y sueño de los últimos 7 días, del más reciente al más viejo. */
  recentDays: {
    date: string;
    steps: number | null;
    sleepHours: number | null;
  }[];
  /** Lo anotado hoy (pasos, sueño, si cumplió la comida). */
  todayLog: {
    date: string;
    steps: number | null;
    sleepHours: number | null;
    ateToPlan: boolean | null;
    hunger: number | null;
    stress: number | null;
  };
};

const V = reglas.valores;

/** Promedio de una escala 1–5 si hay registros suficientes en la semana. */
function scaleAvg(values: number[]): number | null {
  if (values.length < V.checkin_min_registros_semana) return null;
  return values.reduce((t, x) => t + x, 0) / values.length;
}

/** ¿La mayoría de los días de la semana marcó «alto» (4 o 5)? */
function mostlyHigh(values: number[]): boolean {
  return (
    values.length >= V.checkin_min_registros_semana &&
    values.filter((x) => x >= V.checkin_escala_alta).length > values.length / 2
  );
}

/**
 * Junta los datos de la semana (Guía §8.1) y corre el motor de ajustes.
 * Null si todavía no hay objetivos activos.
 */
export async function getWeeklyCheckin(
  userId: string,
  todayIso: string = iso(new Date()),
  today = new Date(),
): Promise<WeeklyCheckin | null> {
  const supabase = await createClient();
  const since21 = iso(new Date(today.getTime() - 21 * DAY));
  const since14 = iso(new Date(today.getTime() - 14 * DAY));
  const [targets, weights, fat, checkins, meals, sessions, profile, travel] =
    await Promise.all([
      supabase
        .from("nutrition_targets")
        .select(
          "id, status, calories, carbohydrate_g, fat_g, created_at, calculation_inputs",
        )
        .eq("user_id", userId)
        .in("status", ["active", "superseded"])
        .order("created_at", { ascending: false })
        // Hasta ~1 objetivo por semana: 60 alcanza para contar las 36 semanas
        // seguidas de AJ-PAUSA-03 con margen.
        .limit(60),
      supabase
        .from("body_measurements")
        .select("measured_at, weight_kg, waist_cm")
        .eq("user_id", userId)
        .gte("measured_at", since21)
        .order("measured_at", { ascending: true }),
      supabase
        .from("body_measurements")
        .select("body_fat_percentage")
        .eq("user_id", userId)
        .not("body_fat_percentage", "is", null)
        .order("measured_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("daily_checkins")
        .select(
          "date, sleep_hours, energy, nutrition_adherence, steps, hunger, stress",
        )
        .eq("user_id", userId)
        .gte("date", since21),
      supabase
        .from("meals")
        .select("date, status")
        .eq("user_id", userId)
        .is("deleted_at", null)
        .gte("date", since14),
      supabase
        .from("workout_sessions")
        .select(
          "started_at, workout_sets(exercise_id, weight_kg, repetitions, is_warmup)",
        )
        .eq("user_id", userId)
        .gte("started_at", since21),
      supabase
        .from("profiles")
        .select("method_profile, birth_date, biological_sex")
        .eq("id", userId)
        .single(),
      // Modo viaje (VIAJE-01): hasta cuándo dura el viaje activo.
      supabase
        .from("travel_modes")
        .select("ends_on")
        .eq("user_id", userId)
        .eq("status", "activo")
        .maybeSingle(),
    ]);

  const all = targets.data ?? [];
  const active = all.find((t) => t.status === "active");
  if (!active) return null;
  const phaseOf = (t: (typeof all)[number]) =>
    ((t.calculation_inputs ?? {}) as { phase?: MethodPhase }).phase;
  const phase = phaseOf(active) ?? "mantenimiento";
  // La semana cuenta desde que empezó la fase (los ajustes semanales no la
  // reinician): el objetivo más viejo seguido con la misma fase.
  let start = active.created_at;
  let first = active;
  for (const t of all) {
    if (phaseOf(t) !== phase) break;
    start = t.created_at;
    first = t;
  }
  // % de grasa con que empezó la racha (AJ-PAUSA-02): el que guardó el
  // primer objetivo de la fase.
  const startBodyFatPct = (() => {
    const v = (first.calculation_inputs ?? {}) as {
      bodyFatPercentage?: number | null;
    };
    return typeof v.bodyFatPercentage === "number"
      ? v.bodyFatPercentage
      : null;
  })();
  const weekNumber =
    Math.floor((today.getTime() - Date.parse(start)) / (7 * DAY)) + 1;

  // Promedios de 7 días.
  const w = (weights.data ?? []).filter((m) => m.weight_kg !== null);
  const inWindow = (from: number, to: number) =>
    w
      .filter((m) => {
        const age = (today.getTime() - Date.parse(m.measured_at)) / DAY;
        return age >= from && age < to;
      })
      .map((m) => Number(m.weight_kg));
  const avgCurrent = weeklyAverage(inWindow(0, 7));
  const avgPrevious = weeklyAverage(inWindow(7, 14));
  const avgOlder = weeklyAverage(inWindow(14, 21));
  const lastWeight = w.at(-1)?.weight_kg ?? null;
  const waist = (weights.data ?? []).filter((m) => m.waist_cm !== null);
  const waistChange =
    waist.length >= 2
      ? Number(waist.at(-1)!.waist_cm) - Number(waist[0]!.waist_cm)
      : null;

  // Bienestar: la semana del check-in y, para el hambre, las 3 últimas.
  const ageOf = (date: string) =>
    (today.getTime() - Date.parse(`${date}T12:00:00`)) / DAY;
  const ck21 = checkins.data ?? [];
  const ck = ck21.filter((c) => ageOf(c.date) < 7);
  const hungerOfWeek = (from: number) =>
    ck21.flatMap((c) =>
      c.hunger !== null && ageOf(c.date) >= from && ageOf(c.date) < from + 7
        ? [c.hunger]
        : [],
    );
  // Semanas seguidas con hambre alta, contando desde la más reciente.
  let hungerHighWeeks = 0;
  for (const from of [0, 7, 14]) {
    const avg = scaleAvg(hungerOfWeek(from));
    if (avg === null || avg < V.checkin_escala_alta) break;
    hungerHighWeeks += 1;
  }
  const stresses = ck.flatMap((c) => (c.stress !== null ? [c.stress] : []));
  const sleeps = ck.flatMap((c) =>
    c.sleep_hours !== null ? [Number(c.sleep_hours)] : [],
  );
  const energies = ck.flatMap((c) => (c.energy !== null ? [c.energy] : []));
  const steps = ck.flatMap((c) => (c.steps !== null ? [c.steps] : []));

  // Adherencia: el check-in diario manda; si no hay, las comidas marcadas.
  const byDay = new Map<string, boolean>();
  for (const c of ck)
    if (c.nutrition_adherence !== null)
      byDay.set(c.date, c.nutrition_adherence >= 4);
  const doneByDay = new Map<string, number>();
  for (const m of meals.data ?? [])
    if (m.status === "completada" || m.status === "completada_con_cambios")
      doneByDay.set(m.date, (doneByDay.get(m.date) ?? 0) + 1);
  for (const [d, n] of doneByDay) if (!byDay.has(d)) byDay.set(d, n >= 3);
  const adherence = byDay.size
    ? [...byDay.values()].filter(Boolean).length / byDay.size
    : null;

  // Cargas por semana (mejor 1RM estimado por ejercicio).
  const weekMaps: [
    Map<string, number>,
    Map<string, number>,
    Map<string, number>,
  ] = [new Map(), new Map(), new Map()];
  for (const s of sessions.data ?? []) {
    const age = (today.getTime() - Date.parse(s.started_at)) / DAY;
    const idx = age >= 14 ? 0 : age >= 7 ? 1 : 2;
    for (const set of s.workout_sets ?? []) {
      if (set.is_warmup || !set.weight_kg || !set.repetitions) continue;
      const e = epley(Number(set.weight_kg), set.repetitions);
      const map = weekMaps[idx];
      map.set(set.exercise_id, Math.max(map.get(set.exercise_id) ?? 0, e));
    }
  }

  // ¿Subió la fuerza? Mejor 1RM de hace 2–3 semanas contra el de esta.
  const [w0, , w2] = weekMaps;
  const common = [...w2.keys()].filter((k) => w0.has(k));
  const strengthUp =
    common.length >= 2 &&
    common.filter((k) => w2.get(k)! > w0.get(k)!).length > common.length / 2;

  const mp = parseMethodProfile(profile.data?.method_profile);
  const inputs = (active.calculation_inputs ?? {}) as {
    aggressive?: boolean;
    /** Pausa de dieta en curso (AJ-PAUSA-01). */
    dietBreak?: {
      since: string;
      resumePhase: MethodPhase;
      resumeKcal: number;
      weeks?: number;
      reason?: "viaje" | null;
    } | null;
    maintenanceKcal?: number;
    primaryGoal?: string;
    bmr?: number;
    safety?: {
      energyAvailability?: {
        status?: string;
        exerciseKcalPerDay?: number;
        fatFreeMassKg?: number;
      };
      floorKcal?: number;
    };
  };
  const sex =
    profile.data?.biological_sex === "masculino" ||
    profile.data?.biological_sex === "femenino"
      ? profile.data.biological_sex
      : null;
  // 10 000 pasos del método; 8000 desde los 60 años (Base científica §6).
  const birth = profile.data?.birth_date
    ? Date.parse(profile.data.birth_date)
    : NaN;
  const ageYears = Number.isNaN(birth)
    ? null
    : Math.floor((today.getTime() - birth) / (365.25 * DAY));
  const minSteps = stepsMinimum(ageYears);
  const stepsGoal = mp.stepsGoal ?? minSteps;
  const fastLoss = (a: number | null, b: number | null) =>
    a !== null &&
    b !== null &&
    a - b > reglas.valores.ajustes.perdida_alarma_kg;

  const input: WeeklyInput = {
    phase,
    dietBreak: inputs.dietBreak
      ? {
          weeksIn: Math.floor(
            (today.getTime() - Date.parse(inputs.dietBreak.since)) / (7 * DAY),
          ),
          resumePhase: inputs.dietBreak.resumePhase,
          resumeKcal: inputs.dietBreak.resumeKcal,
          weeks: inputs.dietBreak.weeks,
          reason: inputs.dietBreak.reason ?? null,
          // El viaje terminó si ya no está activo o pasó su último día.
          ended:
            inputs.dietBreak.reason === "viaje"
              ? !travel.data || todayIso > travel.data.ends_on
              : false,
        }
      : null,
    startBodyFatPct,
    pauseDeclinedWeek:
      mp.pauseDeclined && mp.pauseDeclined.streakStart === start
        ? mp.pauseDeclined.week
        : null,
    weekNumber,
    weightKg: Number(lastWeight ?? avgCurrent ?? 70),
    avgCurrent,
    avgPrevious,
    adherence,
    extraStepsActive: stepsGoal > minSteps,
    stepsAvg: steps.length
      ? Math.round(steps.reduce((s, x) => s + x, 0) / steps.length)
      : null,
    stepsGoal,
    loadsDown2Weeks: loadsDownTwoWeeks(weekMaps),
    sleepAvg: sleeps.length
      ? sleeps.reduce((s, x) => s + x, 0) / sleeps.length
      : null,
    lowEnergy:
      energies.length >= V.checkin_min_registros_semana &&
      energies.filter((e) => e <= 2).length > energies.length / 2,
    stressHigh: mostlyHigh(stresses),
    hungerHighWeeks,
    sex,
    aggressive: Boolean(inputs.aggressive),
    experience: mp.experience ?? null,
    primaryGoal: inputs.primaryGoal ?? null,
    avgTwoWeeksAgo: avgOlder,
    calories: active.calories,
    maintenanceKcal: inputs.maintenanceKcal ?? null,
    strengthUp,
    waistChange,
    fastLossSustained:
      fastLoss(avgPrevious, avgCurrent) && fastLoss(avgOlder, avgPrevious),
    bodyFatPct:
      fat.data?.body_fat_percentage != null
        ? Number(fat.data.body_fat_percentage)
        : null,
  };

  // Un ajuste por semana (en crecimiento, cada `ajuste_dieta_cada_semanas`):
  // si ya se aplicó uno hace menos, esperar.
  const waitDays =
    phase === "crecimiento_limpio" ? V.ajuste_dieta_cada_semanas * 7 : 7;
  const lastAdj = (active.calculation_inputs ?? {}) as {
    weeklyAdjustment?: { rule: string; at: string };
  };
  const recent = [
    lastAdj.weeklyAdjustment
      ? { what: "calorías", at: lastAdj.weeklyAdjustment.at }
      : null,
    mp.stepsGoalSince ? { what: "pasos", at: mp.stepsGoalSince } : null,
  ]
    .filter((x) => x !== null)
    .filter((x) => today.getTime() - Date.parse(x.at) < waitDays * DAY)
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0];

  const mine = ck.find((c) => c.date === todayIso);
  const adjustment = weeklyAdjustment(input);
  const targetsNow = {
    calories: active.calories,
    carbohydrateG: Number(active.carbohydrate_g),
    fatG: Number(active.fat_g),
  };
  const ea = inputs.safety?.energyAvailability;
  const proposal = proposeChange(adjustment, {
    targets: targetsNow,
    maintenanceKcal: inputs.maintenanceKcal ?? null,
    floorKcal: inputs.safety?.floorKcal
      ? Math.max(
          inputs.safety.floorKcal,
          sex ? calorieFloor(sex, inputs.bmr ?? 0) : 0,
        )
      : sex
        ? calorieFloor(sex, inputs.bmr ?? 0)
        : Math.max(inputs.bmr ?? 0, V.piso_kcal.hombres),
    energy:
      ea?.exerciseKcalPerDay != null && ea.fatFreeMassKg
        ? {
            exerciseKcalPerDay: ea.exerciseKcalPerDay,
            fatFreeMassKg: ea.fatFreeMassKg,
          }
        : null,
    stepsGoal,
    person: {
      sex,
      ageYears,
      weightKg: input.weightKg,
      bmr: inputs.bmr ?? null,
      safety: safetyStatus(mp, sex, ageYears),
    },
  });
  return {
    proposal,
    hungerAvg: scaleAvg(hungerOfWeek(0)),
    stressAvg: scaleAvg(stresses),
    phaseLabel: PHASE_LABELS[phase],
    phase,
    phaseStart: start,
    recentDays: [...ck]
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((c) => ({
        date: c.date,
        steps: c.steps,
        sleepHours: c.sleep_hours != null ? Number(c.sleep_hours) : null,
      })),
    todayLog: {
      date: todayIso,
      steps: mine?.steps ?? null,
      sleepHours: mine?.sleep_hours != null ? Number(mine.sleep_hours) : null,
      ateToPlan:
        mine?.nutrition_adherence != null
          ? mine.nutrition_adherence >= 4
          : null,
      hunger: mine?.hunger ?? null,
      stress: mine?.stress ?? null,
    },
    adjustment,
    input,
    appliedRecently: recent
      ? {
          what: recent.what,
          nextOn: iso(new Date(Date.parse(recent.at) + 7 * DAY)),
        }
      : null,
    stepsGoal,
    stepsAvg: steps.length
      ? Math.round(steps.reduce((s, x) => s + x, 0) / steps.length)
      : null,
    waistChange,
    targets: targetsNow,
  };
}

/**
 * El check-in de hoy, una sola vez por petición: el aviso del coach y las
 * tarjetas del inicio lo leen en la misma pantalla.
 */
export const getWeeklyCheckinToday = cache((userId: string, todayIso: string) =>
  getWeeklyCheckin(userId, todayIso),
);
