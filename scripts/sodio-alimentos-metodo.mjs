/**
 * Sodio de los alimentos base del Método AMS desde USDA FoodData Central
 * (paso 8, pendiente del paso 7: el generador de dieta debe respetar el tope
 * de sodio de quien tiene presión alta, SEG-HTA-01).
 *
 * Cada alimento del método se cruza A MANO con un registro de FoodData
 * Central (Foundation o SR Legacy, los genéricos con análisis de laboratorio)
 * y el valor se lee de la API, nunca se escribe a mano. Si ningún registro
 * describe el mismo alimento (una mezcla, o un producto que cambia mucho por
 * marca), queda `null` con el motivo: el generador lo trata como «sin dato» y
 * nunca inventa un valor.
 *
 * Escribe:
 *   - src/features/method/sodio-alimentos.json (lo lee `foods.ts`)
 *   - supabase/migrations/<fecha>_sodio_alimentos_metodo.sql (actualiza
 *     `foods.sodium_mg` de los mismos alimentos del catálogo)
 *
 * Uso: node scripts/sodio-alimentos-metodo.mjs [AAAAMMDDHHMMSS]
 * Clave: USDA_API_KEY si existe; si no, DEMO_KEY (basta: son 2 peticiones).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SODIUM = 1093;

/**
 * slug del alimento del método → registro de FoodData Central, o el motivo
 * por el que no hay uno equivalente. «Sin sal» en legumbres, granos y
 * tubérculos: el valor no cuenta la sal que se agrega al cocinar, y la app lo
 * dice junto al total.
 */
const MAPA = {
  pollo: { fdcId: 171477 },
  res_magra: { fdcId: 170633 },
  tilapia: { fdcId: 175177 },
  atun: { fdcId: 334194 },
  huevo: { fdcId: 171287 },
  claras: { fdcId: 172183 },
  whey: {
    motivo:
      "Cambia mucho entre marcas; USDA solo tiene registros de marca. Usa la etiqueta de la tuya.",
  },
  yogur_griego: { fdcId: 330137 },
  leche_descremada: { fdcId: 746776 },
  arroz: { fdcId: 168878 },
  frijoles: { fdcId: 173735 },
  papa: { fdcId: 170440 },
  camote: { fdcId: 168484 },
  avena: { fdcId: 169705 },
  pan_integral: { fdcId: 172688 },
  tortilla_maiz: { fdcId: 175036 },
  maduro: { fdcId: 169131 },
  banano: { fdcId: 173944 },
  // Mezcla sin registro propio en USDA: equivalente más cercano, la fresa
  // cruda (SR Legacy). La mora cruda (173946) trae el mismo sodio.
  berries: {
    fdcId: 167762,
    equivalente:
      "USDA no tiene «berries» mixtas: se usa la fresa cruda; la mora cruda trae el mismo sodio.",
  },
  sandia: { fdcId: 167765 },
  manzana: { fdcId: 171688 },
  papaya: { fdcId: 169926 },
  pina: { fdcId: 169124 },
  mango: { fdcId: 169910 },
  vegetales: { fdcId: 170472 },
  // Equivalente de FNDDS: ensalada de lechuga con verduras y tomate, sin aderezo.
  ensalada: {
    fdcId: 2709822,
    equivalente:
      "Equivalente de USDA (FNDDS): ensalada de lechuga con verduras variadas y tomate, sin aderezo.",
  },
  aguacate: { fdcId: 171705 },
  aceite: { fdcId: 171413 },
  mani: { fdcId: 2262072 },
  chia: { fdcId: 170554 },
  miel: { fdcId: 169640 },
  muslo_pollo: { fdcId: 172388 },
  salmon: { fdcId: 175168 },
  camarones: { fdcId: 175180 },
  tofu: { fdcId: 172475 },
  queso_bajo: { fdcId: 173439 },
  cottage: { fdcId: 173417 },
  lentejas: { fdcId: 172421 },
  garbanzos: { fdcId: 173757 },
  pasta: { fdcId: 169737 },
  granola: { fdcId: 171646 },
};

