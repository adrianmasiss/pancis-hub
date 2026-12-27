import { breakWeeks } from "@/features/method/lib/adjust";
import { createClient } from "@/lib/supabase/server";
import { localDateOf, todayInTimezone } from "@/lib/dates";
import { getTrainingOverview } from "@/features/training/queries";
import { musculo } from "@/features/training/components/training-ui";
import { nextPlanDay } from "@/mobile/screens/training/week-data";
import { getWeeklyCheckinToday } from "./checkin";
import {
  cardsKey,
  homeCards,
  planWeekdays,
  type CardSession,
  type CoachCard,
} from "./lib/home-cards";
import { parseMethodProfile } from "./lib/profile";
import reglas from "./reglas.json";
import { PHASE_LABELS } from "./lib/targets";

const DAY = 86_400_000;

export type CoachCardsView = {
  cards: CoachCard[];
  /** El texto en pantalla todavía es el del código y conviene redactarlo. */
  needsWriting: boolean;
  key: string;
};

/**
 * Los datos de las tarjetas del inicio (§7.2) y las tarjetas que tocan hoy,
 * con el texto que ya redactó el modelo si sigue valiendo (mismo día y mismos
 * datos). Null si no hay nada que mostrar.
 */
export async function getCoachCards(
  userId: string,
): Promise<CoachCardsView | null> {
  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("timezone, method_profile")
    .eq("id", userId)
    .maybeSingle();
  const timezone = profile?.timezone ?? "America/Costa_Rica";
  const today = todayInTimezone(timezone);
  const mp = parseMethodProfile(profile?.method_profile);
  const since = new Date(
    Date.now() - reglas.valores.tarjetas_ventana_semanas * 7 * DAY,
  ).toISOString();

  const [overview, checkin, sessions, plan] = await Promise.all([
    getTrainingOverview(userId, { date: today, timezone }),
    getWeeklyCheckinToday(userId, today).catch(() => null),
    supabase
      .from("workout_sessions")
      .select(
        "started_at, workout_plan_day_id, workout_sets(exercise_id, is_warmup, weight_kg, repetitions, exercise_catalog(name, primary_muscle))",
      )
      .eq("user_id", userId)
      .not("completed_at", "is", null)
      .gte("started_at", since)
      .order("started_at", { ascending: true }),
    supabase
      .from("workout_plans")
      .select("created_at")
      .eq("user_id", userId)
      .eq("active", true)
      .is("deleted_at", null)
      .maybeSingle(),
  ]);

  const cardSessions: CardSession[] = (sessions.data ?? []).map((s) => ({
    date: localDateOf(s.started_at, timezone),
    planDayId: s.workout_plan_day_id,
    sets: (s.workout_sets ?? [])
      .filter((x) => !x.is_warmup && x.repetitions)
      .map((x) => ({
        exerciseId: x.exercise_id,
        name: x.exercise_catalog?.name ?? "",
        muscle: x.exercise_catalog?.primary_muscle ?? "",
        kg: x.weight_kg !== null ? Number(x.weight_kg) : 0,
        reps: x.repetitions ?? 0,
      })),
  }));

  const days = overview.activePlan?.days ?? [];
  const next = nextPlanDay(
    days,
    overview.doneThisWeek,
    overview.recentSessions[0]?.planDayId,
  );
  const i = checkin?.input;
  const cards = homeCards({
    today,
    sessions: cardSessions,
    plan:
      overview.activePlan && plan.data
        ? {
            since: localDateOf(plan.data.created_at, timezone),
            weekdays:
              planWeekdays(days.length, mp.trainingDays) ?? undefined,
            days: days.map((d, k) => ({
              id: d.id,
              name: d.name ?? `Día ${k + 1}`,
              exercises: d.exercises.map((e) => ({
                muscle: e.primaryMuscle,
                sets: e.sets ?? 0,
              })),
            })),
          }
        : null,
    nextDayId: next?.id ?? null,
    weight: i
      ? {
          phase: i.phase,
          weekNumber: i.weekNumber,
          weightKg: i.weightKg,
          avgCurrent: i.avgCurrent,
          avgPrevious: i.avgPrevious,
          experience: mp.experience ?? null,
        }
      : null,
    muscleLabel: musculo,
    pauseEnded:
      checkin?.adjustment.rule === "AJ-PAUSA-FIN-01" &&
      checkin.adjustment.transitionTo
        ? {
            resumeLabel:
              PHASE_LABELS[checkin.adjustment.transitionTo].toLowerCase(),
            weeks: breakWeeks(checkin.input.dietBreak?.weeks),
          }
        : null,
  });
  if (!cards.length) return null;

  const key = cardsKey(cards);
  const cached =
    mp.coachCards?.date === today && mp.coachCards.key === key
      ? mp.coachCards
      : null;
  return {
    key,
    needsWriting: !cached,
    cards: cached
      ? cards.map((c) => {
          const w = cached.items.find((x) => x.id === c.id);
          return w ? { ...c, title: w.title, text: w.text } : c;
        })
      : cards,
  };
}
