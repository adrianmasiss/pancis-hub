/**
 * «Preguntar»: abre el chat de la rutina con el ejercicio (o la rutina) como
 * contexto y preguntas sugeridas. Lo que el chat proponga sigue el flujo de
 * confirmación (especificación §8.4).
 */
export function askHref({
  planId,
  exerciseId,
  back,
}: {
  planId: string;
  exerciseId?: string | null;
  /** A dónde vuelve «atrás» (una ruta de la app). */
  back?: string;
}): string {
  const q = new URLSearchParams({ plan: planId });
  if (exerciseId) q.set("ejercicio", exerciseId);
  if (back) q.set("volver", back);
  return `/entrenamiento/chat?${q.toString()}`;
}

/** Solo rutas propias de la app: nada de enlaces externos en «volver». */
export function safeBack(path: string | undefined, fallback: string): string {
  return path && path.startsWith("/") && !path.startsWith("//")
    ? path
    : fallback;
}
