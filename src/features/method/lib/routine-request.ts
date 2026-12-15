/**
 * Del perfil (formato 2) al pedido de rutina (`questionnaireSchema`). El
 * motor (`routine-engine.ts`) lee además el perfil y el inventario en el
 * servidor; esto lleva los días, los minutos y el aviso de la §5.1 que se
 * muestra antes de confirmar.
 */
import { routineExperience } from "./experience";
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
import { clampDays, fiveDaySuggestion } from "./routine-engine";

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
      daysPerWeek: clampDays(days),
      sessionMinutes: a.sessionMinutes ?? 60,
      sport: a.sport ?? "ninguno",
      lagging: laggingFrom(a.priorities),
      level: a.experience ? experienceToLevel(a.experience) : "principiante",
      equipment: coarseEquipment(inventories, catalog),
      limitations,
      emphasis: emphasisFrom(a.priorities),
    },
    // §5.1: con 5 días, antes de confirmar se sugiere 4 (o 3–4) si hace
    // falta. Si confirma igual, se respetan sus 5 días.
    notice:
      clampDays(days) === 5
        ? fiveDaySuggestion({
            experience: routineExperience(a.experience),
            sleepHours: a.sleepHours,
            stress: a.stress,
          })
        : null,
  };
}
