/**
 * La guía de la rutina del lado del servidor (entreno-mejoras): el contexto
 * de la persona (metas de series, tiempo, equipo y molestias) y la foto de
 * una rutina en borrador lista para `routineGuide`. Solo servidor; no es un
 * archivo de acciones.
 */
import reglas from "@/features/method/reglas.json";
import type { createClient } from "@/lib/supabase/server";
import {
  injuredJoints,
  volumeTargets,
  type EngineInput,
} from "@/features/method/lib/routine-engine";
import { sportWeekdayIndexes } from "@/features/method/lib/sport-days";
import { loadEngineInput } from "./engine-input";
import type { GuideCtx } from "./lib/guide-draft";

type Supa = Awaited<ReturnType<typeof createClient>>;

const V = reglas.valores;

export type { DraftDay, DraftExercise, GuideCtx } from "./lib/guide-draft";
export { draftToSnapshot, guideOf } from "./lib/guide-draft";

export type GuideContext = GuideCtx & { engineInput: EngineInput };

/** Metas, tiempo, equipo y molestias de la persona (las mismas del motor). */
export async function loadGuideContext(
  supabase: Supa,
  userId: string,
  daysPerWeek?: number,
): Promise<GuideContext> {
  const { p, engineInput, inventory, injuryZones } = await loadEngineInput(
    supabase,
    userId,
    {
      // Sin días elegidos, el piso del rango del método (solo para el motor).
      daysPerWeek: daysPerWeek ?? V.dias_pesas_rango[0]!,
      // Se reemplaza abajo con la del perfil: aquí solo hace falta un valor.
      sessionMinutes: V.sesion_minutos_opciones[1]!,
      level: "principiante",
      equipment: [],
    },
  );
  // Pregunta 11; sin respuesta, la opción del medio del cuestionario.
  const maxMinutes = p.sessionMinutes ?? V.sesion_minutos_opciones[1]!;
  const input = { ...engineInput, sessionMinutes: maxMinutes };
  const zoneLabels = injuryZones.flatMap((z) =>
    z === "otra" ? [] : [z === "espalda_baja" ? "espalda baja" : z],
  );
  return {
    targets: volumeTargets(input),
    maxMinutes,
    engineInput: input,
    options: {
      inventory,
      injuredJoints: injuredJoints(injuryZones),
      injuryZones: zoneLabels,
      legPriority: (p.priorities ?? []).some(
        (x) => x === "pierna" || x === "gluteo",
      ),
      priorities: p.priorities ?? [],
      sportWeekdays: sportWeekdayIndexes(p),
    },
  };
}
