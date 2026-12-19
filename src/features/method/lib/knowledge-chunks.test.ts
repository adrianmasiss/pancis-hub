import { describe, expect, it } from "vitest";
import {
  BASE_MD,
  CIENTIFICA_MD,
  KB_DOCS_HASH,
  PLANTILLAS_MD,
} from "../knowledge/content.generated";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  CRITICAL_SECTIONS,
  MAX_WORDS,
  chunkDocuments,
  citedInCatalog,
  citedPassages,
  docsHash,
  formatChunk,
  pairMethodAndEvidence,
  searchChunksLocal,
} from "./knowledge-chunks";

const reglasText = readFileSync(
  join(process.cwd(), "src/features/method/reglas.json"),
  "utf8",
);

const chunks = chunkDocuments({
  base: BASE_MD,
  plantillas: PLANTILLAS_MD,
  cientifica: CIENTIFICA_MD,
});

describe("base de conocimiento: fragmentos (especificación §2)", () => {
  it("parte los tres documentos con claves únicas", () => {
    const docs = new Set(chunks.map((c) => c.doc));
    expect([...docs].sort()).toEqual(["base", "cientifica", "plantillas"]);
    const keys = chunks.map((c) => c.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("cada fragmento lleva tema, tipo y documento", () => {
    for (const c of chunks) {
      expect(c.topics.length).toBeGreaterThan(0);
      expect(c.kind).toBeTruthy();
      expect(c.content.trim()).not.toBe("");
    }
  });

  it("las secciones críticas existen, están marcadas y van enteras", () => {
    const critical = chunks.filter((c) => c.critical);
    const ids = new Set(critical.map((c) => c.sectionId));
    for (const id of CRITICAL_SECTIONS) expect(ids.has(id)).toBe(true);
    // Enteras: un fragmento por sección crítica.
    expect(critical.length).toBe(CRITICAL_SECTIONS.size);
    // La tabla de contraste completa, con los cuatro veredictos.
    const contraste = critical.find(
      (c) => c.sectionId === "ciencia-contraste",
    )!;
    for (const v of ["Respaldada", "Con matiz", "Se corrige", "Sin evidencia"])
      expect(contraste.content).toContain(v);
  });

  it("los demás fragmentos no pasan del tope de palabras (salvo una tabla indivisible)", () => {
    const largos = chunks.filter(
      (c) => !c.critical && c.words > MAX_WORDS && !c.content.includes("|"),
    );
    expect(largos).toEqual([]);
  });

  it("nunca indexa la lista de reels ni las referencias sueltas", () => {
    const ids = new Set(chunks.map((c) => c.sectionId));
    expect(ids.has("fuentes")).toBe(false);
    expect(ids.has("ciencia-referencias")).toBe(false);
  });

  it("el texto para el prompt no trae enlaces", () => {
    for (const c of chunks) expect(formatChunk(c)).not.toMatch(/\]\(https?:/);
  });

  it("la huella del código es la de los documentos de hoy (npm run metodo al día)", () => {
    expect(docsHash(BASE_MD, PLANTILLAS_MD, CIENTIFICA_MD, reglasText)).toBe(
      KB_DOCS_HASH,
    );
  });
});

describe("búsqueda del RAG (respaldo en memoria, mismo criterio que PostgreSQL)", () => {
  it("una pregunta de proteína en déficit trae proteína", () => {
    const hits = searchChunksLocal(chunks, "¿Cuánta proteína como en déficit?");
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.slice(0, 3).some((h) => /prote/i.test(h.chunk.content))).toBe(
      true,
    );
  });

  it("no devuelve secciones críticas (esas van siempre en el núcleo)", () => {
    const hits = searchChunksLocal(chunks, "jerarquía de evidencia veredicto", {
      limit: 20,
    });
    expect(hits.every((h) => !h.chunk.critical)).toBe(true);
  });

  it("filtra por tema", () => {
    const hits = searchChunksLocal(chunks, "series descanso", {
      topics: ["entrenamiento"],
      limit: 10,
    });
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.every((h) => h.chunk.topics.includes("entrenamiento"))).toBe(
      true,
    );
  });

  it("una pregunta sin nada que ver con el método no trae nada", () => {
    expect(searchChunksLocal(chunks, "xilófono zepelín")).toEqual([]);
  });

  it("acompaña la regla del método con evidencia del mismo tema", () => {
    const hits = searchChunksLocal(chunks, "creatina cuánta tomar");
    const paired = pairMethodAndEvidence(hits, chunks, "creatina cuánta tomar");
    expect(paired.some((c) => c.doc === "cientifica")).toBe(true);
    expect(paired.some((c) => c.doc !== "cientifica")).toBe(true);
  });
});

describe("citas solo del catálogo (especificación §2)", () => {
  const catalog = [
    {
      title: "Dietary protein supplementation and resistance training",
      authors: "Morton RW, Murphy KT",
      year: 2018,
      doi: "10.1136/bjsports-2017-097608",
      pmid: "28698222",
    },
  ];

  it("enlaza un estudio citado que está en el catálogo", () => {
    const found = citedInCatalog(
      "Por encima de 1,6 g/kg no hubo más ganancia (Morton y cols., 2018).",
      catalog,
    );
    expect(found.map((f) => f.pmid)).toEqual(["28698222"]);
  });

  it("ignora un estudio que el catálogo no tiene", () => {
    expect(
      citedInCatalog("Según Inventado y cols. (2021), sí funciona.", catalog),
    ).toEqual([]);
  });

  it("no confunde el mismo autor con otro año", () => {
    expect(citedInCatalog("Morton y cols. (2016) vieron…", catalog)).toEqual(
      [],
    );
  });
});

describe("cada estudio respalda solo su parte (dic 2026)", () => {
  const entry = (authors: string, year: number, title: string) => ({
    title,
    authors,
    year,
    doi: null,
    pmid: null,
  });
  const king = entry("King A, Helms E", 2022, "Carbohydrate feeding");
  const gardner = entry("Gardner CD", 2018, "DIETFITS");
  const vargas = entry("Vargas-Molina S", 2022, "Ketogenic diet");
  const bell = entry("Bell L", 2023, "Deloading Delphi");
  const campbell = entry("Campbell BI", 2023, "Diet breaks in females");
  const catalog = [king, gardner, vargas, bell, campbell];
  const por2 = (text: string) =>
    Object.fromEntries(
      citedPassages(text, catalog, { doc: "base" }).map((f) => [
        f.entry.title,
        f.passage,
      ]),
    );
  const por = (text: string) =>
    Object.fromEntries(
      citedPassages(text, catalog).map((f) => [f.entry.title, f.passage]),
    );

  it("King 2022 ya no respalda lo de DIETFITS ni lo de la dieta cetogénica", () => {
    const fila = CIENTIFICA_MD.split("\n").find((l) =>
      l.startsWith("| Carbohidratos altos todos los días"),
    )!;
    const found = por(fila);
    expect(found["Carbohydrate feeding"]).toBe(
      "comer carbohidratos antes de entrenar aumenta el volumen de la sesión, sobre todo si dura más de 45 min o tras 8 h o más de ayuno (King 2022)",
    );
    expect(found["Carbohydrate feeding"]).not.toMatch(/keto|cetog|grasa/i);
    expect(found["DIETFITS"]).toMatch(/^En adultos con sobrepeso/);
    expect(found["Ketogenic diet"]).toMatch(/cetogénica/);
  });

  it("una fila con varias fuentes y sin citas en línea no se le atribuye a nadie", () => {
    const fila =
      "| Carbos | Con matiz | Con calorías iguales pierden lo mismo; carbos altos ayudan a rendir | Gardner 2018; King 2022 |";
    expect(citedPassages(fila, catalog)).toEqual([]);
  });

  it("una fila con una sola fuente le da todo «Qué aplicar»", () => {
    const fila =
      "| Descargas | Con matiz | Reducir volumen si el rendimiento baja | Bell 2023 |";
    expect(por(fila)).toEqual({
      "Deloading Delphi": "Reducir volumen si el rendimiento baja",
    });
  });

  it("en un párrafo, cada estudio se queda con su frase", () => {
    const found = por(
      "- La dieta baja en grasa y la baja en carbohidratos dieron lo mismo (Gardner y cols., 2018). La cetogénica no cambió la masa libre de grasa en entrenados (Vargas-Molina y cols., 2022). **Nivel A.**",
    );
    expect(found["DIETFITS"]).toBe(
      "La dieta baja en grasa y la baja en carbohidratos dieron lo mismo (Gardner y cols., 2018).",
    );
    expect(found["Ketogenic diet"]).toBe(
      "La cetogénica no cambió la masa libre de grasa en entrenados (Vargas-Molina y cols., 2022).",
    );
  });

  it("en el método: lo que encontró el estudio, no lo que dijo el video", () => {
    const fila =
      "| [Entrenar en ayunas](https://youtu.be/x) | [King et al. 2022, Sports Med](https://pubmed.ncbi.nlm.nih.gov/35809162/) | Comer carbohidratos antes permite hacer más volumen en sesiones largas. | Parcial |";
    expect(citedPassages(fila, catalog, { doc: "base" })).toEqual([
      {
        entry: king,
        passage:
          "Comer carbohidratos antes permite hacer más volumen en sesiones largas.",
      },
    ]);
  });

  it("en el método: una nota de evidencia da solo su parte", () => {
    const linea =
      "- **Comida pre entreno**: 20–30 g de proteína y fruta. (Parcial: comer antes ayuda a rendir en sesiones largas (King 2022); no está probado que entrenar en ayunas reduzca el músculo.)";
    expect(por2(linea)).toEqual({
      "Carbohydrate feeding":
        "Parcial: comer antes ayuda a rendir en sesiones largas (King 2022)",
    });
  });

  it("una fila del método con dos fuentes y sin citas en línea no se atribuye", () => {
    const fila =
      "| Low carb | Con keto hubo menos masa magra | Parcial | [Vargas-Molina et al. 2022](https://x) · [Nutrients 2024](https://y) |";
    expect(citedPassages(fila, catalog, { doc: "base" })).toEqual([]);
  });

  it("mismo autor y año: el tema decide, y si no puede, no cita", () => {
    const freq = entry("Schoenfeld BJ", 2016, "Resistance training frequency");
    const rest = entry("Schoenfeld BJ", 2016, "Longer interset rest periods");
    const cat = [freq, rest];
    expect(
      citedPassages(
        "- 3 min de descanso superó a 1 min (Schoenfeld 2016).",
        cat,
      ).map((f) => f.entry),
    ).toEqual([rest]);
    expect(
      citedPassages("- Lo dijo Schoenfeld 2016.", cat).map((f) => f.entry),
    ).toEqual([]);
  });

  it("Campbell no es Bell", () => {
    expect(citedInCatalog("(Campbell 2023)", catalog)).toEqual([campbell]);
  });
});
