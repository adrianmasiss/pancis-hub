/**
 * Convierte los documentos del Método DSF en un módulo TypeScript.
 *
 * Los `.md` de `src/features/method/knowledge/` son la fuente: se editan ahí
 * (o se reemplazan por una versión nueva del documento) y después se corre
 * `npm run metodo`. Se generan como cadenas en vez de leerse con `fs` en
 * tiempo de ejecución porque en Vercel los archivos sueltos no viajan con la
 * función a menos que se declaren a mano; un import sí viaja siempre.
 *
 * Una prueba compara el generado con los `.md`: si alguien edita uno y olvida
 * correr esto, falla.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const dir = join(
  dirname(fileURLToPath(import.meta.url)),
  "../src/features/method/knowledge",
);
const base = readFileSync(join(dir, "base.md"), "utf8");
const plantillas = readFileSync(join(dir, "plantillas.md"), "utf8");

writeFileSync(
  join(dir, "content.generated.ts"),
  `// GENERADO por scripts/generar-metodo.mjs. No editar: editar los .md y correr \`npm run metodo\`.
export const BASE_MD = ${JSON.stringify(base)};
export const PLANTILLAS_MD = ${JSON.stringify(plantillas)};
`,
);
console.log("Método DSF regenerado.");
