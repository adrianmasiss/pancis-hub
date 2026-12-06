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
  const fatigue = exercise.systemicFatigue ?? 5;
  return joints >= 2 || fatigue >= 7;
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
const METHOD_SETS = 2;
/** Series semanales por músculo de referencia (Base §0B, ACSM 2026). */
const WEEKLY_SETS_REFERENCE = 10;
const REST = { compound: 240, isolation: 150, heavyCompound: 300 } as const;

/** Suelo de descanso del metodo: 2 min (40 s «es perjudicial»). */
export const MIN_REST_SECONDS = 120;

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
      `Este músculo suma ${context.weeklySetsForMuscle} series a la semana; con 3 aquí se acerca a las ~10 que el método toma como punto de partida.`,
    );
  let [repsMin, repsMax] = arm ? [5, 10] : [6, 10];
  if (context.experience === "avanzado") [repsMin, repsMax] = [5, 8];

  // 0–2 RIR. El valor unico es el punto de partida dentro de ese rango.
  let rir = 1;
  if (context.experience === "principiante") {
    rir = 2;
    reasons.push(
      "Como estás empezando, las primeras semanas quédate a 1–2 repeticiones del fallo mientras aprendes la técnica; después, 0–2.",
    );
  } else if (context.experience === "avanzado" && !compound) {
    rir = 0;
  }
  if ((exercise.technicalDemand ?? 5) >= 8) {
    rir = Math.max(rir, 2);
    reasons.push(
      "Tiene una técnica exigente: quédate a ~2 del fallo para que cada repetición salga limpia.",
    );
  }

  let rest: number = compound ? REST.compound : REST.isolation;
  if (compound && (exercise.systemicFatigue ?? 5) >= 9)
    rest = REST.heavyCompound;
  reasons.push(
    compound
      ? "Es un compuesto: descansa 3–5 min para llegar con fuerza a la siguiente serie. Descansos cortos quitan fuerza y músculo."
      : "Es un aislado: descansa 2–3 min entre series.",
  );

  if (arm)
    reasons.push(
      "Brazos: pesado y al fallo, 5–10 repeticiones. Puedes llegar a 3 series, y repartirlos 2–3 veces por semana rinde más que sumar ejercicios el mismo día.",
    );
  if (context.experience === "avanzado")
    reasons.push("Con tu experiencia el rango baja a 5–8 repeticiones.");
  if (exercise.isUnilateral)
    reasons.push(
      "Es unilateral: las series indicadas son POR LADO, y la sesión tomará más tiempo.",
    );

  return {
    sets,
    repsMin,
    repsMax,
    rir: clamp(rir, 0, 2),
    restSeconds: clamp(rest, MIN_REST_SECONDS, 300),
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
  const increment = compound ? "2.5 a 5 kg" : "1 a 2.5 kg";
  return `Doble progresión: con el mismo peso suma una repetición cada sesión hasta llegar a ${repsMax} en todas las series; entonces sube la carga lo mínimo posible (${increment}) y vuelve a ${repsMin}. Registra peso, repeticiones y RIR de cada serie.`;
}

/** Texto corto del esquema, para mostrarlo junto al ejercicio. */
export function formatPrescription(prescription: Prescription): string {
  return `${prescription.sets} x ${prescription.repsMin}-${prescription.repsMax} · RIR ${prescription.rir} · ${prescription.restSeconds}s`;
}
