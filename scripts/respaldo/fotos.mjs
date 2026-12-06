/**
 * Descarga todos los archivos de los buckets de Storage a una carpeta, para
 * el respaldo semanal (las fotos de progreso no viven en la base: pg_dump no
 * las trae). Sin dependencias: sólo fetch contra la API de Storage.
 *
 *   SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… node scripts/respaldo/fotos.mjs <carpeta>
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const URL_BASE = process.env.SUPABASE_URL?.replace(/\/$/, "");
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const DESTINO = process.argv[2];
if (!URL_BASE || !KEY || !DESTINO) {
  console.error("Faltan SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY o la carpeta.");
  process.exit(1);
}
const H = { apikey: KEY, Authorization: `Bearer ${KEY}` };
/* Buckets que NO son datos de la persona y se pueden volver a bajar de su
   fuente (las fotos del catálogo vienen de los datasets de ejercicios). */
const EXCLUIR = new Set(
  (process.env.RESPALDO_EXCLUIR ?? "exercise-images")
    .split(",")
    .filter(Boolean),
);

async function pedir(ruta, init = {}) {
  const r = await fetch(`${URL_BASE}/storage/v1${ruta}`, {
    ...init,
    headers: { ...H, ...(init.headers ?? {}) },
  });
  if (!r.ok) throw new Error(`${ruta}: ${r.status} ${await r.text()}`);
  return r;
}

/** Lista recursiva: las carpetas vienen con id null. */
async function listar(bucket, prefijo = "") {
  const archivos = [];
  for (let offset = 0; ; offset += 1000) {
    const r = await pedir(`/object/list/${bucket}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ prefix: prefijo, limit: 1000, offset }),
    });
    const filas = await r.json();
    for (const f of filas) {
      const ruta = prefijo ? `${prefijo}/${f.name}` : f.name;
      if (f.id === null) archivos.push(...(await listar(bucket, ruta)));
      else archivos.push(ruta);
    }
    if (filas.length < 1000) break;
  }
  return archivos;
}

const buckets = await (await pedir("/bucket")).json();
let total = 0;
for (const { id } of buckets) {
  if (EXCLUIR.has(id)) {
    console.log(`${id}: omitido (se puede volver a bajar)`);
    continue;
  }
  const rutas = await listar(id);
  for (const ruta of rutas) {
    const r = await pedir(
      `/object/${id}/${ruta.split("/").map(encodeURIComponent).join("/")}`,
    );
    const archivo = join(DESTINO, id, ruta);
    mkdirSync(dirname(archivo), { recursive: true });
    writeFileSync(archivo, Buffer.from(await r.arrayBuffer()));
  }
  console.log(`${id}: ${rutas.length} archivos`);
  total += rutas.length;
}
console.log(`total: ${total} archivos`);
