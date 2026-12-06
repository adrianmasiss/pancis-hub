/**
 * Evidencia = las referencias de la Base científica AMS (sección 12 de
 * src/features/method/knowledge/cientifica.md), verificadas en PubMed/Crossref.
 *
 * Nada de lo que se muestra lo escribe la IA: el «resumen» y los puntos son
 * los pasajes del propio documento que citan cada estudio (con su nivel A/B/C)
 * y las filas de la sección 11 (regla del creador → veredicto → qué aplicar).
 *
 *   node scripts/evidencia-ams-verificar.mjs   # 1. candidatos (red)
 *   node scripts/evidencia-ams-metadatos.mjs   # 2. metadatos oficiales (red)
 *   node scripts/evidencia-ams.mjs [--seco]    # 3. migración
 */
import { readFileSync, writeFileSync } from "node:fs";
import { DOC, referencias } from "./evidencia-ams-parse.mjs";

const SECO = process.argv.includes("--seco");
const MIGRACION =
  "supabase/migrations/20261206000000_evidencia_base_cientifica.sql";
const meta = JSON.parse(
  readFileSync("scripts/datos/evidencia-ams.json", "utf8"),
);
const decis = JSON.parse(
  readFileSync("scripts/datos/evidencia-ams-decisiones.json", "utf8"),
);
const decision = (ref) =>
  decis[
    Object.keys(decis).find((k) => k !== "_nota" && ref.cita.startsWith(k))
  ] ?? {};
const md = readFileSync(DOC, "utf8");

