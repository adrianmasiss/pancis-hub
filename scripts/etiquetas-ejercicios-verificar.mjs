/**
 * Busca el DOI y el PMID de las referencias de las etiquetas de ejercicios
 * (docs/contexto/02-biblioteca-ejercicios/exercise_tag_references.csv) que no
 * los traen, con el verificador de evidencia-ams (Crossref + PubMed).
 *
 * Regla (decisión del dueño, paso 8): el enlace se agrega SOLO si el primer
 * autor y el título coinciden con el registro de Crossref; si no, la
 * referencia queda sin enlace. Nunca se adivina.
 *
 * - Coincide el autor: el apellido del primer autor citado es el del primer
 *   autor del registro.
 * - Coincide el título: al menos el 80 % de las palabras de cada título está
 *   en el otro (en las dos direcciones, para no aceptar un título contenido
 *   en otro más largo).
 * - El año puede diferir en 1 (publicación en línea frente a impresa).
 * - Si la cita nombra la revista, la del registro tiene que ser la misma
 *   (abreviada o no): así un resumen de congreso con el mismo título, en
 *   otra revista, no pasa por el artículo.
 *
 * Guarda cada búsqueda y su decisión en
 * scripts/datos/etiquetas-ejercicios-verificacion.json (reanudable) y escribe
 * el DOI y el PMID aceptados en el CSV. Después: `npm run metodo`.
 *
 *   node scripts/etiquetas-ejercicios-verificar.mjs
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import {
  crossref,
  espera,
  norm,
  palabras,
  pmidDe,
} from "./evidencia-ams-lib.mjs";

const CSV =
  "docs/contexto/02-biblioteca-ejercicios/exercise_tag_references.csv";
const CACHE = "scripts/datos/etiquetas-ejercicios-verificacion.json";
const cache = existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, "utf8")) : {};

/** «Maeo S et al. (2025). Título. Revista.» → partes. */
export function parseCita(cita) {
  const m = cita.match(/^(.+?)\s*\((\d{4})\)\.\s*(.+)$/);
  if (!m) return null;
  const [, autores, anio, conUrl] = m;
  const resto = conUrl.replace(/\s*https?:\/\/\S+/g, "").trim();
  const t = resto.match(/^(.+?[.?])\s+(.+)$/);
  return {
    autores,
    anio: Number(anio),
    titulo: (t ? t[1] : resto).replace(/\.$/, ""),
    revista: t ? t[2].replace(/\.\s*$/, "") : null,
  };
}

const apellido = (autores) =>
  norm(autores.split(/,| et al| y cols/)[0].replace(/\s+[A-Z]{1,3}$/, ""))
    .trim()
    .split(" ")
    .pop();

function cobertura(a, b) {
  const wa = palabras(a);
  const wb = palabras(b);
  if (!wa.size || !wb.size) return 0;
  const en = (x, set) =>
    set.has(x) || [...set].some((y) => y.slice(0, 5) === x.slice(0, 5));
  const ab = [...wa].filter((w) => en(w, wb)).length / wa.size;
  const ba = [...wb].filter((w) => en(w, wa)).length / wb.size;
  return Math.min(ab, ba);
}

/** «J Strength Cond Res» frente a «Journal of Strength and Conditioning Research». */
export function mismaRevista(citada, registro) {
  if (!citada) return true;
  const sin = new Set(["of", "and", "the", "in", "de", "la", "for"]);
  const a = norm(citada)
    .split(/\s+/)
    .filter((w) => w && !sin.has(w) && !/^\d/.test(w));
  const b = norm(registro)
    .split(/\s+/)
    .filter((w) => w && !sin.has(w));
  if (!a.length || !b.length) return false;
  const ok = a.filter((w) => b.some((x) => x.startsWith(w))).length;
  return ok / a.length >= 0.5;
}

export function decidir(ref, item) {
  const autor = norm(item.author?.[0]?.family ?? "").trim();
  const titulo = (item.title ?? [""])[0];
  const anio =
    item.issued?.["date-parts"]?.[0]?.[0] ??
    item.published?.["date-parts"]?.[0]?.[0];
  const okAutor =
    Boolean(autor) && autor.split(" ").pop() === apellido(ref.autores);
  const cov = cobertura(ref.titulo, titulo);
  const okTitulo = cov >= 0.8;
  const okAnio = anio && Math.abs(anio - ref.anio) <= 1;
  const revista = [
    ...(item["container-title"] ?? []),
    ...(item["short-container-title"] ?? []),
  ].join(" ");
  const okRevista = mismaRevista(ref.revista, revista);
  return {
    acepta: Boolean(okAutor && okTitulo && okAnio && okRevista),
    revista,
    autor,
    titulo,
    anio: anio ?? null,
    cobertura: Math.round(cov * 100) / 100,
  };
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') q = false;
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      if (row.some((c) => c !== "")) rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

const csvCell = (s) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);

if (import.meta.url === `file://${process.argv[1]}`) {
  const original = readFileSync(CSV, "utf8");
  const rows = parseCsv(original);
  const [header, ...data] = rows;
  let aceptadas = 0;
  for (const row of data) {
    const [key, cita] = row;
    if (/doi\.org\/|doi:\s*10\.|PMID \d|pubmed\.ncbi/i.test(cita)) continue;
    if (!cache[key]) {
      const ref = parseCita(cita);
      if (!ref) {
        cache[key] = {
          decision: "sin enlace",
          motivo: "No se pudo leer la cita.",
        };
        continue;
      }
      const items = await crossref(ref);
      const revisados = items.slice(0, 8).map((it) => ({
        doi: it.DOI,
        ...decidir(ref, it),
      }));
      const bueno = revisados.find((r) => r.acepta);
      const pmid = bueno ? await pmidDe(bueno.doi) : null;
      cache[key] = bueno
        ? { decision: "enlace", doi: bueno.doi, pmid, registro: bueno }
        : {
            decision: "sin enlace",
            motivo: "Ningún registro de Crossref coincide en autor y título.",
            mejor:
              revisados.sort((a, b) => b.cobertura - a.cobertura)[0] ?? null,
          };
      writeFileSync(CACHE, JSON.stringify(cache, null, 2) + "\n");
      console.log(
        `${key}: ${cache[key].decision}${bueno ? ` ${bueno.doi}${pmid ? ` PMID ${pmid}` : ""}` : ""}`,
      );
      await espera(400);
    }
    const c = cache[key];
    if (c.decision === "enlace") {
      aceptadas++;
      row[1] = `${cita.replace(/\s+$/, "")}${c.pmid ? ` PMID ${c.pmid}.` : ""} https://doi.org/${c.doi}`;
    }
  }
  // Conserva el fin de línea del archivo (CRLF), para que el cambio sea
  // solo el enlace agregado.
  const eol = original.includes("\r\n") ? "\r\n" : "\n";
  writeFileSync(
    CSV,
    [header, ...data].map((r) => r.map(csvCell).join(",")).join(eol) + eol,
  );
  writeFileSync(CACHE, JSON.stringify(cache, null, 2) + "\n");
  console.log(`${aceptadas} referencias con enlace nuevo.`);
}
