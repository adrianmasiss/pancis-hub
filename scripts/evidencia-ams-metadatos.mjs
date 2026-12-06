/**
 * Con la verificación (evidencia-ams-verificacion.json) y las decisiones a
 * mano (evidencia-ams-decisiones.json), baja los metadatos oficiales de cada
 * referencia: PubMed si tiene PMID, si no Crossref. Resultado en
 * scripts/datos/evidencia-ams.json. Reanudable.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { referencias } from "./evidencia-ams-parse.mjs";

const SALIDA = "scripts/datos/evidencia-ams.json";
const UA = { "User-Agent": "pancis-hub-evidencia/1.0" };
const verif = JSON.parse(
  readFileSync("scripts/datos/evidencia-ams-verificacion.json", "utf8"),
);
const decis = JSON.parse(
  readFileSync("scripts/datos/evidencia-ams-decisiones.json", "utf8"),
);
const hecho = existsSync(SALIDA)
  ? JSON.parse(readFileSync(SALIDA, "utf8"))
  : {};
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

async function json(url) {
  for (let i = 0; i < 4; i++) {
    const r = await fetch(url, { headers: UA });
    if (r.ok) return r.json();
    await espera(1500 * (i + 1));
  }
  throw new Error(`sin respuesta: ${url}`);
}
const eutils = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils";

async function pubmed(pmid) {
  const d = await json(
    `${eutils}/esummary.fcgi?db=pubmed&retmode=json&id=${pmid}`,
  );
  const s = d.result[pmid];
  const doi = s.articleids.find((a) => a.idtype === "doi")?.value ?? null;
  const pmcid = s.articleids.find((a) => a.idtype === "pmc")?.value ?? null;
  const autores = s.authors
    .filter((a) => a.authtype === "Author")
    .map((a) => a.name);
  return {
    titulo: s.title.replace(/\.$/, ""),
    autores:
      autores.length > 6
        ? `${autores.slice(0, 6).join(", ")} y cols.`
        : autores.join(", "),
    anio: Number(s.pubdate.slice(0, 4)),
    revista: s.source,
    volumen: s.volume || null,
    paginas: s.pages || null,
    doi,
    pmid,
    acceso_abierto: Boolean(pmcid),
    publicacion: s.pubtype ?? [],
  };
}
async function crossref(doi) {
  const m = (
    await json(`https://api.crossref.org/works/${encodeURIComponent(doi)}`)
  ).message;
  const autores = (m.author ?? []).map(
    (a) =>
      `${a.family ?? a.name}${
        a.given
          ? " " +
            a.given
              .split(/[ -]/)
              .map((x) => x[0])
              .join("")
          : ""
      }`,
  );
  return {
    titulo: (m.title?.[0] ?? "").replace(/<[^>]+>/g, ""),
    autores:
      autores.length > 6
        ? `${autores.slice(0, 6).join(", ")} y cols.`
        : autores.join(", "),
    anio: m.issued?.["date-parts"]?.[0]?.[0] ?? null,
    revista:
      m["short-container-title"]?.[0] ?? m["container-title"]?.[0] ?? null,
    volumen: m.volume ?? null,
    paginas: m.page ?? m["article-number"] ?? null,
    doi: m.DOI.toLowerCase(),
    pmid: null,
    acceso_abierto: false,
    publicacion: [m.type],
  };
}
async function pmidDeDoi(doi) {
  const d = await json(
    `${eutils}/esearch.fcgi?db=pubmed&retmode=json&term=${encodeURIComponent(doi)}[doi]`,
  );
  const ids = d.esearchresult?.idlist ?? [];
  return ids.length === 1 ? ids[0] : null;
}

for (const ref of referencias()) {
  if (hecho[ref.cita]) continue;
  const clave = Object.keys(decis).find(
    (k) => k !== "_nota" && ref.cita.startsWith(k),
  );
  const d = clave ? decis[clave] : {};
  let meta;
  if (d.url) {
    meta = {
      titulo: d.titulo,
      autores: d.autores,
      anio: d.anio ?? ref.anio,
      revista: null,
      volumen: null,
      paginas: null,
      doi: null,
      pmid: null,
      acceso_abierto: true,
      publicacion: [],
      url: d.url,
      tipo: d.tipo,
    };
  } else {
    const pmid =
      d.pmid ?? (d.doi ? null : verif[ref.cita]?.candidatos?.[0]?.pmid);
    const doi = d.doi ?? verif[ref.cita]?.candidatos?.[0]?.doi;
    if (pmid) meta = await pubmed(pmid);
    else {
      const p = await pmidDeDoi(doi);
      meta = p ? await pubmed(p) : await crossref(doi);
    }
    await espera(400);
  }
  hecho[ref.cita] = { ...meta, nota: d.nota ?? null };
  writeFileSync(SALIDA, JSON.stringify(hecho, null, 2));
  console.log(
    `${meta.pmid ? "PMID " + meta.pmid : meta.doi ? "DOI " + meta.doi : "URL"} | ${meta.anio} | ${meta.titulo.slice(0, 80)}`,
  );
}
