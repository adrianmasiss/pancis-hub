import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  BASE_MD,
  CIENTIFICA_MD,
  PLANTILLAS_MD,
} from "../knowledge/content.generated";
import {
  METHOD_SECTIONS,
  METHOD_CORE,
  METHOD_EXAMPLES,
  METHOD_SECTION_IDS,
  getMethodSection,
  lookupGlossary,
  methodContextFor,
  pickMethodExamples,
  selectMethodSections,
  selectScienceSection,
} from "./knowledge";

const dir = join(__dirname, "../knowledge");

describe("documentos del método", () => {
  it("el módulo generado coincide con los .md (correr `npm run metodo`)", () => {
    expect(BASE_MD).toBe(readFileSync(join(dir, "base.md"), "utf8"));
    expect(PLANTILLAS_MD).toBe(
      readFileSync(join(dir, "plantillas.md"), "utf8"),
    );
    expect(CIENTIFICA_MD).toBe(
      readFileSync(join(dir, "cientifica.md"), "utf8"),
    );
  });

  it("parte el documento principal por sus secciones numeradas", () => {
    for (const id of [
      "instrucciones",
      "principios",
      "glosario",
      "fase",
      "calculos",
      "nutricion",
      "entrenamiento",
      "metricas",
      "ejemplos",
      "evidencia",
    ])
      expect(getMethodSection(id), id).toBeDefined();
  });

  it("cada rutina y cada plan de comida es una sección propia", () => {
    for (let n = 1; n <= 17; n++) {
      expect(getMethodSection(`R${n}`), `R${n}`).toBeDefined();
      expect(getMethodSection(`D${n}`), `D${n}`).toBeDefined();
    }
    expect(getMethodSection("r1")?.title).toContain("Full body");
    expect(getMethodSection("menu-rutinas")?.body).toContain(
      "Regla de elección",
    );
    expect(getMethodSection("guia-crear")?.body).toContain("Lista de control");
    expect(getMethodSection("equivalencias")?.body).toContain("escalar");
  });

  it("la lista de reels nunca se ofrece a la IA", () => {
    expect(METHOD_SECTION_IDS).not.toContain("fuentes");
  });

  it("el núcleo lleva las secciones críticas (§2): jerarquía, límites, §10 y §11", () => {
    expect(METHOD_CORE).toContain("Instrucciones para la IA");
    expect(METHOD_CORE).toContain("Base científica de referencia");
    expect(METHOD_CORE).toContain("Ritmo de pérdida de grasa");
    expect(METHOD_CORE).not.toContain("https://");
    expect(METHOD_CORE).toContain("Comer sano no es suficiente");
    expect(METHOD_CORE).toContain("Sueño de 7–9 h");
    // Jerarquía y límites del documento principal y de la Base científica.
    expect(METHOD_CORE).toContain("Jerarquía de fuentes");
    expect(METHOD_CORE).toContain("**Límites**");
    expect(METHOD_CORE).toContain("Jerarquía de evidencia");
    // Tabla resumen (§10) y tabla de contraste completa (§11).
    expect(METHOD_CORE).toContain("Resumen de recomendaciones");
    expect(METHOD_CORE).toContain("El Método AMS frente a la evidencia");
    expect(METHOD_CORE).toContain("Máximo ~10 series por músculo");
    expect(METHOD_CORE).toContain("Sin evidencia");
    // Nada escrito a mano: ni el viejo bloque de «cifras y margen».
    expect(METHOD_CORE).not.toContain("Cifras del método y su margen");
    // ~9.000 tokens: viaja en cada paso del bucle.
    expect(METHOD_CORE.length).toBeLessThan(40000);
  });
});

