/**
 * Une hasaneyldrm/exercises-dataset y yuhonas/free-exercise-db en un solo
 * dataset (output/exercises.json) con un reporte de emparejamiento.
 *
 *   npx tsx scripts/merge.ts               # o: node scripts/merge.ts (Node 22.6+)
 *   npx tsx scripts/merge.ts --threshold=0.9
 *   npx tsx scripts/merge.ts --download    # copia las fotos de yuhonas a output/media
 *   npx tsx scripts/merge.ts --fetch       # vuelve a bajar los JSON de las fuentes
 *
 * Determinista: mismo input, mismo output y mismo orden. Sin dependencias.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { EQUIPMENT_UNKNOWN } from "./vocab.ts";
import {
  match,
  normEquipment,
  normMuscles,
  stripAccents,
  type Overrides,
} from "./match.ts";
import { SCHEMA, validate } from "./schema.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCES = join(ROOT, "sources");
const OUTPUT = join(ROOT, "output");

const arg = (name: string) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];
const THRESHOLD = Number(arg("threshold") ?? 0.85);
const DOUBTFUL_FROM = Number(arg("doubtful") ?? 0.75);
const DOWNLOAD = process.argv.includes("--download");
const FETCH = process.argv.includes("--fetch");

const H_RAW = "https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main";
const Y_RAW = "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main";
/* El README de yuhonas habla de dist/exercises/, pero las fotos viven en
   exercises/ (dist/exercises/… da 404, comprobado). */
const Y_IMAGES = `${Y_RAW}/exercises/`;

// ───────────────────────────────────────────────────────────── fuentes

type HExercise = {
  id: string;
  name: string;
  category: string;
  body_part: string;
  equipment: string;
  instructions: Record<string, string>;
  instruction_steps: Record<string, string[]>;
  muscle_group: string | null;
  secondary_muscles: string[] | null;
  target: string;
  image: string | null;
  gif_url: string | null;
  media_id: string | null;
  attribution?: string;
};

type YExercise = {
  id: string;
  name: string;
  force: "push" | "pull" | "static" | null;
  level: "beginner" | "intermediate" | "expert";
  mechanic: "compound" | "isolation" | null;
  equipment: string | null;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  instructions: string[];
  category: string;
  images: string[];
};

async function loadSources() {
  mkdirSync(SOURCES, { recursive: true });
  const files = {
    hasaneyldrm: [join(SOURCES, "hasaneyldrm.json"), `${H_RAW}/data/exercises.json`],
    yuhonas: [join(SOURCES, "yuhonas.json"), `${Y_RAW}/dist/exercises.json`],
  } as const;
  for (const [path, url] of Object.values(files)) {
    if (existsSync(path) && !FETCH) continue;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`No se pudo bajar ${url}: ${res.status}`);
    writeFileSync(path, await res.text());
  }
  const h = JSON.parse(readFileSync(files.hasaneyldrm[0], "utf8")) as HExercise[];
  const y = JSON.parse(readFileSync(files.yuhonas[0], "utf8")) as YExercise[];
  const byId = <T extends { id: string }>(a: T, b: T) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  return { h: [...h].sort(byId), y: [...y].sort(byId) };
}

// ──────────────────────────────────────────────────────── esquema unificado

export type UnifiedExercise = {
  id: string;
  name: { en: string; es?: string };
  category: string;
  bodyPart?: string;
  equipment: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  level?: "beginner" | "intermediate" | "expert";
  force?: "push" | "pull" | "static";
  mechanic?: "compound" | "isolation";
  instructions: { en: string[]; es?: string[] };
  media: { gif?: string; thumbnail?: string; attribution?: string; images: string[] };
  sources: { hasaneyldrm?: string; yuhonas?: string };
};

const slugify = (s: string) =>
  stripAccents(s.toLowerCase())
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const cleanSteps = (steps: string[] | undefined) =>
  (steps ?? []).map((s) => s.trim()).filter(Boolean);

/* Los nombres de hasaneyldrm vienen en minúsculas; en solitario se les pone
   mayúscula inicial por palabra (no cambia el dato, sólo la forma). */
const titleCase = (s: string) => s.replace(/\b([a-z])/g, (m) => m.toUpperCase());

