/**
 * Lee las referencias de la sección 12 de la Base científica AMS
 * (src/features/method/knowledge/cientifica.md) y las devuelve una por una.
 * El PDF original pegó algunas entradas en el mismo párrafo («… (C) Garthe…»):
 * se separan por la marca (C).
 */
import { readFileSync } from "node:fs";

export const DOC = "src/features/method/knowledge/cientifica.md";

export function referencias() {
  const md = readFileSync(DOC, "utf8");
  const sec = md.slice(md.indexOf("## 12. Referencias"));
  const out = [];
  let grupo = null;
  for (const linea of sec.split("\n")) {
    const g = linea.match(/^### (.+)/);
    if (g) grupo = g[1].trim();
    if (!linea.startsWith("- ") || !grupo) continue;
    // Separa entradas pegadas: «… . (C) Autor X (2011). …»
    const partes = linea
      .slice(2)
      .split(/(?<=\(C\))\s+(?=\S)/u)
      .map((s) => s.trim())
      .filter(Boolean);
    out.push(...partes.map((texto) => ({ grupo, texto })));
  }
  // «Nutrients. (C)» es el resto de la entrada anterior partida por el PDF.
  for (let i = out.length - 1; i > 0; i--) {
    if (
      !/\(\d{4}\)/.test(out[i].texto) &&
      !/^(NIH|USDA|EFSA|Ensayo)/.test(out[i].texto)
    ) {
      out[i - 1].texto += " " + out[i].texto;
      out.splice(i, 1);
    }
  }
  return out.map((r) => {
    const creador = /\(C\)\s*$/.test(r.texto);
    const texto = r.texto.replace(/\s*\(C\)\s*$/, "").trim();
    const m = texto.match(/^(.+?)\s*\((\d{4})\)\.\s*(.+)$/);
    let autores = null,
      anio = null,
      resto = texto;
    if (m) [, autores, anio, resto] = m;
    // Título y revista: el título termina en el primer «. » seguido de revista.
    const t = resto.match(/^(.+?[.?])\s+([^.?]+?)\.?\s*$/);
    return {
      grupo: r.grupo,
      cita: texto,
      creador,
      autores,
      anio: anio ? Number(anio) : null,
      titulo: t ? t[1].replace(/\.$/, "") : resto.replace(/\.$/, ""),
      revista: t ? t[2] : null,
    };
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const r = referencias();
  for (const [i, x] of r.entries())
    console.log(
      i + 1,
      x.creador ? "(C)" : "   ",
      x.anio,
      "|",
      x.autores,
      "|",
      x.titulo,
      "|",
      x.revista,
    );
  console.log(r.length);
}
