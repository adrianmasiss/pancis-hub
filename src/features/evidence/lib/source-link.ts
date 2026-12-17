/**
 * Enlace a la fuente original de un estudio (§10: «siempre enlazar a la
 * fuente original»): el DOI primero, luego PubMed y, si no tiene ninguno
 * (guías, fichas, registros de ensayos), la dirección guardada.
 */
export function sourceLink(
  doi: string | null,
  pmid: string | null,
  url: string | null = null,
): { url: string; label: string } | null {
  if (doi) return { url: `https://doi.org/${doi}`, label: `DOI ${doi}` };
  if (pmid)
    return {
      url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
      label: `PMID ${pmid}`,
    };
  if (url && /^https:\/\//.test(url)) {
    const host = new URL(url).hostname.replace(/^www\./, "");
    return { url, label: host };
  }
  return null;
}
