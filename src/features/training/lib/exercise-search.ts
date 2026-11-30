/**
 * Búsqueda de ejercicios en español o en inglés.
 *
 * La columna `search_text` del catálogo junta el nombre en español y el
 * original en inglés, en minúsculas y sin tildes. La búsqueda parte lo que se
 * escribe en palabras y exige todas, en cualquier orden: «curl biceps»,
 * «bíceps curl» y «dumbbell curl» encuentran «Curl de bíceps con mancuernas».
 */

/** Palabras que no ayudan a distinguir un ejercicio de otro. */
const VACIAS = new Set([
  "de",
  "del",
  "con",
  "en",
  "la",
  "el",
  "los",
  "las",
  "y",
  "a",
  "al",
  "the",
  "with",
  "on",
  "of",
  "and",
]);

export function palabrasDeBusqueda(texto: string): string[] {
  const palabras = texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    // Signos que romperían el filtro de PostgREST o el patrón de ilike.
    .replace(/[%_,()"{}.\\*]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  const utiles = palabras.filter((p) => !VACIAS.has(p));
  return [...new Set(utiles.length ? utiles : palabras)].slice(0, 6);
}

/** Condición para `.or()` de PostgREST: todas las palabras en search_text. */
export function condicionDeBusqueda(texto: string): string | null {
  const palabras = palabrasDeBusqueda(texto);
  if (!palabras.length) return null;
  const partes = palabras.map((p) => `search_text.ilike.%${p}%`);
  return partes.length === 1 ? partes[0]! : `and(${partes.join(",")})`;
}

/** Aplica la búsqueda a una consulta del catálogo (una ilike por palabra). */
export function filtrarPorTexto<
  Q extends { ilike(columna: "search_text", patron: string): Q },
>(consulta: Q, texto: string): Q {
  return palabrasDeBusqueda(texto).reduce(
    (q, p) => q.ilike("search_text", `%${p}%`),
    consulta,
  );
}
