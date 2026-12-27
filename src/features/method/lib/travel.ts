/**
 * Modo viaje (VIAJE-01, Método AMS 2026.12.27).
 *
 * De viaje o vacaciones, hasta `viaje.semanas_max` semanas: cuerpo completo
 * 2 veces por semana, ~60 min, 2 series en compuestos y 1 en aislados, al
 * fallo o muy cerca (RIR 0–1 con 6+ meses de experiencia; principiantes
 * 1–2; compuestos con peso libre, RIR 1, porque el fallo va solo en máquinas
 * y aislados, §5.5), con el equipo del hotel. Calorías en mantenimiento.
 *
 * Se arma con el motor normal (mismo catálogo, lesiones, equipo y semilla)
 * y después se aplica la prescripción de viaje. La rutina normal de 2 días
 * (`fb2`) no cambia: esto es una capa encima, solo para el viaje.
 *
 * Puro: todos los números salen de `reglas.valores.viaje`.
 */
import reglas from "@/features/method/reglas.json";
import {
  buildRoutine,
  minutesPerSet,
  setsFor,
  slotIsCompound,
  type EngineExercise,
  type EngineInput,
  type EngineRoutine,
  type EngineSlot,
} from "./routine-engine";
import { ACTION } from "./routine-actions";
import type { Experience } from "./profile";

const T = reglas.valores.viaje;
const DAY = 86_400_000;

/** RIR 0–1 solo con 6+ meses de experiencia. */
export const travelIsBeginner = (e: Experience) => e === "menos_6_meses";

/** Prescripción de viaje de un hueco (series y RIR). */
export function travelSlot(
  s: EngineSlot,
  ctx: { experience: Experience; machines: ReadonlySet<string> },
): EngineSlot {
  const compound = slotIsCompound(ACTION[s.action], s.exercise);
  const machine = s.exercise.equipment.some((id) => ctx.machines.has(id));
  const sets = compound ? T.series_compuesto : T.series_aislado;
  const rir = (
    travelIsBeginner(ctx.experience)
      ? T.rir_principiante
      : compound && !machine
        ? T.rir_compuesto_libre
        : T.rir
  ) as [number, number];
  return {
    ...s,
    sets,
    rirMin: rir[0],
    rirMax: rir[1],
    failureOk: (!compound || machine) && rir[0] === 0,
    ruleIds: [...new Set([...s.ruleIds, "VIAJE-01"])],
  };
}

/** Rutina de viaje: la del motor con 2 días y la prescripción de viaje. */
export function buildTravelRoutine(
  input: EngineInput,
  catalog: readonly EngineExercise[],
): EngineRoutine {
  const base = buildRoutine(
    {
      ...input,
      daysPerWeek: T.dias_por_semana,
      sessionMinutes: T.sesion_min,
      // De viaje no hay días fijos de entreno ni deporte.
      trainingDays: undefined,
      sportDays: undefined,
    },
    catalog,
  );
  const machines = new Set(input.machineItems);
  const byId = new Map(catalog.map((e) => [e.id, e]));
  const days = base.days.map((d) => {
    const slots = d.slots.map((s) =>
      travelSlot(s, { experience: input.experience, machines }),
    );
    const minutes = slots.reduce(
      (t, s) =>
        t +
        s.sets *
          minutesPerSet(
            slotIsCompound(ACTION[s.action], byId.get(s.exercise.id) ?? s.exercise),
          ),
      0,
    );
    return { ...d, slots, minutes: Math.round(minutes) };
  });
  // Volumen de viaje: solo las series que quedan (no hay mínimo semanal).
  const volume: EngineRoutine["volume"] = {};
  for (const [g, v] of Object.entries(base.volume)) {
    const sets = days
      .flatMap((d) => d.slots)
      .reduce((t, s) => t + setsFor(s.exercise.groups, g, s.sets), 0);
    volume[g as keyof EngineRoutine["volume"]] = {
      sets: Math.round(sets * 10) / 10,
      min: null,
      max: v!.max,
    };
  }
  const beginner = travelIsBeginner(input.experience);
  return {
    ...base,
    split: {
      ...base.split,
      label: `Viaje: cuerpo completo A/B (${T.dias_por_semana} días)`,
      styleRef: "R16",
      why: `De viaje alcanza con ${T.dias_por_semana} sesiones por semana de cuerpo completo para mantener el músculo (e incluso crecer un poco): pocas series, cerca del fallo, y no más de ${T.max_dias_entre_sesiones} días entre sesiones.`,
    },
    days,
    volume,
    // Las metas de volumen de la rutina normal no aplican en el viaje.
    shortByTime: [],
    notes: [
      `Modo viaje: ${T.series_compuesto} series en los compuestos y ${T.series_aislado} en los aislados, ~${T.sesion_min} min.`,
      beginner
        ? `Con menos de 6 meses entrenando, deja ${T.rir_principiante[0]}–${T.rir_principiante[1]} repeticiones en reserva.`
        : `Al fallo o muy cerca (RIR ${T.rir[0]}–${T.rir[1]}) en máquinas y aislados; en los compuestos con peso libre, RIR ${T.rir_compuesto_libre[0]}: el fallo va solo en máquinas y aislados.`,
      `No dejes pasar más de ${T.max_dias_entre_sesiones} días entre sesiones.`,
    ],
  };
}

/** ¿Fechas válidas? Hasta `viaje.semanas_max` semanas, sin empezar en el pasado. */
export function travelDatesError(
  startsOn: string,
  endsOn: string,
  todayIso: string,
): string | null {
  const s = Date.parse(`${startsOn}T12:00:00Z`);
  const e = Date.parse(`${endsOn}T12:00:00Z`);
  if (Number.isNaN(s) || Number.isNaN(e)) return "Revisa las fechas.";
  if (startsOn < todayIso) return "El viaje no puede empezar en el pasado.";
  if (e < s) return "La vuelta tiene que ser después de la salida.";
  const days = Math.round((e - s) / DAY) + 1;
  if (days > T.semanas_max * 7)
    return `El modo viaje dura como mucho ${T.semanas_max} semanas (${T.semanas_max * 7} días).`;
  return null;
}

/** Días desde la última sesión (VIAJE-AVISO-01): aviso si pasan del máximo. */
export function travelGapWarning(
  lastSessionIso: string | null,
  travelStartIso: string,
  todayIso: string,
): string | null {
  const from = lastSessionIso && lastSessionIso > travelStartIso
    ? lastSessionIso
    : travelStartIso;
  const days = Math.floor(
    (Date.parse(`${todayIso}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) /
      DAY,
  );
  if (days <= T.max_dias_entre_sesiones) return null;
  return `Llevas ${days} días sin entrenar. Para mantener el músculo no conviene pasar de ${T.max_dias_entre_sesiones}: una sesión de ${T.sesion_min} min con lo que haya alcanza.`;
}
