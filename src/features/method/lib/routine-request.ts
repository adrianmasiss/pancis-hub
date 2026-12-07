/**
 * Del perfil (formato 2) al pedido que entiende el generador de rutinas de
 * hoy (`questionnaireSchema`). Es un puente: el motor del paso 5 leerá el
 * perfil y el inventario directamente.
 */
import {
  emphasisFrom,
  experienceToLevel,
  laggingFrom,
  type ProfileAnswers,
} from "./answers";
import {
  coarseEquipment,
  type EquipmentItem,
  type Inventory,
} from "./equipment";
import { INJURY_ZONES } from "./profile";

/** El generador de hoy arma hasta 4 días; 5 llega con el motor del paso 5. */
export const GENERATOR_MAX_DAYS = 4;

export type RoutineRequest = {
  daysPerWeek: number;
  sessionMinutes: number;
  sport: "ninguno" | "cardio" | "deporte" | "correr";
  lagging: "ninguno" | "brazos" | "torso_v" | "pierna_gluteo";
  level: "principiante" | "intermedio" | "avanzado";
  equipment: (
    "gimnasio" | "mancuernas" | "barra" | "maquinas" | "kettlebell" | "bandas"
  )[];
  limitations: string;
  emphasis: string[];
};

export function routineRequestFrom(
  a: ProfileAnswers,
  inventories: Pick<Inventory, "items">[],
  catalog: Pick<EquipmentItem, "id" | "group_id">[],
): { request: RoutineRequest; notice: string | null } {
  const days = a.trainingDaysPerWeek ?? 3;
  const zones = (a.injuryZones ?? []).map(
    (z) => INJURY_ZONES.find((x) => x.id === z)?.label.toLowerCase() ?? z,
  );
  const limitations = [
    zones.length ? `Molestias en: ${zones.join(", ")}.` : "",
    a.injuryMovements?.trim() ? `Le molesta: ${a.injuryMovements.trim()}.` : "",
  ]
    .filter(Boolean)
    .join(" ")
    .slice(0, 300);
  return {
    request: {
      daysPerWeek: Math.min(days, GENERATOR_MAX_DAYS),
      sessionMinutes: a.sessionMinutes ?? 60,
      sport: a.sport ?? "ninguno",
      lagging: laggingFrom(a.priorities),
      level: a.experience ? experienceToLevel(a.experience) : "principiante",
      equipment: coarseEquipment(inventories, catalog),
      limitations,
      emphasis: emphasisFrom(a.priorities),
    },
    notice:
      days > GENERATOR_MAX_DAYS
        ? `Elegiste ${days} días. Por ahora la rutina se arma con ${GENERATOR_MAX_DAYS} días de pesas y el quinto queda para cardio o deporte; la versión de ${days} días llega con el nuevo motor de rutinas.`
        : null,
  };
}
