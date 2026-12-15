/**
 * Recalibración del mantenimiento con datos reales (CALC-RECAL-01,
 * especificación §4.2 punto 4; claim NUT-002).
 *
 *   mantenimiento real = calorías promedio registradas
 *                        − (cambio de peso en kg × kcal_por_kg_peso ÷ días)
 *
 * El cambio de peso sale de la tendencia (promedio móvil de
 * `promedio_movil_peso_dias` días), no de pesos sueltos. Desde que hay
 * `recalibracion_semanas` de registros, este valor reemplaza a la fórmula.
 *
 * Puro. Todo número sale de `reglas.json`.
 */
import reglas from "../reglas.json";

const V = reglas.valores;
const DAY = 86_400_000;

export type DailyIntake = { date: string; kcal: number };
export type WeightPoint = { date: string; kg: number };

export type Recalibration =
  | {
      status: "ok";
      /** El mantenimiento real, redondeado como el de la fórmula. */
      maintenanceKcal: number;
      avgIntakeKcal: number;
      loggedDays: number;
      /** Cambio de la tendencia de peso entre el inicio y el final (kg). */
      trendChangeKg: number;
      /** Días entre los dos promedios móviles. */
      trendDays: number;
      from: string;
      to: string;
    }
  | { status: "insuficiente"; reason: string };

const t = (iso: string) => Date.parse(`${iso.slice(0, 10)}T12:00:00Z`);
const mean = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;

/**
 * @param today Último día de la ventana (YYYY-MM-DD). Se usan los
 *   `recalibracion_semanas[1]` × 7 días que terminan ahí.
 * @param bmr Si el resultado queda bajo el basal, los registros están
 *   incompletos (nadie mantiene su peso comiendo menos que su basal): no se
 *   recalibra.
 */
export function recalibrateMaintenance(input: {
  intake: DailyIntake[];
  weights: WeightPoint[];
  today: string;
  bmr?: number;
}): Recalibration {
  const [minWeeks, maxWeeks] = V.recalibracion_semanas as [number, number];
  const windowDays = maxWeeks * 7;
  const minLogged = minWeeks * 7;
  const avgDays = V.promedio_movil_peso_dias;
  const end = t(input.today);
  const start = end - (windowDays - 1) * DAY;
  const inWindow = (d: string) => t(d) >= start && t(d) <= end;

  // Un día cuenta si tiene comidas registradas.
  const days = new Map<string, number>();
  for (const i of input.intake)
    if (inWindow(i.date) && i.kcal > 0)
      days.set(
        i.date.slice(0, 10),
        (days.get(i.date.slice(0, 10)) ?? 0) + i.kcal,
      );
  if (days.size < minLogged)
    return {
      status: "insuficiente",
      reason: `Hacen falta ${minWeeks}–${maxWeeks} semanas de comidas registradas (llevas ${days.size} días en las últimas ${maxWeeks}).`,
    };

  const weights = input.weights.filter((w) => inWindow(w.date) && w.kg > 0);
  const block = (from: number, to: number) =>
    weights.filter((w) => t(w.date) >= from && t(w.date) <= to);
  const first = block(start, start + (avgDays - 1) * DAY);
  const last = block(end - (avgDays - 1) * DAY, end);
  // Un promedio necesita más de un peso: con uno solo sería un peso suelto.
  if (first.length < 2 || last.length < 2)
    return {
      status: "insuficiente",
      reason: `Hace falta pesarse varias veces en la primera y en la última semana para usar la tendencia (promedio de ${avgDays} días), no pesos sueltos.`,
    };

  const firstAvg = mean(first.map((w) => w.kg));
  const lastAvg = mean(last.map((w) => w.kg));
  const trendDays =
    (mean(last.map((w) => t(w.date))) - mean(first.map((w) => t(w.date)))) /
    DAY;
  if (!(trendDays > 0))
    return {
      status: "insuficiente",
      reason: "Faltan pesos para la tendencia.",
    };

  const trendChangeKg = lastAvg - firstAvg;
  const avgIntakeKcal = mean([...days.values()]);
  const raw = avgIntakeKcal - (trendChangeKg * V.kcal_por_kg_peso) / trendDays;
  const step = V.redondeo_mantenimiento_kcal;
  const maintenanceKcal = Math.round(raw / step) * step;

  if (input.bmr !== undefined && maintenanceKcal < input.bmr)
    return {
      status: "insuficiente",
      reason:
        "Con estos registros el mantenimiento quedaría por debajo de tu basal, así que probablemente faltan comidas por anotar. Seguimos con la fórmula.",
    };

  const sorted = [...days.keys()].sort();
  return {
    status: "ok",
    maintenanceKcal,
    avgIntakeKcal: Math.round(avgIntakeKcal),
    loggedDays: days.size,
    trendChangeKg: Math.round(trendChangeKg * 100) / 100,
    trendDays: Math.round(trendDays * 10) / 10,
    from: sorted[0]!,
    to: sorted.at(-1)!,
  };
}
