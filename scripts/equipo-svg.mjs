/**
 * Ilustraciones del equipo: lee los SVG de
 * src/features/method/equipment-art/svg/ (uno por id de `equipment_items`)
 * y escribe art.generated.ts con el contenido de cada dibujo y su nombre.
 *
 *   npm run equipo
 *
 * Los SVG son la fuente: se editan ahí y se vuelve a correr el script.
 */
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = "src/features/method/equipment-art";
const files = readdirSync(join(dir, "svg"))
  .filter((f) => f.endsWith(".svg"))
  .sort();

const entries = files.map((f) => {
  const svg = readFileSync(join(dir, "svg", f), "utf8");
  const id = f.replace(/\.svg$/, "");
  const label = /aria-label="([^"]+)"/.exec(svg)?.[1];
  const body = /<svg[^>]*>([\s\S]*)<\/svg>/.exec(svg)?.[1];
  if (!label || !body) throw new Error(`${f}: falta aria-label o contenido`);
  if (/<text|<image|href=/.test(body))
    throw new Error(`${f}: sin texto ni imágenes externas dentro del dibujo`);
  const compact = body
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .join("");
  return `  ${JSON.stringify(id)}: {\n    label: ${JSON.stringify(label)},\n    body: ${JSON.stringify(compact)},\n  },`;
});

writeFileSync(
  join(dir, "art.generated.ts"),
  `// Generado por scripts/equipo-svg.mjs desde svg/. No editar a mano.\n\nexport const EQUIPMENT_ART: Record<string, { label: string; body: string }> = {\n${entries.join("\n")}\n};\n`,
);
// Con el mismo formato que el resto del código.
execFileSync("npx", ["prettier", "--write", join(dir, "art.generated.ts")], {
  stdio: "ignore",
});
console.log(`${files.length} ilustraciones → ${dir}/art.generated.ts`);
