/**
 * Búsqueda en Crossref y PubMed del verificador de evidencia-ams, compartida
 * por `evidencia-ams-verificar.mjs` (Base científica) y
 * `etiquetas-ejercicios-verificar.mjs` (referencias de las etiquetas de
 * ejercicios). Una referencia es `{ autores, anio, titulo, revista }`.
 */
export const UA = { "User-Agent": "pancis-hub-evidencia/1.0" };
export const espera = (ms) => new Promise((r) => setTimeout(r, ms));

export const norm = (s) =>
  (s ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, " ");
export const palabras = (s) =>
  new Set(
    norm(s)
      .split(/\s+/)
      .filter((w) => w.length > 3),
  );

export function puntaje(ref, item) {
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

export async function crossref(ref) {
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

export async function pmidDe(doi) {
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