/** Los id del catálogo, leídos de foods.ts para no duplicarlos. */
function methodFoods() {
  const src = readFileSync(
    join(root, "src/features/method/lib/foods.ts"),
    "utf8",
  );
  const out = [];
  const re = /slug: "([^"]+)",\s*id: "([0-9a-f-]{36})",\s*name: "([^"]+)"/g;
  for (const m of src.matchAll(re))
    out.push({ slug: m[1], id: m[2], name: m[3] });
  return out;
}

async function fetchFoods(ids, key) {
  const out = [];
  for (let i = 0; i < ids.length; i += 20) {
    const chunk = ids.slice(i, i + 20);
    const url = `https://api.nal.usda.gov/fdc/v1/foods?api_key=${key}&fdcIds=${chunk.join(",")}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(30000) });
    if (!res.ok) throw new Error(`FoodData Central respondió ${res.status}`);
    out.push(...(await res.json()));
  }
  return out;
}

function sodiumOf(food) {
  for (const n of food.foodNutrients ?? []) {
    const id = n.nutrient?.id ?? n.nutrientId;
    if (id === SODIUM) {
      const v = n.amount ?? n.value;
      return typeof v === "number" && Number.isFinite(v) ? v : null;
    }
  }
  return null;
}

const foods = methodFoods();
const faltan = foods.filter((f) => !(f.slug in MAPA)).map((f) => f.slug);
if (faltan.length) throw new Error(`Sin decidir: ${faltan.join(", ")}`);

const key = process.env.USDA_API_KEY || "DEMO_KEY";
const ids = Object.values(MAPA)
  .map((m) => m.fdcId)
  .filter(Boolean);
const fetched = new Map((await fetchFoods(ids, key)).map((f) => [f.fdcId, f]));
const consultado = new Date().toISOString().slice(0, 10);

const alimentos = foods.map((f) => {
  const m = MAPA[f.slug];
  if (!m.fdcId)
    return {
      slug: f.slug,
      nombre: f.name,
      sodioMg100g: null,
      motivo: m.motivo,
    };
  const usda = fetched.get(m.fdcId);
  const mg = usda ? sodiumOf(usda) : null;
  return {
    slug: f.slug,
    nombre: f.name,
    sodioMg100g: mg,
    fdcId: m.fdcId,
    tipo: usda?.dataType ?? null,
    descripcion: usda?.description ?? null,
    ...(m.equivalente ? { equivalente: m.equivalente } : {}),
    ...(mg === null
      ? { motivo: "El registro de FoodData Central no trae sodio." }
      : {}),
  };
});

writeFileSync(
  join(root, "src/features/method/sodio-alimentos.json"),
  JSON.stringify(
    {
      fuente: "USDA FoodData Central (api.nal.usda.gov/fdc/v1)",
      consultado,
      nota: "mg de sodio por 100 g. null = sin dato (no se inventa). Legumbres, granos y tubérculos «sin sal»: no cuenta la sal de cocina.",
      alimentos,
    },
    null,
    2,
  ) + "\n",
);

const stamp = process.argv[2];
if (stamp) {
  const byslug = new Map(foods.map((f) => [f.slug, f.id]));
  const filas = alimentos
    .filter((a) => a.sodioMg100g !== null)
    .map(
      (a, i, all) =>
        `  ('${byslug.get(a.slug)}'::uuid, ${a.sodioMg100g})${i < all.length - 1 ? "," : ""} -- ${a.slug}: FDC ${a.fdcId}`,
    );
  const sql = `-- GENERADO por scripts/sodio-alimentos-metodo.mjs (consultado ${consultado}).
-- Sodio (mg por 100 g) de los alimentos base del Método AMS, leído de USDA
-- FoodData Central. Los que no tienen un registro equivalente quedan en null
-- (sin dato): ${alimentos
    .filter((a) => a.sodioMg100g === null)
    .map((a) => a.slug)
    .join(", ")}.
-- Solo datos: no cambia columnas.

update public.foods f
set sodium_mg = v.mg
from (values
${filas.join("\n")}
) as v(id, mg)
where f.id = v.id;
`;
  writeFileSync(
    join(root, `supabase/migrations/${stamp}_sodio_alimentos_metodo.sql`),
    sql,
  );
  console.log(`Migración ${stamp}_sodio_alimentos_metodo.sql escrita.`);
}

const sin = alimentos.filter((a) => a.sodioMg100g === null);
console.log(
  `${alimentos.length - sin.length} con sodio; ${sin.length} sin dato: ${sin.map((a) => a.slug).join(", ")}`,
);
