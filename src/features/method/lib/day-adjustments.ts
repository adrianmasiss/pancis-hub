/**
 * Ajustes por día (especificación §4.6): día con cardio o deporte extra y
 * alcohol. Son propuestas para ese día; el objetivo guardado no cambia.
 *
 * Puro. Todo número sale de `reglas.json` (los 4 y 9 kcal/g de proteína,
 * carbohidratos y grasa son los factores de Atwater, los mismos de todo el
 * motor).
 */
import reglas from "../reglas.json";
import type { MetKey } from "./energy-availability";

const V = reglas.valores;

type DayTargets = {
  calories: number;
  proteinG: number;
  carbohydrateG: number;
  fatG: number;
};

export type ExtraActivityAdjustment = {
  /** Lo que dice la fórmula o el reloj, antes de descontar. */
  estimatedKcal: number;
  /** Lo que se suma: el 50–75 % (gasto_extra_cuenta_pct o reloj_cuenta_pct). */
  extraKcal: { min: number; max: number };
  /** Casi todo en carbohidratos, como un snack extra. */
  extraCarbsG: { min: number; max: number };
  text: string;
};

/**
 * Día con cardio o deporte extra. Con `watchKcal` usa lo que dice el reloj;
 * si no, MET × kg × horas del Compendio 2024.
 */
export function extraActivityAdjustment(input: {
  weightKg: number;
  met?: MetKey;
  minutes?: number;
  watchKcal?: number;
}): ExtraActivityAdjustment | null {
  const fromWatch = input.watchKcal != null && input.watchKcal > 0;
  const estimated = fromWatch
    ? input.watchKcal!
    : input.met && input.minutes && input.minutes > 0
      ? V.met[input.met] * input.weightKg * (input.minutes / 60)
      : null;
  if (estimated === null) return null;
  const [lo, hi] = (
    fromWatch ? V.reloj_cuenta_pct : V.gasto_extra_cuenta_pct
  ) as [number, number];
  const extraKcal = {
    min: Math.round(estimated * lo),
    max: Math.round(estimated * hi),
  };
  const extraCarbsG = {
    min: Math.round(extraKcal.min / 4),
    max: Math.round(extraKcal.max / 4),
  };
  return {
    estimatedKcal: Math.round(estimated),
    extraKcal,
    extraCarbsG,
    text: `Hoy suma ${extraKcal.min}–${extraKcal.max} kcal (el ${Math.round(lo * 100)}–${Math.round(hi * 100)} % de las ~${Math.round(estimated)} kcal ${fromWatch ? "que marca el reloj, que suele sobreestimar" : "estimadas con el Compendio 2024"}), casi todo en carbohidratos: un snack extra de ${extraCarbsG.min}–${extraCarbsG.max} g en vez de agrandar todas las comidas.`,
  };
}

export type AlcoholAdjustment = {
  alcoholKcal: number;
  /** El día con el alcohol dentro: las calorías no cambian. */
  targets: DayTargets & { alcoholG: number };
  /** El alcohol no cabe sin bajar la grasa del 20 % o los carbos a 0. */
  exceeds: boolean;
  text: string;
};

/**
 * Alcohol a `alcohol_kcal_g`, descontado de carbohidratos y grasa (nunca de
 * la proteína), sin bajar la grasa de su piso (`grasa_pct`).
 */
export function alcoholAdjustment(
  base: DayTargets,
  alcoholG: number,
): AlcoholAdjustment {
  const alcoholKcal = Math.round(alcoholG * V.alcohol_kcal_g);
  const fatFloorG = (base.calories * V.grasa_pct) / 9;
  const carbKcal = base.carbohydrateG * 4;
  const fatSpareKcal = Math.max(0, (base.fatG - fatFloorG) * 9);
  // En proporción a lo que cada uno aporta, con la grasa hasta su piso.
  const share =
    carbKcal + fatSpareKcal > 0 ? fatSpareKcal / (carbKcal + fatSpareKcal) : 0;
  let fromFat = Math.min(fatSpareKcal, alcoholKcal * share);
  let fromCarbs = Math.min(carbKcal, alcoholKcal - fromFat);
  // Lo que no cupo en un lado, al otro.
  fromFat = Math.min(fatSpareKcal, alcoholKcal - fromCarbs);
  fromCarbs = Math.min(carbKcal, alcoholKcal - fromFat);
  const exceeds = fromFat + fromCarbs < alcoholKcal - 0.5;
  const targets = {
    calories: base.calories,
    proteinG: base.proteinG,
    carbohydrateG: Math.round((carbKcal - fromCarbs) / 4),
    fatG: Math.round(base.fatG - fromFat / 9),
    alcoholG,
  };
  return {
    alcoholKcal,
    targets,
    exceeds,
    text: exceeds
      ? `${alcoholG} g de alcohol son ${alcoholKcal} kcal y no caben en tu día sin bajar la grasa del ${Math.round(V.grasa_pct * 100)} % ni tocar la proteína. Mejor menos cantidad.`
      : `${alcoholG} g de alcohol son ${alcoholKcal} kcal (${V.alcohol_kcal_g} kcal/g): se descuentan de carbohidratos y grasa, nunca de la proteína. Mejor evitarlo en las horas después de entrenar.`,
  };
}
