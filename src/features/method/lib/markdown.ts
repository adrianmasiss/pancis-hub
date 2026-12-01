/**
 * Markdown mínimo para leer los documentos del método dentro de la app:
 * títulos, párrafos, listas (con viñeta y numeradas), tablas, citas y
 * bloques de código, y en línea negrita, cursiva, código y enlaces. Es lo que
 * usan los tres documentos; no pretende ser CommonMark.
 *
 * Devuelve datos, no HTML: el componente los pinta con elementos de React,
 * así que nada del texto se interpreta como marcado.
 */

export type Inline =
  | { t: "text"; v: string }
  | { t: "strong"; c: Inline[] }
  | { t: "em"; c: Inline[] }
  | { t: "code"; v: string }
  | { t: "link"; href: string; c: Inline[] };

export type Block =
  | { t: "h"; level: number; c: Inline[] }
  | { t: "p"; c: Inline[] }
  | { t: "ul" | "ol"; items: Inline[][]; start?: number }
  | { t: "table"; head: Inline[][]; rows: Inline[][][] }
  | { t: "quote"; c: Block[] }
  | { t: "code"; v: string }
  | { t: "hr" };

const ESCAPABLE = /\\([\\`*_{}[\]()#+\-.!~|<>])/g;

/** Texto plano de una línea, sin escapes ni marcas (para buscar). */
export function plainText(md: string): string {
  return md
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*`]/g, "")
    .replace(ESCAPABLE, "$1");
}

export function parseInline(src: string): Inline[] {
  const out: Inline[] = [];
  let text = "";
  const push = () => {
    if (text) out.push({ t: "text", v: text });
    text = "";
  };
  let i = 0;
  while (i < src.length) {
    const ch = src[i]!;
    if (
      ch === "\\" &&
      i + 1 < src.length &&
      /[\\`*_{}[\]()#+\-.!~|<>]/.test(src[i + 1]!)
    ) {
      text += src[i + 1];
      i += 2;
      continue;
    }
    if (ch === "`") {
      const end = src.indexOf("`", i + 1);
      if (end > i) {
        push();
        out.push({ t: "code", v: src.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
    }
    if (ch === "*" && src[i + 1] === "*") {
      const end = src.indexOf("**", i + 2);
      if (end > i + 2) {
        push();
        out.push({ t: "strong", c: parseInline(src.slice(i + 2, end)) });
        i = end + 2;
        continue;
      }
    }
    if (ch === "*" && src[i + 1] !== " ") {
      const end = findSingle(src, i + 1);
      if (end > i + 1) {
        push();
        out.push({ t: "em", c: parseInline(src.slice(i + 1, end)) });
        i = end + 1;
        continue;
      }
    }
    if (ch === "[") {
      const m = /^\[((?:\\.|[^\]\\])*)\]\(([^)\s]+)\)/.exec(src.slice(i));
      if (m) {
        push();
        out.push({ t: "link", href: m[2]!, c: parseInline(m[1]!) });
        i += m[0].length;
        continue;
      }
    }
    text += ch;
    i++;
  }
  push();
  return out;
}

/** Cierre de una cursiva con un solo asterisco (no parte de «**»). */
function findSingle(src: string, from: number): number {
  for (let j = from; j < src.length; j++) {
    if (src[j] === "\\") {
      j++;
      continue;
    }
    if (
      src[j] === "*" &&
      src[j + 1] !== "*" &&
      src[j - 1] !== "*" &&
      src[j - 1] !== " "
    )
      return j;
  }
  return -1;
}

const cells = (line: string) =>
  line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    // Una barra escapada «\|» es parte de la celda.
    .split(/(?<!\\)\|/)
    .map((c) => parseInline(c.trim()));

const isTableSep = (line: string) =>
  /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/.test(line);
const LIST = /^(\s*)([-*]|\d+\.)\s+(.*)$/;

export function parseMarkdown(md: string): Block[] {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i]!;
    if (!line.trim()) {
      i++;
      continue;
    }
    if (/^```/.test(line)) {
      const body: string[] = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i]!))
        body.push(lines[i++]!);
      i++;
      blocks.push({ t: "code", v: body.join("\n") });
      continue;
    }
    const h = /^(#{1,6})\s+(.*)$/.exec(line);
    if (h) {
      blocks.push({ t: "h", level: h[1]!.length, c: parseInline(h[2]!) });
      i++;
      continue;
    }
    if (/^\s*(---|\*\*\*)\s*$/.test(line)) {
      blocks.push({ t: "hr" });
      i++;
      continue;
    }
    if (line.trimStart().startsWith("|") && isTableSep(lines[i + 1] ?? "")) {
      const head = cells(line);
      const rows: Inline[][][] = [];
      i += 2;
      while (i < lines.length && lines[i]!.trimStart().startsWith("|"))
        rows.push(cells(lines[i++]!));
      blocks.push({ t: "table", head, rows });
      continue;
    }
    if (/^>/.test(line)) {
      const body: string[] = [];
      while (i < lines.length && /^>/.test(lines[i]!))
        body.push(lines[i++]!.replace(/^>\s?/, ""));
      blocks.push({ t: "quote", c: parseMarkdown(body.join("\n")) });
      continue;
    }
    const li = LIST.exec(line);
    if (li) {
      const ordered = /\d/.test(li[2]!);
      const items: string[] = [];
      while (i < lines.length) {
        const l = lines[i]!;
        const m = LIST.exec(l);
        if (m && /\d/.test(m[2]!) === ordered && m[1]!.length < 2) {
          items.push(m[3]!);
        } else if (l.trim() && /^\s{2,}/.test(l) && items.length) {
          // Continuación o sublista: se une al ítem anterior.
          items[items.length - 1] +=
            ` ${l.trim().replace(/^([-*]|\d+\.)\s+/, "· ")}`;
        } else break;
        i++;
      }
      blocks.push({
        t: ordered ? "ol" : "ul",
        items: items.map(parseInline),
        start: ordered ? Number(/\d+/.exec(li[2]!)![0]) : undefined,
      });
      continue;
    }
    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i]!.trim() &&
      !/^(#{1,6}\s|```|>|\s*\|)/.test(lines[i]!) &&
      !LIST.exec(lines[i]!)
    )
      para.push(lines[i++]!.trim());
    blocks.push({ t: "p", c: parseInline(para.join(" ")) });
  }
  return blocks;
}
