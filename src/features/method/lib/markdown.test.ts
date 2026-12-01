import { describe, expect, it } from "vitest";
import { parseInline, parseMarkdown, plainText } from "./markdown";
import { BASE_MD, PLANTILLAS_MD } from "../knowledge/content.generated";

describe("parseInline", () => {
  it("negrita, cursiva, código, enlace y escapes", () => {
    expect(parseInline("a **b** *c* `d` [e](https://x.y) \\~5")).toEqual([
      { t: "text", v: "a " },
      { t: "strong", c: [{ t: "text", v: "b" }] },
      { t: "text", v: " " },
      { t: "em", c: [{ t: "text", v: "c" }] },
      { t: "text", v: " " },
      { t: "code", v: "d" },
      { t: "text", v: " " },
      { t: "link", href: "https://x.y", c: [{ t: "text", v: "e" }] },
      { t: "text", v: " ~5" },
    ]);
  });

  it("un asterisco suelto no abre cursiva", () => {
    expect(parseInline("2 * 3")).toEqual([{ t: "text", v: "2 * 3" }]);
  });
});

describe("parseMarkdown", () => {
  it("tabla con encabezado y barra escapada", () => {
    const [b] = parseMarkdown("| a | b |\n| --- | --- |\n| `x` \\| `y` | 2 |");
    expect(b?.t).toBe("table");
    if (b?.t !== "table") return;
    expect(b.head).toHaveLength(2);
    expect(b.rows[0]).toHaveLength(2);
  });

  it("listas, títulos, citas, código y párrafos", () => {
    const blocks = parseMarkdown(
      "## T\n\nuno\ndos\n\n- a\n- b\n\n3. x\n4. y\n\n> **ojo**\n\n```ts\nconst a = 1;\n```\n\n---",
    );
    expect(blocks.map((b) => b.t)).toEqual([
      "h",
      "p",
      "ul",
      "ol",
      "quote",
      "code",
      "hr",
    ]);
    const ol = blocks[3];
    expect(ol?.t === "ol" && ol.start).toBe(3);
  });

  it("lee los documentos del método sin perder tablas", () => {
    for (const md of [BASE_MD, PLANTILLAS_MD]) {
      const tablas = md.split("\n").filter((l) => /^\|\s*-{3}/.test(l)).length;
      const blocks = parseMarkdown(md);
      expect(blocks.filter((b) => b.t === "table")).toHaveLength(tablas);
    }
  });
});

describe("plainText", () => {
  it("quita marcas y escapes", () => {
    expect(plainText("**Hola** [mundo](u) \\~2")).toBe("Hola mundo ~2");
  });
});
