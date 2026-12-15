import { getDayPlan, getDietPlanForDate } from "@/features/nutrition/queries";
import { consumedTotals } from "@/features/nutrition/lib/day-overview";
import { getTrainingOverview } from "@/features/training/queries";
import { createClient } from "@/lib/supabase/server";
import { addDaysISO, todayInTimezone } from "@/lib/dates";
import { getProactiveMessage } from "@/features/method/proactive-actions";
import { getCoachCards } from "@/features/method/coach-cards";
import { getTrainingAdjustment } from "@/mobile/training-adjustment";
import { streakDays } from "@/mobile/streak";
import {
  changeOver,
  changeTone,
  trendDef,
} from "@/features/progress/lib/trends-view";
import type { PrimaryGoal } from "@/features/progress/lib/composition";
import {
  buildWeek,
  nextPlanDay,
  planDaysOf,
} from "@/mobile/screens/training/week-data";
import { mealLabel } from "@/mobile/screens/nutrition/format";
import { homeInsight } from "./insight";
import { HomeView, type WeightSummary } from "./home-view";

/** La hora local del usuario, no la del servidor. */
function localHour(timezone: string): number {
  try {
    return Number(
      new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        hourCycle: "h23",
        timeZone: timezone,
      }).format(new Date()),
    );
  } catch {
    return 12;
  }
}

/**
 * Inicio en telefono: solo resume. Cada bloque lleva a su modulo y usa las
 * mismas consultas y acciones que ese modulo, asi que las cifras no pueden
 * discrepar (el agua que se suma aqui es la de Nutricion · Hoy).
 */
export async function HomeMobile({
  userId,
  displayName,
}: {
  userId: string;
  displayName: string;
}) {
  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("timezone, primary_goal")
    .eq("id", userId)
    .maybeSingle();
  const timezone = profile?.timezone ?? "America/Costa_Rica";
  const today = todayInTimezone(timezone);
  const [
    day,
    diet,
    overview,
    ajuste,
    meals,
    sessions,
    weights,
    proactive,
    coach,
  ] = await Promise.all([
    getDayPlan(userId, today),
    getDietPlanForDate(userId, today, "day"),
    getTrainingOverview(userId, { date: today, timezone }),
    getTrainingAdjustment(userId, today, timezone),
    supabase
      .from("meals")
      .select("date")
      .eq("user_id", userId)
      .in("status", ["completada", "completada_con_cambios"])
      .is("deleted_at", null)
      .gte("date", addDaysISO(today, -120)),
    supabase
      .from("workout_sessions")
      .select("started_at")
      .eq("user_id", userId)
      .not("completed_at", "is", null)
      .gte("started_at", addDaysISO(today, -120)),
    supabase
      .from("body_measurements")
      .select("measured_at, weight_kg")
      .eq("user_id", userId)
      .not("weight_kg", "is", null)
      .order("measured_at", { ascending: false })
      .limit(200),
    getProactiveMessage(userId),
    getCoachCards(userId).catch(() => null),
  ]);

  // El dia que toca por orden: el primero que falta esta semana.
  const days = overview.activePlan?.days ?? [];
  const nextDay = nextPlanDay(
    days,
    overview.doneThisWeek,
    overview.recentSessions[0]?.planDayId,
  );

  const streak = streakDays(
    [
      ...(meals.data ?? []).map((m) => m.date),
      ...(sessions.data ?? []).map((s) => s.started_at.slice(0, 10)),
    ],
    today,
  );

  /* Peso: la ultima medida y su cambio en las 4 semanas previas a ella, con
     la misma cuenta que Progreso y Perfil (`changeOver`). La linea usa las
     ultimas 12. */
  const serie = [...(weights.data ?? [])].reverse().map((w) => ({
    date: w.measured_at,
    value: Number(w.weight_kg),
  }));
  const last = serie.at(-1) ?? null;
  const cambio = changeOver(serie, 28);
  const goal = (profile?.primary_goal ?? null) as PrimaryGoal | null;
  const weight: WeightSummary | null = last
    ? {
        kg: last.value,
        change: cambio
          ? {
              delta: cambio.delta,
              since: cambio.full ? null : cambio.from.date.slice(0, 10),
              tone: changeTone(trendDef("weightKg"), cambio.delta, goal),
            }
          : null,
        points: serie.slice(-12).map((w) => w.value),
      }
    : null;

  const nextMeal = (diet?.meals ?? []).find((m) => !m.loggedToday) ?? null;
  const consumed = consumedTotals(day.meals);
  const insight = homeInsight({
    hour: localHour(timezone),
    extraKcal: ajuste.kcal,
    trainingDayName: ajuste.dayName,
    trainingBasis: ajuste.basis,
    proteinGoalG: day.targets?.proteinG ?? null,
    proteinConsumedG: consumed.proteinG,
    waterTargetMl: day.waterMlTarget,
    waterMl: day.waterMl,
    nextMeal: nextMeal
      ? {
          name: mealLabel(nextMeal.mealType, nextMeal.name),
          time: nextMeal.scheduledTime,
        }
      : null,
  });

  return (
    <HomeView
      extraKcal={ajuste.kcal}
      displayName={displayName}
      today={today}
      day={day}
      diet={diet}
      activePlanId={overview.activePlan?.id ?? null}
      nextDay={nextDay}
      nextDayNumber={nextDay ? days.indexOf(nextDay) + 1 : 0}
      doneToday={Object.values(overview.doneThisWeek).includes(today)}
      sessionInProgress={Boolean(overview.sessionInProgress)}
      week={buildWeek({
        today,
        timezone,
        recentSessions: overview.recentSessions,
        doneThisWeek: overview.doneThisWeek,
        weekSessions: overview.weekSessions,
        planDays: planDaysOf(overview.activePlan?.days),
      })}
      streak={streak}
      weight={weight}
      insight={insight}
      proactive={proactive}
      coach={coach}
    />
  );
}