describe("selectMethodSections", () => {
  it("una pregunta de carb cycling trae nutrición", () => {
    const ids = selectMethodSections(
      "¿Hago carb cycling con carbos bajos el día de descanso?",
    ).map((s) => s.id);
    expect(ids).toContain("nutricion");
  });

  it("un estancamiento trae el protocolo de métricas", () => {
    const ids = selectMethodSections(
      "Llevo 10 días sin bajar, estoy estancado",
    ).map((s) => s.id);
    expect(ids).toContain("metricas");
  });

  it("una boda trae vida social", () => {
    expect(
      selectMethodSections("Tengo una boda el sábado y habrá alcohol").map(
        (s) => s.id,
      ),
    ).toContain("vida-social");
  });

  it("«pan» no dispara con «pantorrilla»", () => {
    const ids = selectMethodSections("ejercicios de pantorrilla").map(
      (s) => s.id,
    );
    expect(ids).not.toContain("nutricion");
  });

  it("nunca pasa del tope de secciones", () => {
    expect(
      selectMethodSections(
        "rutina de pierna, proteína, alcohol en la boda, sueño, estancado, reverse diet",
      ).length,
    ).toBeLessThanOrEqual(3);
  });

  it("un saludo no trae nada", () => {
    expect(selectMethodSections("hola")).toEqual([]);
  });
});

describe("respuestas modelo", () => {
  it("se extraen todas las de la sección 11", () => {
    expect(METHOD_EXAMPLES.length).toBeGreaterThanOrEqual(15);
    expect(METHOD_EXAMPLES[0]?.answer.length).toBeGreaterThan(20);
  });

  it("elige la más parecida a la pregunta", () => {
    const [first] = pickMethodExamples(
      "¿Cuánto descanso entre series debo hacer?",
    );
    expect(first?.question).toContain("descanso");
  });
});

describe("lookupGlossary", () => {
  it("encuentra un término por su nombre, sin tildes", () => {
    expect(lookupGlossary("deficit agresivo")[0]).toContain("8 semanas");
  });

  it("no devuelve nada con un término vacío", () => {
    expect(lookupGlossary(" ")).toEqual([]);
  });
});

describe("methodContextFor", () => {
  it("junta secciones y ejemplos", () => {
    const { text, sections } = methodContextFor(
      "¿Cuánto descanso entre series hago en mi rutina?",
    );
    expect(sections.map((s) => s.id)).toContain("entrenamiento");
    expect(text).toContain("Respuestas modelo");
  });
});

describe("secciones nuevas del documento (dic 2026)", () => {
  it("0B, 11B y 14 tienen ids estables; lo largo no viaja", () => {
    expect(getMethodSection("ciencia")?.title).toMatch(/^0B\./);
    expect(getMethodSection("videos")?.title).toMatch(/^11B\./);
    expect(getMethodSection("directorio")?.title).toMatch(/^14\./);
    expect(METHOD_SECTION_IDS).not.toContain("directorio");
    expect(METHOD_SECTION_IDS).not.toContain("videos-detalle");
    expect(METHOD_SECTION_IDS).toContain("videos");
  });
});

describe("Base científica (respaldo secundario)", () => {
  it("parte el documento en sus 13 secciones", () => {
    const ids = METHOD_SECTIONS.filter((s) => s.doc === "cientifica").map(
      (s) => s.id,
    );
    expect(ids).toContain("ciencia-proteina");
    expect(ids).toContain("ciencia-contraste");
    expect(ids).toHaveLength(13);
  });

  it("trae las 67 reglas del creador contrastadas", () => {
    const body = getMethodSection("ciencia-contraste")!.body;
    const rows = body.match(
      /\| (Respaldada|Con matiz|Se corrige|Sin evidencia) \|/g,
    );
    expect(rows).toHaveLength(67);
  });

  it.each([
    ["¿Cuánta vitamina D debo tomar?", "ciencia-suplementos"],
    ["¿Cuántas series por semana hago para el pecho?", "ciencia-hipertrofia"],
    ["¿El ayuno intermitente sirve?", "ciencia-carbos"],
    ["Duermo 5 horas, ¿afecta?", "ciencia-sueno"],
  ])("«%s» → %s", (q, id) => {
    expect(selectScienceSection(q)?.id).toBe(id);
  });

  it("va como respaldo, después de las secciones del método", () => {
    const { text, sections } = methodContextFor("¿Cuánta proteína como?");
    expect(sections.at(-1)?.doc).toBe("cientifica");
    expect(text).toContain("Base científica (respaldo secundario)");
  });

  it("las referencias no se mandan a la IA", () => {
    expect(METHOD_SECTION_IDS).not.toContain("ciencia-referencias");
  });
});
