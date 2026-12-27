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
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { DOC } from "./evidencia-ams-parse.mjs";
import {
  claimOf,
  parseReferences,
  parseUnits,
} from "../src/features/evidence/lib/claims.ts";

const SECO = process.argv.includes("--seco");
/*
 * Cada cambio del texto va en una migración nueva (nunca se reescribe una
 * aplicada). 20261206000000 creó las filas; las siguientes solo actualizan
 * su texto. La nueva lleva solo las referencias cuyo texto cambió frente a
 * las migraciones de texto anteriores (APLICADAS).
 */
const CREACION =
  "supabase/migrations/20261206000000_evidencia_base_cientifica.sql";
const APLICADAS = [
  "supabase/migrations/20261219000100_evidencia_citas_por_parte.sql",
  "supabase/migrations/20261220000100_evidencia_cafeina_proteina.sql",
  "supabase/migrations/20261220000200_evidencia_fuentes_nuevas.sql",
  "supabase/migrations/20261222000100_evidencia_trexler_reverse_diet.sql",
  "supabase/migrations/20261224000100_evidencia_compendio_2024.sql",
];
const MIGRACION =
  "supabase/migrations/20261227000200_evidencia_bickel_2011.sql";
const MOTIVO = `-- Bickel y cols. 2011 (PMID 21131862), aprobado por el dueño: mantener lo
-- ganado con un tercio o un noveno de la dosis; respalda el modo viaje (VIAJE-01).`;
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

/*
 * 1–2. Unidades citables (§1–§11) y qué parte de cada una respalda cada
 * referencia: src/features/evidence/lib/claims.ts, lo mismo que usan el
 * copiloto y la prueba de la biblioteca. Una fila con varias fuentes ya no
 * se le atribuye entera a cada una (King 2022 respaldaba texto de DIETFITS).
 */
const refs = parseReferences(md);
const unidades = parseUnits(md);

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
    .replace(/^\p{Ll}/u, (c) => c.toUpperCase())
    .replace(/\*\*Nivel ([ABCX])\.?\*\*/g, "(Nivel $1)")
    .replace(/\*\*/g, "")
    .replace(/\s+/g, " ")
    .trim();
const lugar = (u) =>
  `${u.h2.replace(/^(\d+)\. /, "§$1 ")}${u.h3 ? " › " + u.h3.replace(/^\d+\.\d+ /, "") : ""}`;

