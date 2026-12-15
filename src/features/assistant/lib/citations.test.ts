import { describe, expect, it } from "vitest";
import type { ToolSource } from "@/server/tools/types";
import {
  citedOnly,
  findCitations,
  inCatalog,
  sanitizeCitations,
  sanitizeReplyText,
  type CatalogRef,
} from "./citations";

const CATALOG: CatalogRef[] = [
  {
    title:
      "A systematic review, meta-analysis and meta-regression of the effect of protein supplementation",
    authors: "Morton RW, Murphy KT, McKellar SR y cols.",
    year: 2018,
    doi: "10.1136/bjsports-2017-097608",
    pmid: "28698222",
  },
  {
    title: "ISSN position stand: creatine",
    authors: "Kreider RB, Kalman DS, Antonio J y cols.",
    year: 2017,
    doi: "10.1186/s12970-017-0173-z",
    pmid: "28615996",
  },
  {
    title:
      "Resistance Training Prescription for Muscle Function, Hypertrophy, and Physical Performance in Healthy Adults (ACSM)",
    authors: "American College of Sports Medicine",
    year: 2026,
    doi: null,
    pmid: null,
  },
];

const source = (title: string): ToolSource => ({
  title,
  year: null,
  identifier: null,
  evidenceGrade: "A",
  population: null,
  limitations: null,
  role: "sustenta",
  note: null,
  isProductParameter: false,
});

describe("citas solo del catálogo (§13.1, SEG-CITAS-01)", () => {
  it("reconoce autor-año, PMID y DOI", () => {
    const found = findCitations(
      "Según Morton et al. 2018 y Kreider y cols. (2017), PMID 28698222, DOI 10.1136/bjsports-2017-097608.",
    );
    expect(found.map((c) => c.kind).sort()).toEqual([
      "autor",
      "autor",
      "doi",
      "pmid",
    ]);
    expect(found.every((c) => inCatalog(c, CATALOG))).toBe(true);
  });

  it("no confunde cifras del plan con años", () => {
    expect(findCitations("Come 2000 kcal y camina 2024 pasos.")).toEqual([]);
    expect(findCitations("Desde 2024 y hasta Diciembre 2026.")).toEqual([]);
  });

  it("quita la frase con un estudio inventado y deja lo demás", () => {
    const r = sanitizeCitations(
      "Tu proteína está bien. Smith et al. 2021 mostró que 4 g/kg es mejor. El ACSM 2026 respalda 2–3 series.",
      CATALOG,
    );
    expect(r.text).toBe(
      "Tu proteína está bien. El ACSM 2026 respalda 2–3 series.",
    );
    expect(r.removed).toEqual(["Smith et al. 2021"]);
  });

  it("un PMID o un DOI que no están en el catálogo se quitan", () => {
    const r = sanitizeCitations(
      "Hay un estudio (PMID 12345678) que lo prueba. Haz 2 series.",
      CATALOG,
    );
    expect(r.text).toBe("Haz 2 series.");
    expect(
      sanitizeCitations("Mira el DOI 10.9999/inventado.2020. Listo.", CATALOG)
        .text,
    ).toBe("Listo.");
  });

  it("las fuentes que se muestran son solo las que el servidor dio", () => {
    const given = [
      source("Morton 2018: protein supplementation"),
      source("Método AMS — 5. Nutrición"),
    ];
    const shown = citedOnly(given, [
      "Morton 2018: protein supplementation",
      "Smith 2021: un estudio que nadie le dio al modelo",
    ]);
    expect(shown.map((s) => s.title)).toEqual([
      "Morton 2018: protein supplementation",
    ]);
  });

  it("limpia cada campo de la respuesta, y nunca lo deja vacío", () => {
    const { reply, removed } = sanitizeReplyText(
      {
        observation: "Vas bien.",
        reason: "Lo dice Pérez 2019.",
        confidence: "alta",
      },
      ["observation", "reason"],
      CATALOG,
    );
    expect(reply.observation).toBe("Vas bien.");
    expect(reply.reason).toMatch(/No tengo una fuente del catálogo/);
    expect(removed).toEqual(["Pérez 2019"]);
  });
});

describe("IDs de regla fuera del registro", () => {
  it("quita los que no existen y deja los del registro", async () => {
    const { stripUnknownRuleIds } = await import("./citations");
    const r = stripUnknownRuleIds(
      "Subí a 3 series (RUT-VOL-01) y bajé el descanso (RUT-DESCANSO-09). Lo dice la regla RUT-INVENTO-02.",
    );
    expect(r.removed).toEqual(["RUT-DESCANSO-09", "RUT-INVENTO-02"]);
    expect(r.text).toBe(
      "Subí a 3 series (RUT-VOL-01) y bajé el descanso. Lo dice el método.",
    );
    // Los claims de la investigación (NUT-003) no son IDs de regla.
    expect(stripUnknownRuleIds("Ver NUT-003.").removed).toEqual([]);
  });
});
