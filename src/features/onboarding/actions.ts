"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { todayInTimezone } from "@/lib/dates";
import { messages } from "@/i18n/es-419";
import { calculateAge } from "@/features/onboarding/lib/nutrition-targets";
import { calculateMethodTargets } from "@/features/method/lib/targets";
import { cleanNotes } from "@/features/method/lib/notes";
import { saveNotesWithAnalysis } from "@/features/method/notes-analysis";
import {
  onboardingSchema,
  parseCommaList,
  type OnboardingData,
} from "@/features/onboarding/schemas";
import { phaseAnswers } from "@/features/method/lib/profile";
import { injuryListFrom } from "@/features/method/lib/questionnaire";

export type OnboardingActionResult = { error: string };

export async function completeOnboarding(
  input: OnboardingData,
): Promise<OnboardingActionResult> {
  const parsed = onboardingSchema.safeParse(input);
  if (!parsed.success) {
    return { error: messages.onboarding.errors.saveFailed };
  }
  const data = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const birthDate = new Date(`${data.birthDate}T00:00:00`);
  // Los objetivos salen del Método AMS (la base de la app): la fase la decide
  // el % de grasa y las cifras son las del coach. Es el mismo calculo que la
  // vista previa del cliente.
  const targets = calculateMethodTargets({
    biologicalSex: data.biologicalSex,
    weightKg: data.weightKg,
    heightCm: data.heightCm,
    ageYears: calculateAge(birthDate),
    activityLevel: data.activityLevel,
    dailySteps: data.dailySteps ?? null,
    trainingDaysPerWeek: data.trainingDaysPerWeek,
    primaryGoal: data.primaryGoal,
    bodyFatPercentage: data.bodyFatPercentage ?? null,
    mealsPerDay: data.mealsPerDay,
    answers: phaseAnswers({
      ...data.method,
      macrosTracking: data.tracksMacros ? "si" : "no",
      phaseAnsweredAt: new Date().toISOString(),
      justFinishedDeficit: data.justFinishedDeficit,
      tracksMacros: data.tracksMacros,
    }),
  });

  const { error: profileError } = await supabase
    .from("profiles")
    .update({
      display_name: data.displayName,
      birth_date: data.birthDate,
      biological_sex: data.biologicalSex,
      height_cm: data.heightCm,
      timezone: data.timezone,
      unit_system: data.unitSystem,
      // Se guarda lo que la persona quiere, aunque la fase del metodo lo
      // corrija hoy (con 25 % de grasa no se hace volumen): cuando baje la
      // grasa, la fase cambia sola hacia su objetivo. La fase vive en el
      // objetivo nutricional (`calculation_inputs.phase`).
      primary_goal: data.primaryGoal,
      experience_level: data.experienceLevel,
      training_days_per_week: data.trainingDaysPerWeek,
      // Los opcionales de texto pueden llegar como cadena vacia: || null
      // evita insertar "" en columnas time/text.
      training_type: data.trainingType || null,
      activity_level: data.activityLevel,
      daily_steps: data.dailySteps ?? null,
      meals_per_day: data.mealsPerDay,
      usual_training_time: data.usualTrainingTime || null,
      method_profile: {
        ...data.method,
        injuryList: injuryListFrom(data.method?.injuries),
        answeredAt: data.method ? new Date().toISOString() : undefined,
        justFinishedDeficit: data.justFinishedDeficit ?? false,
        tracksMacros: data.tracksMacros ?? false,
        macrosTracking: data.tracksMacros ? "si" : "no",
        phaseAnsweredAt: new Date().toISOString(),
        notes: cleanNotes(data.notes ?? ""),
      },
      onboarding_completed_at: new Date().toISOString(),
    })
    .eq("id", user.id);

  if (profileError) {
    return { error: messages.onboarding.errors.saveFailed };
  }

  const preferenceRows = [
    ...parseCommaList(data.allergies).map((value) => ({
      user_id: user.id,
      preference_type: "alergia",
      value,
    })),
    ...parseCommaList(data.restrictions).map((value) => ({
      user_id: user.id,
      preference_type: "restriccion",
      value,
    })),
    ...parseCommaList(data.dislikedFoods).map((value) => ({
      user_id: user.id,
      preference_type: "alimento_no_deseado",
      value,
    })),
  ];

  if (preferenceRows.length > 0) {
    const { error } = await supabase
      .from("dietary_preferences")
      .insert(preferenceRows);
    if (error) {
      return { error: messages.onboarding.errors.saveFailed };
    }
  }

  const { error: measurementError } = await supabase
    .from("body_measurements")
    .insert({
      user_id: user.id,
      measured_at: data.measuredAt,
      weight_kg: data.weightKg,
      body_fat_percentage: data.bodyFatPercentage ?? null,
      skeletal_muscle_kg: data.skeletalMuscleKg ?? null,
      waist_cm: data.waistCm ?? null,
      source: data.measurementSource,
    });

  if (measurementError) {
    return { error: messages.onboarding.errors.saveFailed };
  }

  // Historial de objetivos: el activo previo (si existiera) se archiva,
  // nunca se borra ni se modifica un registro pasado.
  await supabase
    .from("nutrition_targets")
    .update({ status: "superseded" })
    .eq("user_id", user.id)
    .eq("status", "active");

  const { error: targetsError } = await supabase
    .from("nutrition_targets")
    .insert({
      user_id: user.id,
      // Mismo motivo que en el recalculo: `toISOString` da la fecha UTC y
      // cerca de medianoche fecharia el objetivo en el futuro.
      effective_from: todayInTimezone(data.timezone),
      calories: targets.calories,
      protein_g: targets.proteinG,
      carbohydrate_g: targets.carbohydrateG,
      fat_g: targets.fatG,
      fiber_g: targets.fiberG,
      water_ml: targets.waterMl,
      // Con que datos se calculo, para poder explicar despues por que dejo
      // de corresponder (defecto D-002).
      calculation_inputs: {
        weightKg: data.weightKg,
        heightCm: data.heightCm,
        ageYears: calculateAge(birthDate),
        activityLevel: data.activityLevel,
        primaryGoal: data.primaryGoal,
        bodyFatPercentage: data.bodyFatPercentage ?? null,
        method: "dsf",
        phase: targets.decision.phase,
        dailySteps: data.dailySteps ?? null,
        trainingDaysPerWeek: data.trainingDaysPerWeek,
        activityFactor: targets.activityFactor,
        bmr: targets.bmr,
        maintenanceKcal: targets.maintenanceKcal,
        rulesVersion: targets.rulesVersion,
        decisions: targets.decisions,
      },
      source: "estimacion_inicial",
      status: "active",
    });

  if (targetsError) {
    return { error: messages.onboarding.errors.saveFailed };
  }

  // Las notas ya quedaron guardadas; el análisis contra el método tarda unos
  // segundos de IA, así que corre después de responder y no demora la entrada.
  // Va al final para que la IA vea la fase y los objetivos recién calculados.
  const notes = cleanNotes(data.notes ?? "");
  if (notes) {
    after(async () => {
      const client = await createClient();
      await saveNotesWithAnalysis(client, user.id, notes);
    });
  }

  redirect("/");
}
