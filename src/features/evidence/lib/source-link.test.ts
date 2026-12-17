import { describe, expect, it } from "vitest";
import { sourceLink } from "./source-link";

describe("enlace a la fuente original (§10)", () => {
  it("prefiere el DOI, luego PubMed, luego la dirección guardada", () => {
    expect(sourceLink("10.1/x", "123", "https://a.org")).toEqual({
      url: "https://doi.org/10.1/x",
      label: "DOI 10.1/x",
    });
    expect(sourceLink(null, "123", "https://a.org")?.url).toBe(
      "https://pubmed.ncbi.nlm.nih.gov/123/",
    );
    expect(
      sourceLink(null, null, "https://www.dietaryguidelines.gov/"),
    ).toEqual({
      url: "https://www.dietaryguidelines.gov/",
      label: "dietaryguidelines.gov",
    });
  });

  it("sin nada enlazable, o con una dirección que no es https, no inventa enlace", () => {
    expect(sourceLink(null, null, null)).toBeNull();
    expect(sourceLink(null, null, "javascript:alert(1)")).toBeNull();
  });
});