function unify(he: HExercise | undefined, ye: YExercise | undefined): Omit<UnifiedExercise, "id"> & { slugFrom: string } {
  const en = ye?.name ?? titleCase(he!.name);
  const hEq = normEquipment(he?.equipment);
  const yEq = normEquipment(ye?.equipment);
  // El de hasaneyldrm es más específico (Smith, palanca); sin él, yuhonas.
  const equipment =
    (hEq && !EQUIPMENT_UNKNOWN.has(hEq) ? hEq : undefined) ?? yEq ?? hEq ?? "other";

  const primaryMuscles = normMuscles([...(ye?.primaryMuscles ?? []), he?.target]);
  const secondaryMuscles = normMuscles([
    ...(ye?.secondaryMuscles ?? []),
    ...(he?.secondary_muscles ?? []),
    he?.muscle_group,
  ]).filter((m) => !primaryMuscles.includes(m));

  const hEn = cleanSteps(he?.instruction_steps?.en);
  const hEs = cleanSteps(he?.instruction_steps?.es);
  const instructions: UnifiedExercise["instructions"] = {
    en: hEn.length ? hEn : cleanSteps(ye?.instructions),
  };
  if (hEs.length) instructions.es = hEs;

  const media: UnifiedExercise["media"] = {
    images: (ye?.images ?? []).map((p) => `${Y_IMAGES}${p}`),
  };
  if (he?.gif_url) media.gif = `${H_RAW}/${he.gif_url}`;
  if (he?.image) media.thumbnail = `${H_RAW}/${he.image}`;
  // El aviso de hasaneyldrm exige conservar el crédito junto a su media.
  if ((media.gif || media.thumbnail) && he?.attribution) media.attribution = he.attribution;

  const out: Omit<UnifiedExercise, "id"> & { slugFrom: string } = {
    slugFrom: en,
    name: { en },
    // yuhonas clasifica por tipo (strength, stretching…); hasaneyldrm sólo
    // trae la zona del cuerpo, que en solitario es lo único que hay.
    category: ye?.category ?? he!.category,
    equipment,
    primaryMuscles,
    secondaryMuscles,
    instructions,
    media,
    sources: {},
  };
  if (he?.body_part) out.bodyPart = he.body_part;
  if (ye?.level) out.level = ye.level;
  if (ye?.force) out.force = ye.force;
  if (ye?.mechanic) out.mechanic = ye.mechanic;
  if (he) out.sources.hasaneyldrm = he.id;
  if (ye) out.sources.yuhonas = ye.id;
  return out;
}

/** Orden fijo de las llaves en la salida, para diffs estables. */
function ordered(e: UnifiedExercise): UnifiedExercise {
  const o: Record<string, unknown> = {};
  for (const k of [
    "id", "name", "category", "bodyPart", "equipment", "primaryMuscles",
    "secondaryMuscles", "level", "force", "mechanic", "instructions", "media", "sources",
  ] as const) {
    if (e[k] !== undefined) o[k] = e[k];
  }
  return o as UnifiedExercise;
}

// ───────────────────────────────────────────────────────────────── media

async function download(exercises: UnifiedExercise[]) {
  let got = 0;
  let skipped = 0;
  for (const e of exercises) {
    e.media.images = await Promise.all(
      e.media.images.map(async (url) => {
        const rel = `media/yuhonas/${url.slice(Y_IMAGES.length)}`;
        const path = join(OUTPUT, rel);
        if (!existsSync(path)) {
          const res = await fetch(url);
          if (!res.ok) throw new Error(`${res.status} ${url}`);
          mkdirSync(dirname(path), { recursive: true });
          writeFileSync(path, Buffer.from(await res.arrayBuffer()));
          got++;
        }
        return rel;
      }),
    );
    if (e.media.gif || e.media.thumbnail) skipped++;
  }
  console.log(
    `--download: ${got} fotos de yuhonas bajadas (las ya presentes se saltan).\n` +
      `  La media de hasaneyldrm (${skipped} ejercicios) NO se copia: es © Gym visual y su\n` +
      `  aviso dice que el repo no da licencia sobre ella. Queda enlazada al original.`,
  );
}

// ────────────────────────────────────────────────────────────────── main

