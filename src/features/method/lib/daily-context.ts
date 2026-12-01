import type { WeeklyCheckin } from "../checkin";
import type { MethodProfile } from "./profile";

const r1 = (n: number) => Math.round(n * 10) / 10;

/**
 * El bloque [CONTEXTO DEL USUARIO] del chat diario (Guía §14.1): solo lo
 * necesario y resumido (promedios, no listas), para que el chat no pregunte
 * lo que la app ya sabe.
 */
export function dailyContext(
  c: WeeklyCheckin,
  p: MethodProfile,
  consumed: { calories: number; proteinG: number },
  targets: { calories: number; proteinG: number } | null,
) {
  const i = c.input;
  return {
    fase: `${c.phaseLabel} · semana ${i.weekNumber}`,
    metaPasos: c.stepsGoal,
    hoy: {
      restanKcal: targets
        ? Math.round(targets.calories - consumed.calories)
        : null,
      restanProteina: targets
        ? Math.round(targets.proteinG - consumed.proteinG)
        : null,
      pasos: c.todayLog.steps,
      sueño: c.todayLog.sleepHours,
    },
    semana: {
      pesoPromedio: i.avgCurrent !== null ? r1(i.avgCurrent) : null,
      pesoPromedioAnterior: i.avgPrevious !== null ? r1(i.avgPrevious) : null,
      cinturaCambio3Semanas: c.waistChange,
      pasosPromedio: c.stepsAvg,
      sueñoPromedio: i.sleepAvg !== null ? r1(i.sleepAvg) : null,
      cumplioLaComida:
        i.adherence !== null ? `${Math.round(i.adherence * 100)} %` : null,
      cargasBajan2Semanas: i.loadsDown2Weeks,
    },
    checkIn: c.appliedRecently
      ? `Ya ajustó ${c.appliedRecently.what} esta semana; próximo check-in ${c.appliedRecently.nextOn}`
      : `${c.adjustment.title} (regla ${c.adjustment.rule})`,
    alarmas: c.adjustment.alarms,
    perfil: {
      lesiones: p.injuryList?.length
        ? p.injuryList
        : p.injuries
          ? [p.injuries]
          : [],
      equipo: p.equipment ?? null,
      cocina: p.cooking ?? null,
      comeAfuera: p.eatingOut ?? null,
      presupuesto: p.budget ?? null,
      evento: p.eventDate
        ? `${p.eventLabel ?? "evento"} el ${p.eventDate}`
        : null,
    },
  };
}

export type DailyContext = ReturnType<typeof dailyContext>;
