/**
 * Generación de rutina en segundo plano: sus etapas y el tiempo estimado.
 * Todo puro; lo usan la acción (que escribe la etapa) y la pantalla de
 * avance (que la muestra).
 */

export const GENERATION_STAGES = [
  { id: "leyendo", label: "Leyendo tu perfil y tus lesiones", weight: 0.06 },
  {
    id: "eligiendo",
    label: "Armando el split, el volumen y los ejercicios",
    weight: 0.1,
  },
  { id: "generando", label: "Explicando por qué cada ejercicio", weight: 0.6 },
  {
    id: "revisando",
    label: "Revisando la lista de control del método",
    weight: 0.08,
  },
  { id: "corrigiendo", label: "Corrigiendo lo que no cumplía", weight: 0.1 },
  { id: "guardando", label: "Guardando tu rutina", weight: 0.06 },
] as const;

export type GenerationStage = (typeof GENERATION_STAGES)[number]["id"];

export function isGenerationStage(s: string): s is GenerationStage {
  return GENERATION_STAGES.some((x) => x.id === s);
}

/** Sin historial: lo que suele tardar (una llamada a Gemini «rápido» para el «por qué»). */
export const DEFAULT_ESTIMATE_MS = 40_000;
/** Más de esto y la función ya se cortó (maxDuration 300 s). */
export const JOB_STALE_MS = 330_000;

/**
 * Tiempo estimado: la mediana de las últimas generaciones que terminaron
 * bien, acotada a 40 s – 4 min. Sin historial, `DEFAULT_ESTIMATE_MS`.
 */
export function estimateMs(pastDurationsMs: number[]): number {
  const ok = pastDurationsMs.filter((d) => d > 5_000 && d < 300_000);
  if (!ok.length) return DEFAULT_ESTIMATE_MS;
  const sorted = [...ok].sort((a, b) => a - b);
  const mid = sorted[Math.floor(sorted.length / 2)]!;
  return Math.min(240_000, Math.max(40_000, mid));
}

/**
 * Avance de 0 a 1 para la barra. Las etapas ya pasadas cuentan enteras; la
 * actual avanza con el tiempo sin llegar nunca a su final (se acerca de forma
 * asintótica), así la barra no se detiene ni miente que ya terminó.
 */
export function progressFor(
  stage: GenerationStage,
  elapsedMs: number,
  estimate: number,
): number {
  let before = 0;
  for (const s of GENERATION_STAGES) {
    if (s.id === stage) break;
    before += s.weight;
  }
  const current = GENERATION_STAGES.find((s) => s.id === stage)!.weight;
  const expectedSoFar = before * estimate;
  const inStage = Math.max(0, elapsedMs - expectedSoFar);
  const stageMs = current * estimate;
  const fraction = 1 - Math.exp(-inStage / Math.max(1, stageMs));
  return Math.min(0.97, before + current * 0.92 * fraction);
}

/**
 * «≈ 1 min», «≈ 40 s», «Casi lista». Si ya pasó el estimado pero la etapa
 * dice que falta (la IA tardó más), «Un poco más»: no promete lo que no es.
 */
export function remainingLabel(
  elapsedMs: number,
  estimate: number,
  progress = 0,
): string {
  const left = estimate - elapsedMs;
  if (left <= 8_000)
    return progress && progress < 0.8 ? "Un poco más" : "Casi lista";
  if (left < 60_000)
    return `≈ ${Math.max(10, Math.round(left / 10_000) * 10)} s`;
  const min = Math.round(left / 30_000) / 2;
  return `≈ ${min.toLocaleString("es-ES")} min`;
}