/* ---------- 1. Unidades citables del documento (secciones 0–11) ---------- */
const unidades = [];
{
  let h2 = "",
    h3 = "";
  for (const linea of md
    .slice(0, md.indexOf("## 12. Referencias"))
    .split("\n")) {
    const a = linea.match(/^## (.+)/),
      b = linea.match(/^### (.+)/);
    if (a) {
      h2 = a[1].trim();
      h3 = "";
      continue;
    }
    // §0 (cómo usar el documento) nombra a las sociedades en general.
    if (h2.startsWith("0.")) continue;
    if (b) {
      h3 = b[1].trim();
      continue;
    }
    const t = linea.trim();
    if (
      !t ||
      /^\|\s*-/.test(t) ||
      /^\| (Regla del creador|Nivel|Situación)/.test(t)
    )
      continue;
    if (t.startsWith("|")) {
      const c = t
        .split("|")
        .slice(1, -1)
        .map((s) => s.trim());
      if (h2.startsWith("11") && c.length === 4)
        unidades.push({
          h2,
          h3,
          tipo: "regla",
          regla: c[0],
          veredicto: c[1],
          aplicar: c[2],
          fuente: c[3],
          texto: c.join(" "),
        });
      else unidades.push({ h2, h3, tipo: "tabla", texto: c.join(" · ") });
      continue;
    }
    unidades.push({ h2, h3, tipo: "texto", texto: t.replace(/^- /, "") });
  }
}

/* ---------- 2. Cómo se nombra cada referencia en el texto ---------- */
const ALIAS = [
  [/^ACSM/, /ACSM[^.|]{0,30}2026|ACSM \(2026\)/],
  [/^Bull FC/, /OMS,? 2020|Bull/],
  [/^Watson NF/, /AASM|Watson/],
  [/^USDA/, /EE\. ?UU\. 2025–2030|2025–2030/],
  [/^NIH/, /\bNIH\b/],
  [/^EFSA/, /EFSA/],
  [/^Ensayo de restricción/, /Coastal Carolina|NCT06079658/],
  [/^Maughan/, /\bIOC\b|\bCOI\b|Maughan/],
  [/^Demay/, /Endocrine Society|Demay/],
  [/^Meeusen/, /Meeusen|ECSS/],
  [/^Sawka/, /Sawka/],
  [/^Monteyne/, /otro ensayo en 2023 con ~2 g\/kg/],
];
/* Mismo apellido y año en varias referencias: la palabra del tema decide. */
const DESEMPATE = [
  [/^Schoenfeld BJ y cols\. \(2017\)\. Weekly/, /volumen/i],
  [/^Schoenfeld BJ y cols\. \(2017\)\. Low/, /carga|liger|pesad/i],
  [/^Schoenfeld BJ y cols\. \(2016\)\. Training frequency/, /frecuencia/i],
  [/^Schoenfeld BJ y cols\. \(2016\)\. Rest/, /descanso|minutos/i],
  [/^Schoenfeld BJ y cols\. \(2018\)\. Mind/, /mente|conexión|atención/i],
  [/^Schoenfeld BJ y cols\. \(2015\)/, /comida/i],
  [/^Schoenfeld BJ, Aragon/, /Aragon/],
];
const sinTilde = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "");
function patron(ref) {
  const alias = ALIAS.find(([k]) => k.test(ref.cita));
  if (alias) return { alias: alias[1] };
  const apellido = ref.autores.replace(/^de /, "").match(/^[\p{L}'-]+/u)[0];
  return { apellido: sinTilde(apellido).toLowerCase(), anio: String(ref.anio) };
}
function cita(ref, u) {
  const p = patron(ref);
  const texto = u.tipo === "regla" ? u.fuente : u.texto;
  // Con alias vale también el apartado («Mínimos de salud (OMS, 2020)»).
  if (p.alias)
    return p.alias.test(texto) || (u.tipo !== "regla" && p.alias.test(u.h3));
  const plano = sinTilde(texto).toLowerCase();
  if (!plano.includes(p.apellido) || !texto.includes(p.anio)) return false;
  // El apellido y el año tienen que ir juntos (≤ 40 caracteres).
  // En cualquier orden: «(Morton y cols., 2018)» o «un estudio de 2023 (Trommelen…)».
  const i = plano.indexOf(p.apellido);
  const cerca = plano
    .slice(Math.max(0, i - 40), i + p.apellido.length + 40)
    .includes(p.anio);
  if (!cerca) return false;
  const d = DESEMPATE.find(([k]) => k.test(ref.cita));
  if (d && !d[1].test(u.tipo === "regla" ? u.texto : u.texto)) {
    // Schoenfeld y Aragon 2018 no es «Schoenfeld 2018» de conexión mente-músculo.
    return false;
  }
  if (/^Schoenfeld BJ y cols\. \(2018\)/.test(ref.cita) && /Aragon/.test(texto))
    return false;
  return true;
}

/* ---------- 3. Tipo, nivel y tema ---------- */
function tipo(ref, m) {
  if (decision(ref).tipo) return decision(ref).tipo;
  if (m.tipo) return m.tipo;
  // Posturas y consensos primero (PubMed los marca a veces como «Review»);
  // luego el diseño que dice PubMed; el título solo si no hay.
  const pt = (m.publicacion ?? []).join(" | ").toLowerCase();
  const tt = `${m.titulo} ${ref.titulo}`.toLowerCase();
  if (/position stand|consensus|guideline|scientific opinion/.test(tt))
    return "guia_oficial";
  if (/meta-analysis/.test(pt) || /meta-analys|meta-regress/.test(tt))
    return "metaanalisis";
  if (/systematic review/.test(pt)) return "revision_sistematica";
  if (/randomized controlled trial/.test(pt)) return "ensayo_controlado";
  if (/observational/.test(pt)) return "estudio_longitudinal";
  if (/\breview\b/.test(pt)) return "opinion_experta";
  const t = `${m.titulo} ${ref.titulo}`.toLowerCase();
  const pub = (m.publicacion ?? []).join(" ").toLowerCase();
  if (
    /position stand|consensus|guideline|guidelines|scientific opinion|delphi/.test(
      t,
    ) ||
    /guideline|consensus/.test(pub)
  )
    return "guia_oficial";
  if (
    /meta-analys|meta-regress|metaanál|metaanalys|network meta/.test(t) ||
    /meta-analysis/.test(pub)
  )
    return "metaanalisis";
  if (
    /systematic review|scoping review/.test(t) ||
    /systematic review/.test(pub)
  )
    return "revision_sistematica";
  if (
    /randomi[sz]ed|trial|crossover/.test(t) ||
    /randomized controlled trial|clinical trial/.test(pub)
  )
    return "ensayo_controlado";
  if (/cohort|prevalence|mortality/.test(t) || /observational/.test(pub))
    return "estudio_longitudinal";
  if (/protein synthesis|acute|signalling|sleep deprivation/.test(t))
    return "estudio_agudo";
  if (
    /review|perspective|recommendations|synopsis|evaluation of putative|rethink|can trained/.test(
      t,
    ) ||
    /review/.test(pub)
  )
    return "opinion_experta";
  return "ensayo_controlado";
}
const TEMA_POR_SECCION = {
  1: "recomposicion",
  2: "nutricion",
  3: "nutricion",
  4: "entrenamiento",
  5: "entrenamiento",
  6: "entrenamiento",
  7: "salud",
  8: "suplementacion",
  9: "salud",
};
const TEMA_POR_GRUPO = {
  "Balance energético y fases": "recomposicion",
  Proteína: "nutricion",
  "Carbohidratos, fibra y horario de comidas": "nutricion",
  Entrenamiento: "entrenamiento",
  Sueño: "salud",
  "Suplementos, hormonas, hidratación y alcohol": "suplementacion",
};
function tema(ref, pasajes) {
  const conteo = {};
  for (const u of pasajes) {
    const n = Number(u.h2.match(/^(\d+)/)?.[1]);
    let t = TEMA_POR_SECCION[n];
    if (n === 11)
      t = /Nutrición/.test(u.h3)
        ? "nutricion"
        : /Entrenamiento/.test(u.h3)
          ? "entrenamiento"
          : null;
    if (t) conteo[t] = (conteo[t] ?? 0) + 1;
  }
  const mejor = Object.entries(conteo).sort((a, b) => b[1] - a[1])[0]?.[0];
  if (mejor) return mejor;
  if (TEMA_POR_GRUPO[ref.grupo]) return TEMA_POR_GRUPO[ref.grupo];
  const t = ref.titulo.toLowerCase();
  if (/creatine|caffeine|supplement|vitamin|magnes|omega/.test(t))
    return "suplementacion";
  if (/protein|dietary guidelines|diet/.test(t)) return "nutricion";
  if (/resistance|training|deload|overtraining|physical activity/.test(t))
    return "entrenamiento";
  return "salud";
}
function nivel(pasajes) {
  const n = {};
  for (const u of pasajes)
    for (const m of u.texto.matchAll(/Nivel ([ABC])\b/g))
      n[m[1]] = (n[m[1]] ?? 0) + 1;
  return (
    Object.entries(n).sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
    )[0]?.[0] ?? null
  );
}

/* ---------- 4. Texto (solo del documento) ---------- */
const limpio = (s) =>
  s
    .replace(/\*\*Nivel ([ABCX])\.?\*\*/g, "(Nivel $1)")
    .replace(/\*\*/g, "")
    .replace(/\s+/g, " ")
    .trim();
const lugar = (u) =>
  `${u.h2.replace(/^(\d+)\. /, "§$1 ")}${u.h3 ? " › " + u.h3.replace(/^\d+\.\d+ /, "") : ""}`;

const filas = [];
for (const [i, ref] of referencias().entries()) {
  const m = meta[ref.cita];
  if (!m) throw new Error(`sin metadatos: ${ref.cita}`);
  const pasajes = unidades.filter((u) => cita(ref, u));
  const textos = pasajes.filter((u) => u.tipo !== "regla");
  const reglas = pasajes.filter((u) => u.tipo === "regla");
  const resumen = textos[0]
    ? limpio(textos[0].texto)
    : reglas[0]
      ? limpio(`${reglas[0].aplicar}.`)
      : `La Base científica AMS la cita entre sus referencias (${ref.grupo.toLowerCase()}).`;
  const puntos = [
    ...reglas.map((u) =>
      limpio(
        `Regla del creador «${u.regla.replace(/"/g, "")}»: ${u.veredicto.toLowerCase()}. ${u.aplicar}.`,
      ),
    ),
    ...(ref.creador ? ["La menciona el creador original en sus videos."] : []),
    ...(m.nota ? [m.nota] : []),
  ];
  const cuerpo = textos
    .slice(textos[0] ? 1 : 0)
    .concat(textos[0] ? [] : [])
    // Cada párrafo: la sección en la primera línea y el pasaje debajo.
    .map((u) => `${lugar(u)}\n${limpio(u.texto)}`);
  filas.push({
    n: i + 1,
    ref,
    m,
    tipo: tipo(ref, m),
    nivel: nivel(pasajes),
    tema: tema(ref, pasajes),
    resumen: textos[0] ? `${limpio(textos[0].texto)}` : resumen,
    lugar: textos[0] ? lugar(textos[0]) : null,
    puntos,
    cuerpo: cuerpo.join("\n\n") || null,
    pasajes: pasajes.length,
  });
}

if (SECO) {
  for (const f of filas)
    console.log(
      `${String(f.n).padStart(2)} ${f.pasajes}p ${f.nivel ?? "-"} ${f.tema.padEnd(14)} ${f.tipo.padEnd(20)} ${f.ref.autores ?? ""} ${f.ref.anio ?? ""} | ${f.resumen.slice(0, 70)}`,
    );
  process.exit(0);
}

/* ---------- 5. Migración ---------- */
const q = (v) =>
  v === null || v === undefined ? "null" : `'${String(v).replace(/'/g, "''")}'`;
const arr = (a) =>
  a.length ? `array[${a.map(q).join(", ")}]::text[]` : "null";
const hoy = "2026-12-06";
let sql = `-- Evidencia: las ${filas.length} referencias de la Base científica AMS (sección 12),
-- verificadas una por una en PubMed y Crossref el ${hoy}.
-- Generada por scripts/evidencia-ams.mjs: no editar a mano.
--
-- El resumen, los puntos y el texto son pasajes del propio documento (con su
-- nivel A/B/C) y las reglas de la sección 11; nada lo redactó la IA.
--
-- Las 20 fuentes anteriores no se borran: respaldan las fórmulas
-- (formula_version_sources). Las que no están en la Base científica dejan de
-- aparecer en la biblioteca (in_library = false).

alter table public.research_sources
  add column if not exists in_library boolean not null default false,
  add column if not exists library_place text;

comment on column public.research_sources.in_library is
  'true si es una referencia de la Base científica AMS (lo que lista Evidencia).';
comment on column public.research_sources.library_place is
  'Dónde la cita la Base científica AMS (sección › apartado), para la vista de lectura.';

update public.research_sources set in_library = false;
`;
for (const [i, f] of filas.entries()) {
  const id = `20000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`;
  const m = f.m;
  const donde = m.pmid
    ? `pmid = ${q(m.pmid)}${m.doi ? ` or lower(doi) = lower(${q(m.doi)})` : ""}`
    : m.doi
      ? `lower(doi) = lower(${q(m.doi)})`
      : `url = ${q(m.url)}`;
  const revista =
    [m.revista, m.volumen && `${m.volumen}${m.paginas ? ":" + m.paginas : ""}`]
      .filter(Boolean)
      .join(" ") || null;
  const campos = {
    title: m.titulo,
    authors: m.autores,
    year: m.anio,
    journal: revista,
    doi: m.doi,
    pmid: m.pmid,
    url: m.url ?? null,
    source_type: f.tipo,
    evidence_grade: f.nivel,
    topic: f.tema,
    summary: f.resumen,
    is_open_access: Boolean(m.acceso_abierto),
  };
  const set = Object.entries(campos).map(
    ([k, v]) =>
      `${k} = ${typeof v === "boolean" ? v : typeof v === "number" ? v : q(v)}`,
  );
  sql += `
-- ${f.n}. ${f.ref.cita.slice(0, 110)}
update public.research_sources set
  ${set.join(",\n  ")},
  key_points = ${arr(f.puntos)},
  body = ${q(f.cuerpo)},
  library_place = ${q(f.lugar)},
  in_library = true,
  verified_at = '${hoy}'
where ${donde};
insert into public.research_sources
  (id, ${Object.keys(campos).join(", ")}, key_points, body, library_place, in_library, verified_at)
select ${q(id)}, ${Object.values(campos)
    .map((v) => (typeof v === "boolean" ? v : typeof v === "number" ? v : q(v)))
    .join(
      ", ",
    )}, ${arr(f.puntos)}, ${q(f.cuerpo)}, ${q(f.lugar)}, true, '${hoy}'
where not exists (select 1 from public.research_sources where ${donde});
`;
}
writeFileSync(MIGRACION, sql);
console.log(`${MIGRACION}: ${filas.length} referencias`);
