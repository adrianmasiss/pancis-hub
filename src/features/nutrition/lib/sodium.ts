/**
 * Sodio del día contra el tope de la hipertensión (SEG-HTA-01). El tope lo
 * decide `safetyStatus`; si pasa o no, el validador único.
 */
import { validateHardLimits } from "@/features/method/lib/hard-limits";
import { parseMethodProfile } from "@/features/method/lib/profile";
import { safetyStatus } from "@/features/method/lib/safety";

type ItemWithSodium = { sodiumMg: number | null };

export type SodiumStatus = {
  maxMg: number;
  /** Sodio de lo registrado ese día (solo los alimentos que lo traen). */
  eatenMg: number;
  /** Alimentos registrados sin el dato de sodio: la suma se queda corta. */
  unknownItems: number;
  over: boolean;
  /** Por qué y la alternativa, del validador. */
  text: string | null;
  alternative: string | null;
};

export function sodiumStatus(
  methodProfile: unknown,
  meals: { items: ItemWithSodium[] }[],
): SodiumStatus | null {
  const profile = parseMethodProfile(methodProfile);
  const safety = safetyStatus(profile, null);
  if (safety.sodiumMaxMg === null) return null;
  const items = meals.flatMap((m) => m.items);
  const eatenMg = Math.round(
    items.reduce((sum, i) => sum + (i.sodiumMg ?? 0), 0),
  );
  const v = validateHardLimits({
    person: { sex: null, safety },
    nutrition: { calories: null, sodiumMg: eatenMg },
  }).violations.find((x) => x.id === "sodio");
  return {
    maxMg: safety.sodiumMaxMg,
    eatenMg,
    unknownItems: items.filter((i) => i.sodiumMg === null).length,
    over: Boolean(v),
    text: v?.text ?? null,
    alternative: v?.alternative ?? null,
  };
}
