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

const CACHE = "scripts/datos/evidencia-ams-verificacion.json";
const UA = { "User-Agent": "pancis-hub-evidencia/1.0" };
const cache = existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, "utf8")) : {};
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

const norm = (s) =>
  (s ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, " ");
const palabras = (s) =>
  new Set(
    norm(s)
      .split(/\s+/)
      .filter((w) => w.length > 3),
  );

function puntaje(ref, item) {
  const apellido = norm(ref.autores?.split(/[ ,]/)[0]);
  const autores = (item.author ?? []).map((a) => norm(a.family));
  const anio =
    item.issued?.["date-parts"]?.[0]?.[0] ??
    item.published?.["date-parts"]?.[0]?.[0];
  const titulo = (item.title ?? [""])[0];
  const pw = palabras(ref.titulo);
  const tw = palabras(titulo);
  const comun = [...pw].filter(
    (w) => tw.has(w) || [...tw].some((t) => t.startsWith(w.slice(0, 5))),
  ).length;
  let p = 0;
  if (apellido && autores[0]?.includes(apellido.split(" ").pop())) p += 3;
  else if (
    apellido &&
    autores.some((a) => a.includes(apellido.split(" ").pop()))
  )
    p += 1;
  if (anio === ref.anio) p += 2;
  else if (anio && Math.abs(anio - ref.anio) === 1) p += 1;
  p += Math.min(4, (4 * comun) / Math.max(1, pw.size));
  const vol = ref.revista?.match(/(\d+):(\S+)/);
  if (vol && item.volume === vol[1]) p += 1;
  if (
    vol &&
    (item.page?.split("-")[0] === vol[2] || item["article-number"] === vol[2])
  )
    p += 1;
  return {
    p: Math.round(p * 10) / 10,
    anio,
    titulo,
    autores: autores.slice(0, 3),
  };
}

async function crossref(ref) {
  const q = new URLSearchParams({
    "query.bibliographic": `${ref.titulo} ${ref.revista ?? ""}`,
    rows: "8",
    select:
      "DOI,title,author,issued,published,container-title,short-container-title,volume,page,article-number,type",
  });
  const apellido = ref.autores?.match(
    /^[\p{L}'-]+(?:\s[a-z]+\s[\p{L}'-]+)?/u,
  )?.[0];
  if (apellido && !/^(ACSM|USDA|EFSA|NIH)/.test(apellido))
    q.set("query.author", apellido);
  if (ref.anio)
    q.set(
      "filter",
      `from-pub-date:${ref.anio - 1},until-pub-date:${ref.anio + 1}`,
    );
  for (let i = 0; i < 4; i++) {
    const r = await fetch(`https://api.crossref.org/works?${q}`, {
      headers: UA,
    });
    if (r.ok) return (await r.json()).message.items;
    await espera(2000 * (i + 1));
  }
  throw new Error("crossref no responde");
}

async function pmidDe(doi) {
  const u = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&retmode=json&term=${encodeURIComponent(doi)}[doi]`;
  for (let i = 0; i < 3; i++) {
    const r = await fetch(u, { headers: UA });
    if (r.ok) {
      const ids = (await r.json()).esearchresult?.idlist ?? [];
      return ids.length === 1 ? ids[0] : null;
    }
    await espera(1500);
  }
  return null;
}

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
