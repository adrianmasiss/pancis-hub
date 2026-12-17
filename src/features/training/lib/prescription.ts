/**
 * Recomendacion de series, repeticiones, RIR y descanso
 * (docs/02_PRODUCT_REQUIREMENTS.md 13), con las reglas del Metodo AMS.
 *
 * El metodo fija la base (2 series de 6–10 cerca del fallo) y la
 * prescripcion la ajusta al ejercicio (compuesto o aislado, brazos, demanda
 * tecnica, unilateralidad) y a la experiencia. Ya no cambia con el objetivo,
 * la posicion en la sesion ni el volumen semanal: el metodo no lo hace.
 *
 * Todo lo que sale de aqui es una SUGERENCIA. Se muestra aparte y no
 * modifica la rutina: aplicarla es siempre decision del usuario.
 */
import type {
  BiomechanicalExercise,
  ExperienceLevel,
  TrainingGoal,
} from "@/features/training/lib/biomechanics";

import reglas from "@/features/method/reglas.json";

/** Parámetros internos de las escalas 1–10 (nunca se muestran como evidencia). */
const E = reglas.valores.valoracion_ejercicio;

export type PrescriptionContext = {
  goal: TrainingGoal;
  experience: ExperienceLevel;
  /** Posicion del ejercicio en la sesion, empezando en 1. */
  positionInSession?: number;
  /** Series semanales que ya acumula el musculo principal. */
  weeklySetsForMuscle?: number;
};

export type Prescription = {
  sets: number;
  repsMin: number;
  repsMax: number;
  rir: number;
  restSeconds: number;
  /** Como progresar cuando el esquema se domina. */
  progression: string;
  /** Por que salio esta prescripcion. Nunca se muestra sin motivos. */
  reasons: string[];
};

/**
 * Un ejercicio se considera compuesto cuando mueve varias articulaciones
 * o deja fatiga alta. No se usa una lista de nombres: se deduce de los
 * datos del catalogo.
 */
export function isCompound(exercise: BiomechanicalExercise): boolean {
  const joints = exercise.joints.length;
  const fatigue = exercise.systemicFatigue ?? E.puntaje_por_defecto;
  return (
    joints >= E.compuesto.articulaciones_min ||
    fatigue >= E.compuesto.fatiga_desde
  );
}

/**
 * Prescripcion del Metodo AMS (seccion 8 y reglas comunes de las
 * plantillas), la base de la app desde 2026-11-25:
 *
 * - 2 series por ejercicio como base. Variante: 3 cuando el musculo no
 *   llega a ~10 series a la semana (Base §0B: ~10 es el punto de partida,
 *   y el volumen semanal si importa, con rendimientos decrecientes).
 * - 6–10 repeticiones; 5–8 en avanzados; brazos pesados, 5–10.
 * - Al fallo o muy cerca: 0–2 RIR. Principiantes, 1–2 las primeras semanas.
 * - Descanso de 3–5 min en compuestos y 2–3 min en aislados.
 * - Doble progresion.
 *
 * El objetivo ya no cambia el esquema: el metodo entrena hipertrofia cerca
 * del fallo en cualquier fase (la fase la decide la nutricion). Se conserva
 * en la firma porque lo pasan los llamadores.
 */
const M = reglas.valores;
const mid = (r: readonly number[]) => (r[0]! + r[1]!) / 2;
const METHOD_SETS = M.series_por_ejercicio.base;
/** Series semanales por músculo de referencia (Base §0B, ACSM 2026). */
const WEEKLY_SETS_REFERENCE = M.series_semanales_referencia;
/** Punto medio de cada rango de descanso; el pesado, el tope del compuesto. */
const REST = {
  compound: mid(M.descanso_seg.compuesto),
  isolation: mid(M.descanso_seg.aislado),
  heavyCompound: M.descanso_seg.compuesto[1]!,
} as const;

/** Suelo de descanso del metodo: 2 min (40 s «es perjudicial»). */
export const MIN_REST_SECONDS = M.descanso_seg.minimo_compuesto;

const ARM_MUSCLES = new Set([
  "biceps",
  "triceps",
  "antebrazo",
  "antebrazos",
  "braquial",
]);