const filas = [];
for (const [i, ref] of refs.entries()) {
  const m = meta[ref.cita];
  if (!m) throw new Error(`sin metadatos: ${ref.cita}`);
  // Cada pasaje con la parte que respalda esta referencia.
  const pasajes = unidades.flatMap((u) => {
    const parte = claimOf(ref, u, refs);
    return parte ? [{ ...u, parte }] : [];
  });
  const textos = pasajes.filter((u) => u.tipo !== "regla");
  const reglas = pasajes.filter((u) => u.tipo === "regla");
  const resumen = textos[0]
    ? limpio(textos[0].parte)
    : reglas[0]
      ? limpio(`${reglas[0].parte}.`)
      : `La Base científica AMS la cita entre sus referencias (${ref.grupo.toLowerCase()}).`;
  const puntos = [
    ...reglas.map((u) =>
      limpio(
        `Regla del creador «${u.regla.replace(/"/g, "")}»: ${u.veredicto.toLowerCase()}. ${limpio(u.parte)}.`,
      ),
    ),
    ...(ref.creador ? ["La menciona el creador original en sus videos."] : []),
    ...(m.nota ? [m.nota] : []),
  ];
  const cuerpo = textos
    .slice(textos[0] ? 1 : 0)
    .concat(textos[0] ? [] : [])
    // Cada párrafo: la sección en la primera línea y el pasaje debajo.
    .map((u) => `${lugar(u)}\n${limpio(u.parte)}`);
  filas.push({
    n: i + 1,
    ref,
    m,
    tipo: tipo(ref, m),
    nivel: nivel(pasajes),
    tema: tema(ref, pasajes),
    resumen,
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

/* ---------- 5. Migración (solo el texto; las filas ya existen) ---------- */
const q = (v) =>
  v === null || v === undefined ? "null" : `'${String(v).replace(/'/g, "''")}'`;
const arr = (a) =>
  a.length ? `array[${a.map(q).join(", ")}]::text[]` : "null";
const hoy = "2026-12-27";
// El último texto aplicado de cada referencia, por su «where».
const aplicado = new Map();
// Las referencias ya creadas (por su «where»): las de la primera migración y
// las que una migración posterior insertó como nuevas.
const creadas = new Set(
  [
    ...readFileSync(CREACION, "utf8").matchAll(/\nwhere (.*);\ninsert into/g),
  ].map((m) => m[1]),
);
for (const file of APLICADAS)
  for (const b of readFileSync(file, "utf8").split(/\n(?=\n-- \d+\. )/)) {
    const nueva = b.match(
      /\n {2}summary = (.*),\n {2}is_open_access[\s\S]*?\n {2}key_points = (.*),\n {2}body = ([\s\S]*?),\n {2}library_place = (.*),\n {2}in_library = true[\s\S]*?\nwhere (.*);\ninsert into/,
    );
    if (nueva) {
      // Se insertó como nueva: su texto, en la forma de una actualización.
      const [, summary, puntos, body, lugar, donde] = nueva;
      creadas.add(donde);
      aplicado.set(
        `\nwhere in_library and (${donde});`,
        `update public.research_sources set
  summary = ${summary},
  key_points = ${puntos},
  body = ${body},
  library_place = ${lugar}
where in_library and (${donde});`,
      );
      continue;
    }
    const w = b.match(/\nwhere in_library and \(.*\);/);
    if (w) aplicado.set(w[0], b.slice(b.indexOf("update ")).trim());
  }
let bloques = "";
let cambian = 0;
let nuevas = 0;
for (const f of filas) {
  const m = f.m;
  const donde = m.pmid
    ? `pmid = ${q(m.pmid)}${m.doi ? ` or lower(doi) = lower(${q(m.doi)})` : ""}`
    : m.doi
      ? `lower(doi) = lower(${q(m.doi)})`
      : `url = ${q(m.url)}`;
  const upd = `update public.research_sources set
  summary = ${q(f.resumen)},
  key_points = ${arr(f.puntos)},
  body = ${q(f.cuerpo)},
  library_place = ${q(f.lugar)}
where in_library and (${donde});
`;
  if (!creadas.has(donde)) {
    // Referencia nueva: se crea (o se marca en la biblioteca si ya existía
    // como fuente de una fórmula), con sus metadatos de PubMed.
    nuevas++;
    // Id estable, de su «where» (PMID/DOI): no depende del orden de la §12.
    const id = `20000000-0000-4000-8001-${createHash("sha1").update(donde).digest("hex").slice(0, 12)}`;
    const revista =
      [
        m.revista,
        m.volumen && `${m.volumen}${m.paginas ? ":" + m.paginas : ""}`,
      ]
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
    const v = (x) =>
      typeof x === "boolean" || typeof x === "number" ? x : q(x);
    bloques += `
-- ${f.n}. ${f.ref.cita.slice(0, 110)} (nueva)
update public.research_sources set
  ${Object.entries(campos)
    .map(([k, x]) => `${k} = ${v(x)}`)
    .join(",\n  ")},
  key_points = ${arr(f.puntos)},
  body = ${q(f.cuerpo)},
  library_place = ${q(f.lugar)},
  in_library = true,
  verified_at = '${hoy}'
where ${donde};
insert into public.research_sources
  (id, ${Object.keys(campos).join(", ")}, key_points, body, library_place, in_library, verified_at)
select ${q(id)}, ${Object.values(campos).map(v).join(", ")}, ${arr(f.puntos)}, ${q(f.cuerpo)}, ${q(f.lugar)}, true, '${hoy}'
where not exists (select 1 from public.research_sources where ${donde});
`;
    continue;
  }
  if (aplicado.get(`\nwhere in_library and (${donde});`) === upd.trim())
    continue;
  cambian++;
  bloques += `
-- ${f.n}. ${f.ref.cita.slice(0, 110)}
${upd}`;
}
const sql = `-- Evidencia: texto de la biblioteca (${hoy}).
-- Generada por scripts/evidencia-ams.mjs: no editar a mano.
--
${MOTIVO}
--
-- Crea ${nuevas} referencias nuevas en la biblioteca y actualiza resumen,
-- puntos, texto y lugar de las ${cambian} cuyo texto cambió (el nivel y el
-- tema de esas no cambian). No borra filas ni cambia columnas.
${bloques}`;
writeFileSync(MIGRACION, sql);
console.log(
  `${MIGRACION}: ${nuevas} nuevas y ${cambian} de ${filas.length} con texto cambiado`,
);
