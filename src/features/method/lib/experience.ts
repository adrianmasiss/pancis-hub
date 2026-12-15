/**
 * Experiencia sin registrar (RUT-EXP-01, decisión del dueño 2026-12-15): la
 * prudencia va en sentidos distintos según para qué se use.
 *
 * - Rutina: como principiante (menos volumen, ejercicios estables y menos
 *   técnicos): `routineExperience`.
 * - Ritmo de crecimiento: la meta más baja (avanzado): `growthLevel` en
 *   `adjust.ts`.
 */
import type { Experience } from "./profile";

/** Lo que se usa para la rutina cuando no hay experiencia registrada. */
export const ROUTINE_UNKNOWN_EXPERIENCE: Experience = "menos_6_meses";

/**
 * La experiencia para armar la rutina: la guardada; si no hay, la que
 * respondió en el cuestionario; si tampoco, principiante.
 */
export function routineExperience(
  saved: Experience | null | undefined,
  answered?: Experience | null,
): Experience {
  return saved ?? answered ?? ROUTINE_UNKNOWN_EXPERIENCE;
}
