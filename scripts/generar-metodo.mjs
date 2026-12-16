/**
 * Carga la versión vigente del Método AMS en la app (`npm run metodo`).
 *
 * La fuente es `docs/contexto/` (AGENTS.md: si difieren, manda docs/contexto).
 * Para actualizar la base: reemplazar los archivos de
 * `docs/contexto/01-metodo-y-ia/` (base.md, plantillas.md, cientifica.md y
 * reglas.json) y correr esto. Hace, en orden:
 *
 * 1. Copia los documentos y reglas.json a `src/features/method/`.
 * 2. Genera `knowledge/content.generated.ts`: los documentos como cadenas
 *    (en Vercel los archivos sueltos no viajan con la función; un import sí)
 *    y la versión de la base: `KB_VERSION` (la de reglas.json), `KB_DOCS_HASH`
 *    (huella de los cuatro archivos) y `KB_UPDATED` (fecha en que cambió).
 *    La app indexa sola esa huella en PostgreSQL la primera vez que busca.
 * 3. Si reglas.json trae una versión sin migración del registro de reglas,
 *    la escribe (scripts/sembrar-reglas.mts).
 * 4. Convierte `02-biblioteca-ejercicios/exercise_tag_references.csv` y
 *    `catalogo_musculos.csv` en el JSON que lee la ficha de cada ejercicio
 *    (músculos que trabaja y su respaldo).
 *
 * Las pruebas comparan lo generado con las fuentes: si alguien edita un
 * documento y olvida correr esto, fallan.
 */
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { docsHash } from "../src/features/method/lib/kb-hash.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const contexto = join(root, "docs/contexto/01-metodo-y-ia");
const method = join(root, "src/features/method");
const knowledge = join(method, "knowledge");

// 1. Copias desde docs/contexto.
for (const name of ["base.md", "plantillas.md", "cientifica.md"]) {
  const from = join(contexto, name);
  if (existsSync(from)) copyFileSync(from, join(knowledge, name));
}
if (existsSync(join(contexto, "reglas.json")))
  copyFileSync(join(contexto, "reglas.json"), join(method, "reglas.json"));

// 2. Documentos y versión.
const base = readFileSync(join(knowledge, "base.md"), "utf8");
const plantillas = readFileSync(join(knowledge, "plantillas.md"), "utf8");
// Base científica: respaldo de los dos documentos principales. La IA la
// consulta por tema y se lee en Evidencia.
const cientifica = readFileSync(join(knowledge, "cientifica.md"), "utf8");
const reglasText = readFileSync(join(method, "reglas.json"), "utf8");
const reglas = JSON.parse(reglasText);
const hash = docsHash(base, plantillas, cientifica, reglasText);

const generated = join(knowledge, "content.generated.ts");
const versionFile = join(knowledge, "version.generated.ts");
const previous = [generated, versionFile]
  .filter((f) => existsSync(f))
  .map((f) => readFileSync(f, "utf8"))
  .join("\n");
const prevHash = /KB_DOCS_HASH = "([0-9a-f]+)"/.exec(previous)?.[1];
const prevDate = /KB_UPDATED = "([\d-]+)"/.exec(previous)?.[1];
// La fecha es la del día en que cambiaron los documentos (hora de Costa
// Rica): si nada cambió, se conserva.
const today = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Costa_Rica",
}).format(new Date());
const updated = prevHash === hash && prevDate ? prevDate : today;

const header =
  "// GENERADO por scripts/generar-metodo.mjs. No editar: reemplazar los documentos en docs/contexto/01-metodo-y-ia y correr `npm run metodo`.";
writeFileSync(
  generated,
  `${header}
export const BASE_MD = ${JSON.stringify(base)};
export const PLANTILLAS_MD = ${JSON.stringify(plantillas)};
export const CIENTIFICA_MD = ${JSON.stringify(cientifica)};
export { KB_DOCS_HASH, KB_UPDATED, KB_VERSION } from "./version.generated";
`,
);
// La versión va aparte: la leen componentes de cliente (créditos) sin
// arrastrar los documentos al navegador.
writeFileSync(
  join(knowledge, "version.generated.ts"),
  `${header}
/** Versión de la base de conocimiento (la de reglas.json). */
export const KB_VERSION = ${JSON.stringify(reglas.version)};
/** Huella de base.md, plantillas.md, cientifica.md y reglas.json. */
export const KB_DOCS_HASH = ${JSON.stringify(hash)};
/** Día en que cambió la base por última vez (AAAA-MM-DD). */
export const KB_UPDATED = ${JSON.stringify(updated)};
`,
);
console.log(
  `Método AMS ${reglas.version} (huella ${hash}, ${prevHash === hash ? "sin cambios" : "actualizado"} el ${updated}).`,
);

// 3. Migración del registro de reglas para una versión nueva.
const tag = `_registro_reglas_${reglas.version.replace(/\./g, "_")}.sql`;
const migrations = join(root, "supabase/migrations");
if (!readdirSync(migrations).some((f) => f.endsWith(tag))) {
  const now = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Costa_Rica",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  })
    .format(new Date())
    .replace(/\D/g, "");
  execFileSync(
    process.execPath,
    [join(root, "scripts/sembrar-reglas.mts"), now],
    {
      stdio: "inherit",
    },
  );
  console.log(
    "Reglas nuevas: revisa la migración del registro y aplícala antes de desplegar.",
  );
}

// 4. Referencias de las etiquetas de ejercicios.
const csvPath = join(
  root,
  "docs/contexto/02-biblioteca-ejercicios/exercise_tag_references.csv",
);
if (existsSync(csvPath)) {
  const refs = {};
  for (const row of parseCsv(readFileSync(csvPath, "utf8")).slice(1)) {
    const [key, citation] = row;
    if (!key || !citation) continue;
    const pmid =
      /PMID (\d{6,9})/.exec(citation)?.[1] ??
      /pubmed\.ncbi\.nlm\.nih\.gov\/(\d{6,9})/.exec(citation)?.[1] ??
      null;
    const doi =
      /doi\.org\/(10\.[^\s,;]+?)\.?(?=\s|$)/i.exec(citation)?.[1] ??
      /doi:\s*(10\.[^\s,;]+?)\.?(?=\s|$)/i.exec(citation)?.[1] ??
      null;
    refs[key] = {
      citation: citation
        .replace(/\s*https?:\/\/\S+/g, "")
        .replace(/\s*doi:\s*\S+/gi, "")
        .replace(/\s*PMID \d{6,9}\.?/g, "")
        .trim(),
      pmid,
      doi,
    };
  }
  // Los nombres de cada músculo de `muscles_v2` (catalogo_musculos.csv).
  const musclesPath = join(
    root,
    "docs/contexto/02-biblioteca-ejercicios/catalogo_musculos.csv",
  );
  const musculos = {};
  if (existsSync(musclesPath))
    for (const [id, nombre] of parseCsv(
      readFileSync(musclesPath, "utf8"),
    ).slice(1))
      if (id && nombre) musculos[id] = nombre;
  writeFileSync(
    join(root, "src/features/training/exercise-tag-references.json"),
    JSON.stringify({ referencias: refs, musculos }, null, 2) + "\n",
  );
  console.log(
    `${Object.keys(refs).length} referencias de etiquetas de ejercicios.`,
  );
}

/** CSV con comillas dobles (RFC 4180), suficiente para estos archivos. */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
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
