/**
 * Enlace a una búsqueda de Google: se abre en otra pestaña (o en el
 * navegador, desde la app instalada) y al cerrarla se vuelve a Pancis donde
 * estaba. Nada pasa por nuestro servidor.
 */
export function googleSearchUrl(
  query: string,
  { videos = false }: { videos?: boolean } = {},
): string {
  const q = encodeURIComponent(query.replace(/\s+/g, " ").trim());
  return `https://www.google.com/search?q=${q}${videos ? "&tbm=vid" : ""}`;
}

/** Videos de cómo se hace un ejercicio. */
export const exerciseSearchUrl = (name: string) =>
  googleSearchUrl(`${name} técnica cómo se hace`, { videos: true });

/** Información nutricional de un alimento (con la marca, si la tiene). */
export const foodSearchUrl = (name: string, brand?: string | null) =>
  googleSearchUrl(`${name} ${brand ?? ""} información nutricional`);
