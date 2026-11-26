import { describe, expect, it } from "vitest";
import { getMethodSection, templateWithReferences } from "./knowledge";
import { matchTemplateExercises } from "./exercise-hints";

const catalog = [
  "Arrancada",
  "Buenos días con barra",
  "Sentadilla hack",
  "Sentadilla en Smith",
  "Prensa de pierna",
  "Curl femoral sentado",
  "Curl femoral acostado",
  "Extensión de piernas en máquina",
  "Press inclinado con mancuernas",
  "Aperturas inclinadas con mancuernas",
  "Jalon al pecho",
  "Encogimiento de hombros con mancuernas",
  "Curl martillo en polea con cuerda",
  "Extensión de tríceps en polea con cuerda",
  "Elevación de talones sentado",
].map((name, i) => ({ id: `id-${i}`, name }));

const pick = (label: string, text: string) =>
  matchTemplateExercises(text, catalog)
    .find((m) => m.label === label)
    ?.options.map((o) => o.name);

describe("matchTemplateExercises", () => {
  it("encuentra en el catálogo lo que pide la R1", () => {
    const r1 = getMethodSection("R1")!.body;
    expect(pick("Squat machine", r1)?.[0]).toBe("Sentadilla hack");
    expect(pick("Seated leg curl", r1)?.[0]).toBe("Curl femoral sentado");
    expect(pick("Incline DB bench press", r1)?.[0]).toBe(
      "Press inclinado con mancuernas",
    );
    expect(pick("Leg extension", r1)?.[0]).toBe(
      "Extensión de piernas en máquina",
    );
    expect(pick("Cable lat pulldown", r1)?.[0]).toBe("Jalon al pecho");
  });

  it("nunca propone un ejercicio de otra función", () => {
    const all = matchTemplateExercises(
      getMethodSection("R1")!.body,
      catalog,
    ).flatMap((m) => m.options.map((o) => o.name));
    expect(all).not.toContain("Arrancada");
    expect(all).not.toContain("Buenos días con barra");
  });

  it("no devuelve ejercicios que la plantilla no nombra", () => {
    expect(pick("Hip thrust", getMethodSection("R1")!.body)).toBeUndefined();
  });

  it("todas las rutinas de pesas tienen equivalencias", () => {
    for (let n = 1; n <= 17; n++) {
      const text = templateWithReferences(`R${n}`)
        .map((s) => s.body)
        .join("\n");
      expect(
        matchTemplateExercises(text, catalog).length,
        `R${n}`,
      ).toBeGreaterThan(0);
    }
  });
});

describe("templateWithReferences", () => {
  it("la R6 trae la R1 que nombra", () => {
    expect(templateWithReferences("R6").map((s) => s.id)).toEqual(["R6", "R1"]);
  });
});
