/**
 * De las filas de la base (objetivo activo, última medida y perfil) a lo
 * que necesita el validador único (`hard-limits.ts`). Puro: lo usan el chat
 * de la dieta, el de la rutina y las herramientas del copiloto, para que
 * todos validen contra la misma persona.
 */
import { calculateAge, type BiologicalSex } from "./energy";
import type { LimitPerson } from "./hard-limits";
import { parseMethodProfile } from "./profile";
import { safetyStatus } from "./safety";

type CalcInputs = {
  bmr?: number;
  maintenanceKcal?: number;
  safety?: {
    floorKcal?: number;
    energyAvailability?: {
      status?: string;
      exerciseKcalPerDay?: number;
      fatFreeMassKg?: number;
    };
  };
};

export type LimitsContext = {
  minKcal?: number;
  limits: LimitPerson;
  energy: { exerciseKcalPerDay: number; fatFreeMassKg: number } | null;
  maintenanceKcal: number | null;
};

export function limitsFromRows(input: {
  calculationInputs: unknown;
  weightKg: number | null;
  bodyFatPct: number | null;
  profile: {
    biological_sex?: string | null;
    birth_date?: string | null;
    method_profile?: unknown;
  } | null;
  today?: Date;
}): LimitsContext {
  const ci = (input.calculationInputs ?? {}) as CalcInputs;
  const sex: BiologicalSex | null =
    input.profile?.biological_sex === "masculino" ||
    input.profile?.biological_sex === "femenino"
      ? input.profile.biological_sex
      : null;
  const ageYears = input.profile?.birth_date
    ? calculateAge(
        new Date(`${input.profile.birth_date}T12:00:00`),
        input.today ?? new Date(),
      )
    : null;
  const mp = parseMethodProfile(input.profile?.method_profile);
  const ea = ci.safety?.energyAvailability;
  const lean =
    input.weightKg && input.bodyFatPct != null && input.bodyFatPct > 0
      ? input.weightKg * (1 - input.bodyFatPct / 100)
      : null;
  return {
    minKcal: ci.safety?.floorKcal,
    maintenanceKcal: ci.maintenanceKcal ?? null,
    energy:
      ea?.exerciseKcalPerDay != null && ea.fatFreeMassKg
        ? {
            exerciseKcalPerDay: ea.exerciseKcalPerDay,
            fatFreeMassKg: ea.fatFreeMassKg,
          }
        : null,
    limits: {
      sex,
      ageYears,
      weightKg: input.weightKg,
      bmr: typeof ci.bmr === "number" ? ci.bmr : null,
      leanMassKg: lean,
      bodyFatPct: input.bodyFatPct,
      tracksMacros:
        mp.macrosTracking !== undefined
          ? mp.macrosTracking === "si"
          : Boolean(mp.tracksMacros),
      safety: safetyStatus(mp, sex, ageYears),
    },
  };
}