function isArm(exercise: BiomechanicalExercise): boolean {
  return ARM_MUSCLES.has(
    exercise.primaryMuscle
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, ""),
  );
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export function recommendPrescription(
  exercise: BiomechanicalExercise,
  context: PrescriptionContext,
): Prescription {
  const compound = isCompound(exercise);
  const arm = isArm(exercise);
  const reasons: string[] = [
    "El Método AMS trabaja con pocas series efectivas, cerca del fallo, igual en cualquier fase.",
  ];

  // Variante con criterio: si el músculo queda bajo ~10 series semanales,
  // este ejercicio sube a 3 (documento principal §0B; Pelland 2026).
  const lowVolume =
    context.weeklySetsForMuscle != null &&
    context.weeklySetsForMuscle < WEEKLY_SETS_REFERENCE;
  const sets = lowVolume ? METHOD_SETS + 1 : METHOD_SETS;
  if (lowVolume)
    reasons.push(
      `Este músculo suma ${context.weeklySetsForMuscle} series a la semana; con ${METHOD_SETS + 1} aquí se acerca a las ~${WEEKLY_SETS_REFERENCE} que el método toma como punto de partida.`,
    );
  let [repsMin, repsMax] = (arm ? M.reps_brazos : M.reps.compuesto) as [
    number,
    number,
  ];
  if (context.experience === "avanzado")
    [repsMin, repsMax] = M.reps.compuesto_avanzado as [number, number];

  // 0–2 RIR. El valor unico es el punto de partida dentro de ese rango.
  let rir = mid(M.rir.base);
  if (context.experience === "principiante") {
    rir = M.rir.principiante_inicio[0]!;
    reasons.push(
      `Como estás empezando, las primeras semanas quédate a ${M.rir.principiante_inicio[0]}–${M.rir.principiante_inicio[1]} repeticiones del fallo mientras aprendes la técnica; después, ${M.rir.base[0]}–${M.rir.base[1]}.`,
    );
  } else if (context.experience === "avanzado" && !compound) {
    rir = M.rir.base[0]!;
  }
  if (
    (exercise.technicalDemand ?? E.puntaje_por_defecto) >=
    E.demanda.rir_extra_desde
  ) {
    rir = Math.max(rir, M.rir.base[1]!);
    reasons.push(
      `Tiene una técnica exigente: quédate a ~${M.rir.base[1]} del fallo para que cada repetición salga limpia.`,
    );
  }

  let rest: number = compound ? REST.compound : REST.isolation;
  if (
    compound &&
    (exercise.systemicFatigue ?? E.puntaje_por_defecto) >=
      E.fatiga.descanso_largo_desde
  )
    rest = REST.heavyCompound;
  reasons.push(
    compound
      ? `Es un compuesto: descansa ${M.descanso_seg.compuesto[0]! / 60}–${M.descanso_seg.compuesto[1]! / 60} min para llegar con fuerza a la siguiente serie. Descansos cortos quitan fuerza y músculo.`
      : `Es un aislado: descansa ${M.descanso_seg.aislado[0]! / 60}–${M.descanso_seg.aislado[1]! / 60} min entre series.`,
  );

  if (arm)
    reasons.push(
      `Brazos: pesado y al fallo, ${M.reps_brazos[0]}–${M.reps_brazos[1]} repeticiones. Puedes llegar a ${M.series_por_ejercicio.max} series, y repartirlos ${M.frecuencia_min_por_musculo}–${M.frecuencia_max_por_musculo} veces por semana rinde más que sumar ejercicios el mismo día.`,
    );
  if (context.experience === "avanzado")
    reasons.push(
      `Con tu experiencia el rango baja a ${M.reps.compuesto_avanzado[0]}–${M.reps.compuesto_avanzado[1]} repeticiones.`,
    );
  if (exercise.isUnilateral)
    reasons.push(
      "Es unilateral: las series indicadas son POR LADO, y la sesión tomará más tiempo.",
    );

  return {
    sets,
    repsMin,
    repsMax,
    rir: clamp(rir, M.rir.base[0]!, M.rir.base[1]!),
    restSeconds: clamp(rest, MIN_REST_SECONDS, M.descanso_seg.compuesto[1]!),
    progression: buildProgression(repsMin, repsMax, compound),
    reasons,
  };
}

/** Doble progresion del metodo: reps primero, despues el peso minimo. */
function buildProgression(
  repsMin: number,
  repsMax: number,
  compound: boolean,
): string {
  const kg = M.incrementos_carga.opciones_kg;
  const n = (x: number) => String(x).replace(".", ",");
  const increment = compound
    ? `${n(kg.barra[1]!)} a ${n(kg.barra[2]!)} kg`
    : `${n(kg.mancuernas[0]!)} a ${n(kg.mancuernas[2]!)} kg`;
  return `Doble progresión: con el mismo peso suma una repetición cada sesión hasta llegar a ${repsMax} en todas las series; entonces sube la carga lo mínimo posible (${increment}) y vuelve a ${repsMin}. Registra peso, repeticiones y RIR de cada serie.`;
}

/** Texto corto del esquema, para mostrarlo junto al ejercicio. */
export function formatPrescription(prescription: Prescription): string {
  return `${prescription.sets} x ${prescription.repsMin}-${prescription.repsMax} · RIR ${prescription.rir} · ${prescription.restSeconds}s`;
}
