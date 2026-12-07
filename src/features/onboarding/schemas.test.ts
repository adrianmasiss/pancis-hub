import { describe, expect, it } from "vitest";
import { parseCommaList } from "./schemas";

describe("parseCommaList", () => {
  it("separa y limpia elementos", () => {
    expect(parseCommaList("mani, lacteos ,  gluten")).toEqual([
      "mani",
      "lacteos",
      "gluten",
    ]);
  });

  it("devuelve lista vacia para undefined o cadena vacia", () => {
    expect(parseCommaList(undefined)).toEqual([]);
    expect(parseCommaList("")).toEqual([]);
    expect(parseCommaList(" , ,")).toEqual([]);
  });
});
