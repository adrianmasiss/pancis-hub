/**
 * Busca cada referencia de la Base científica AMS en Crossref (y su PMID en
 * PubMed) y guarda los candidatos en scripts/datos/evidencia-ams-verificacion.json.
 * Reanudable: lo ya buscado no se repite. La decisión final (cuál candidato
 * es el bueno) la toma una revisión a mano en evidencia-ams-decisiones.json.
 *
 *   node scripts/evidencia-ams-verificar.mjs
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { referencias } from "./evidencia-ams-parse.mjs";
import { crossref, espera, pmidDe, puntaje } from "./evidencia-ams-lib.mjs";

const CACHE = "scripts/datos/evidencia-ams-verificacion.json";
const cache = existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, "utf8")) : {};

const refs = referencias();
for (const [i, ref] of refs.entries()) {
  const k = ref.cita;
  if (cache[k]) continue;
  if (!ref.anio) {
    cache[k] = { candidatos: [] };
    continue;
  }
  const items = await crossref(ref);
  const candidatos = items
    .map((it) => ({
      doi: it.DOI,
      revista:
        (it["short-container-title"] ?? it["container-title"] ?? [])[0] ?? null,
      volumen: it.volume ?? null,
      paginas: it.page ?? it["article-number"] ?? null,
      tipo: it.type,
      ...puntaje(ref, it),
    }))
    .sort((a, b) => b.p - a.p)
    .slice(0, 3);
  if (candidatos[0]) {
    candidatos[0].pmid = await pmidDe(candidatos[0].doi);
    await espera(400);
  }
  cache[k] = { candidatos };
  writeFileSync(CACHE, JSON.stringify(cache, null, 2));
  console.log(
    `${i + 1}/${refs.length} ${candidatos[0]?.p ?? "-"} ${ref.autores} ${ref.anio} → ${candidatos[0]?.titulo?.slice(0, 70)}`,
  );
  await espera(300);
}
writeFileSync(CACHE, JSON.stringify(cache, null, 2));
