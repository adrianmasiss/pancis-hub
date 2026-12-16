/**
 * Huella corta y estable de los documentos del método (FNV-1a, 32 bits, en
 * hex). La usan `npm run metodo` (para versionar la base) y la app (para
 * pedir a PostgreSQL los fragmentos de SU versión). Sin imports: el script de
 * Node la importa directo.
 */
export function docsHash(...parts: string[]): string {
  let h = 0x811c9dc5;
  for (const part of parts)
    for (let i = 0; i < part.length; i++) {
      h ^= part.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
  return h.toString(16).padStart(8, "0");
}
