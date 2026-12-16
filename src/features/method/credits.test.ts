import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { METHOD_CREDITS } from "./credits";

describe("créditos del Método AMS (especificación §10)", () => {
  it("el texto es el de la especificación, palabra por palabra", () => {
    const spec = readFileSync(
      join(process.cwd(), "docs/contexto/01-metodo-y-ia/especificacion.md"),
      "utf8",
    );
    const quoted =
      /\*\*Créditos \(obligatorio\):\*\*.*?muestran: "([^"]+)"/.exec(spec)?.[1];
    expect(quoted).toBe(METHOD_CREDITS);
  });

  it("nombra a DSF y aclara que no hay afiliación ni aval", () => {
    expect(METHOD_CREDITS).toContain("Daniel Solís Fournier");
    expect(METHOD_CREDITS).toContain("@dansolfou");
    expect(METHOD_CREDITS).toContain("no está afiliado");
    expect(METHOD_CREDITS).toContain("aval");
  });
});