async function main() {
  const { h, y } = await loadSources();
  const overridesPath = join(ROOT, "overrides.json");
  const overrides: Overrides = existsSync(overridesPath)
    ? JSON.parse(readFileSync(overridesPath, "utf8"))
    : {};
  const hById = new Map(h.map((e) => [e.id, e]));
  const yById = new Map(y.map((e) => [e.id, e]));

  const { pairs, doubtful, usedH, usedY, warnings } = match(h, y, overrides, {
    threshold: THRESHOLD,
    doubtfulFrom: DOUBTFUL_FROM,
  });

  const drafts = [
    ...pairs.map((p) => unify(hById.get(p.h), yById.get(p.y))),
    ...h.filter((e) => !usedH.has(e.id)).map((e) => unify(e, undefined)),
    ...y.filter((e) => !usedY.has(e.id)).map((e) => unify(undefined, e)),
  ];
  // Slug estable: ordenado por slug y luego por ids de origen, los repetidos
  // reciben -2, -3… siempre en el mismo orden.
  const sortKey = (d: (typeof drafts)[number]) =>
    `${slugify(d.slugFrom)}\u0000${d.sources.yuhonas ?? ""}\u0000${d.sources.hasaneyldrm ?? ""}`;
  drafts.sort((a, b) => (sortKey(a) < sortKey(b) ? -1 : 1));
  const seen = new Map<string, number>();
  const exercises: UnifiedExercise[] = drafts.map(({ slugFrom, ...rest }) => {
    const base = slugify(slugFrom) || "exercise";
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    return ordered({ id: n === 1 ? base : `${base}-${n}`, ...rest });
  });

  mkdirSync(OUTPUT, { recursive: true });
  if (DOWNLOAD) await download(exercises);

  const errors = validate(exercises);
  if (errors.length) {
    console.error(`La salida no cumple el esquema (${errors.length} errores):`);
    for (const e of errors.slice(0, 20)) console.error(`  ${e}`);
    process.exit(1);
  }

  const nameOf = (src: "h" | "y", id: string) =>
    src === "h" ? hById.get(id)!.name : yById.get(id)!.name;
  const describe = (p: { h: string; y: string; score?: number }) => ({
    hasaneyldrm: { id: p.h, name: nameOf("h", p.h), equipment: hById.get(p.h)!.equipment },
    yuhonas: { id: p.y, name: nameOf("y", p.y), equipment: yById.get(p.y)!.equipment ?? null },
    ...(p.score !== undefined ? { score: p.score } : {}),
  });
  const report = {
    threshold: THRESHOLD,
    doubtfulFrom: DOUBTFUL_FROM,
    overrides: pairs.filter((p) => p.kind === "override").map((p) => describe({ h: p.h, y: p.y })),
    exact: pairs.filter((p) => p.kind === "exact").map((p) => describe({ h: p.h, y: p.y })),
    fuzzy: pairs
      .filter((p) => p.kind === "fuzzy")
      .sort((a, b) => b.score - a.score || (a.h < b.h ? -1 : 1))
      .map(describe),
    doubtful: doubtful.map(describe),
    unmatched: {
      hasaneyldrm: h.filter((e) => !usedH.has(e.id)).map((e) => ({ id: e.id, name: e.name, equipment: e.equipment })),
      yuhonas: y.filter((e) => !usedY.has(e.id)).map((e) => ({ id: e.id, name: e.name, equipment: e.equipment })),
    },
    warnings,
  };

  writeFileSync(join(OUTPUT, "exercises.json"), `${JSON.stringify(exercises, null, 2)}\n`);
  writeFileSync(join(OUTPUT, "exercises.schema.json"), `${JSON.stringify(SCHEMA, null, 2)}\n`);
  writeFileSync(join(OUTPUT, "match-report.json"), `${JSON.stringify(report, null, 2)}\n`);

  const count = (f: (e: UnifiedExercise) => boolean) => exercises.filter(f).length;
  console.log(`
Ejercicios: ${exercises.length}  (válidos contra exercises.schema.json)
Emparejados: ${pairs.length}  — exactos ${report.exact.length}, fuzzy ${report.fuzzy.length}, a mano ${report.overrides.length}
Sólo hasaneyldrm: ${report.unmatched.hasaneyldrm.length}   Sólo yuhonas: ${report.unmatched.yuhonas.length}
Dudosos para revisar (${DOUBTFUL_FROM}–${THRESHOLD}): ${doubtful.length}
Con español: ${count((e) => Boolean(e.instructions.es))}   Con GIF: ${count((e) => Boolean(e.media.gif))}   Con imágenes: ${count((e) => e.media.images.length > 0)}
Umbral: ${THRESHOLD}${warnings.length ? `\nAvisos: ${warnings.join("; ")}` : ""}`);
}

await main();
