import { describe, expect, it } from "vitest";
import { cleanNotes, currentAnalysis, type NotesAnalysis } from "./notes";
import {
  NOTES_SECTIONS,
  notesForPrompt,
  sanitizeNotesAnalysis,
} from "./notes-method";
import { parseMethodProfile } from "./profile";

const NOTES = "Me gusta la avena. Entreno a las 6 a. m.";

const raw = {
  items: [
    {
      nota: "Te gusta la avena",
      area: "nutricion" as const,
      encaje: "encaja" as const,
      aplicacion: "Úsala en el desayuno: es carbohidrato complejo.",
      secciones: ["Nutricion", "metodo-dsf:D2", "inventada"],
    },
    {
      nota: "Quieres entrenar 6 días",
      area: "entrenamiento" as const,
      encaje: "choca" as const,
      aplicacion: "El método usa 3–4 días.",
      secciones: ["seccion-que-no-existe"],
    },
    {
      nota: "  ",
      area: "salud" as const,
      encaje: "encaja" as const,
      aplicacion: "vacío",
      secciones: ["nutricion"],
    },
  ],
};

describe("sanitizeNotesAnalysis", () => {
  const analysis = sanitizeNotesAnalysis(raw, cleanNotes(NOTES));

  it("deja sólo secciones reales, con su id canónico y su título", () => {
    expect(analysis.items[0]?.secciones).toEqual(["nutricion", "D2"]);
    expect(analysis.items[0]?.fuentes).toEqual(["5. Nutrición", "D2 — Tico"]);
  });

  it("sin sección que lo respalde no hay «choca» ni «encaja»", () => {
    expect(analysis.items[1]?.encaje).toBe("no_cubre");
  });

  it("descarta ítems vacíos", () => {
    expect(analysis.items).toHaveLength(2);
  });
});

describe("currentAnalysis", () => {
  const analysis: NotesAnalysis = {
    forNotes: cleanNotes(NOTES),
    analyzedAt: "2026-11-25T00:00:00.000Z",
    items: [],
  };

  it("vale mientras las notas no cambien (los espacios no cuentan)", () => {
    expect(currentAnalysis(`  ${NOTES}\n`, analysis)).toBe(analysis);
  });

  it("caduca si las notas cambian", () => {
    expect(currentAnalysis(`${NOTES} No como cerdo.`, analysis)).toBeNull();
  });
});

describe("notesForPrompt", () => {
  const analysis = sanitizeNotesAnalysis(raw, cleanNotes(NOTES));

  it("sin notas no manda nada", () => {
    expect(notesForPrompt("  ", analysis)).toBeNull();
  });

  it("manda las notas y cómo se aplican, con el título de la sección", () => {
    const prompt = notesForPrompt(NOTES, analysis);
    expect(prompt?.notas).toBe(cleanNotes(NOTES));
    expect(prompt?.comoSeAplican[0]?.secciones[0]).toBe(
      "Método AMS — 5. Nutrición",
    );
  });

  it("para rutinas, sólo lo de entrenamiento y hábitos", () => {
    const prompt = notesForPrompt(NOTES, analysis, "entrenamiento");
    expect(prompt?.comoSeAplican.map((i) => i.area)).toEqual(["entrenamiento"]);
  });

  it("con un análisis viejo manda sólo las notas", () => {
    expect(notesForPrompt("Otra cosa", analysis)?.comoSeAplican).toEqual([]);
  });
});

describe("NOTES_SECTIONS", () => {
  it("trae nutrición y las plantillas D, no los enlaces ni las rutinas R", () => {
    const ids = NOTES_SECTIONS.map((s) => s.id);
    expect(ids).toContain("nutricion");
    expect(ids).toContain("D1");
    expect(ids).toContain("alimentos-base");
    expect(ids).not.toContain("fuentes");
    expect(ids).not.toContain("R1");
  });
});

describe("parseMethodProfile con notas", () => {
  it("un análisis roto no borra las demás respuestas", () => {
    expect(
      parseMethodProfile({
        tracksMacros: true,
        notes: NOTES,
        notesAnalysis: { items: "roto" },
      }),
    ).toEqual({ formatVersion: 2, tracksMacros: true, notes: NOTES });
  });
});
