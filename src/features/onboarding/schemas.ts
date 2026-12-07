/**
 * El registro de la cuenta pasó a los cuestionarios del método
 * (`features/method/lib/questionnaire.ts`, especificación §3). Aquí queda
 * la utilidad que usan otras pantallas.
 */

/** Convierte una lista separada por comas en valores limpios. */
export function parseCommaList(value: string | undefined): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}
