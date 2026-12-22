import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CLAIM_TOPICS } from "./claim-topics";
import {
  auditClaims,
  claimOf,
  cites,
  type ClaimRef,
  parseReferences,
  parseUnits,
} from "./claims";

/**
 * La biblioteca de evidencia: cada afirmación tiene fuente y la fuente es
 * del tema (y la población) de lo que afirma. Nació de King 2022, que
 * «respaldaba» texto de DIETFITS y de un metaanálisis de dietas cetogénicas.
 */
const DOC = readFileSync(
  join(process.cwd(), "docs/contexto/01-metodo-y-ia/cientifica.md"),
  "utf8",
);

const REFS = `
## 12. Referencias

### Balance energético y fases

- Peos JJ y cols. (2021). Continuous versus intermittent dieting: the ICECAP trial. Med Sci Sports Exerc.
- Campbell BI y cols. (2023). Intermittent diet breaks in resistance-trained females. J Hum Kinet.
- Bell L y cols. (2023). Integrating deloading into strength and physique sports (Delphi). Sports Med Open 9:87.

### Carbohidratos, fibra y horario de comidas

- Gardner CD y cols. (2018). Low-fat vs low-carbohydrate diet: DIETFITS randomized trial. JAMA 319:667.
- Vargas-Molina S y cols. (2022). Ketogenic diet in trained individuals. Nutrients.
- King A y cols. (2022). Carbohydrate before and during resistance exercise. Sports Med.
- Hall KD y cols. (2019). Ultra-processed diets cause excess calorie intake. Cell Metab 30:67.

### Suplementos, hormonas, hidratación y alcohol

- NIH Office of Dietary Supplements. Magnesium fact sheet.
`;

const doc = (filas: string, texto = "") => `## 3. Carbohidratos

### Fibra y calidad de los alimentos

${texto}

## 11. El Método AMS frente a la evidencia

### 11.1 Nutrición y fases

| Regla del creador | Veredicto | Qué aplicar | Fuente |
| --- | --- | --- | --- |
${filas}
${REFS}`;

const FILA_KING_ANTES =
  "| Carbohidratos altos todos los días; nada de low carb | Con matiz | Con calorías y proteína iguales, bajo en carbos y bajo en grasa pierden lo mismo; keto puede restar algo de masa magra (en parte agua). Carbos altos ayudan a rendir en sesiones largas | Gardner 2018 (DIETFITS); Vargas-Molina 2022; King 2022 |";

const FILA_KING_AHORA =
  "| Carbohidratos altos todos los días; nada de low carb | Con matiz | En adultos con sobrepeso, una dieta baja en grasa y una baja en carbohidratos dieron la misma pérdida de peso a 12 meses (Gardner 2018); en personas entrenadas, la dieta cetogénica no cambió la masa libre de grasa frente a la dieta de control (Vargas-Molina 2022); comer carbohidratos antes de entrenar aumenta el volumen de la sesión, sobre todo si dura más de 45 min o tras 8 h o más de ayuno (King 2022) | Gardner 2018 (DIETFITS); Vargas-Molina 2022; King 2022 |";

const kingDe = (md: string) => {
  const refs = parseReferences(md);
  const king = refs.find((r) => r.cita.startsWith("King A"))!;
  const fila = parseUnits(md).find((u) => u.tipo === "regla")!;
  return claimOf(king, fila, refs);
};

describe("Base científica: cada afirmación con su fuente", () => {
  const audit = auditClaims(DOC, CLAIM_TOPICS);

  it("toda fuente nombrada está en la biblioteca (§12)", () => {
    expect(audit.sinFuente).toEqual([]);
    expect(audit.filaSinFuente).toEqual([]);
  });

  it("las filas con varias fuentes dicen qué parte es de cuál", () => {
    expect(audit.sinPartes).toEqual([]);
    expect(audit.parteSinFuente).toEqual([]);
    expect(audit.fuenteSinParte).toEqual([]);
  });

  it("cada parte es del tema y de la población de su estudio", () => {
    expect(audit.sinTema).toEqual([]);
    expect(audit.otroTema).toEqual([]);
    expect(audit.otraPoblacion).toEqual([]);
  });

  it("lo que no tiene fuente verificada está marcado y contado", () => {
    // Subir este número es una decisión: hay que decírselo al usuario.
    // 13 → 10 (2026-12-20): la proteína en déficit (1,9–2,4 y 2,2–2,4 g/kg)
    // pasó a regla del coach por decisión del dueño. 10 → 2 (2026-12-20):
    // fuentes nuevas aprobadas; quedan ayunas a largo plazo y reverse diet.
    // 2 → 4 (2026-12-22): «el techo no está probado» dejó de colgar de
    // Trexler 2014, que solo respalda que la adaptación metabólica existe, y
    // el reverse diet dice «sin ensayos publicados» en el texto y la fuente.
    expect(audit.pendientes).toHaveLength(4);
  });

  it("cada estudio de la biblioteca tiene su tema revisado", () => {
    const claves = Object.keys(CLAIM_TOPICS);
    for (const r of parseReferences(DOC))
      expect(
        claves.filter((k) => r.cita.startsWith(k)),
        r.cita.slice(0, 50),
      ).toHaveLength(1);
  });
});

describe("la cita de King 2022", () => {
  it("antes respaldaba la fila entera, con texto de otros dos estudios", () => {
    const md = doc(FILA_KING_ANTES);
    expect(kingDe(md)).toContain("keto puede restar");
    const a = auditClaims(md, CLAIM_TOPICS);
    expect(a.sinPartes.map((x) => x.regla)).toEqual([
      "Carbohidratos altos todos los días; nada de low carb",
    ]);
    // Y la prueba de tema lo detecta parte por parte.
    expect(a.otroTema.some((x) => x.cita.startsWith("King A"))).toBe(true);
  });

  it("ahora solo respalda lo que estudió: comer carbohidratos antes de entrenar", () => {
    const md = doc(FILA_KING_AHORA);
    expect(kingDe(md)).toBe(
      "comer carbohidratos antes de entrenar aumenta el volumen de la sesión, sobre todo si dura más de 45 min o tras 8 h o más de ayuno (King 2022)",
    );
    const a = auditClaims(md, CLAIM_TOPICS);
    expect(a.sinPartes).toEqual([]);
    expect(a.otroTema).toEqual([]);
    expect(a.otraPoblacion).toEqual([]);
  });
});

describe("detecta fuentes de otro tema y sin fuente", () => {
  it("una fuente que no está en la biblioteca", () => {
    const md = doc(
      "| Fibra 15–20 g por 1000 kcal | Respaldada | Más fibra | Slavin 2008 |",
    );
    expect(auditClaims(md, CLAIM_TOPICS).sinFuente).toEqual([
      { donde: "Fibra 15–20 g por 1000 kcal", cita: "Slavin 2008" },
    ]);
  });

  it("un veredicto de evidencia sin ninguna fuente", () => {
    const md = doc("| Comer tarde engorda | Se corrige | No | — |");
    expect(auditClaims(md, CLAIM_TOPICS).filaSinFuente).toHaveLength(1);
  });

  it("una parte de otro tema", () => {
    const md = doc(
      "| Carb cycling | Con matiz | La creatina sube la fuerza (King 2022) | King 2022 |",
    );
    expect(auditClaims(md, CLAIM_TOPICS).otroTema).toEqual([
      expect.objectContaining({
        texto: "La creatina sube la fuerza (King 2022)",
      }),
    ]);
  });

  it("una población que la parte no dice", () => {
    const md = doc(
      "| Bajo en carbos | Con matiz | La keto no cambió la masa libre de grasa (Vargas-Molina 2022) | Vargas-Molina 2022 |",
    );
    expect(auditClaims(md, CLAIM_TOPICS).otraPoblacion).toHaveLength(1);
  });

  it("una parte con cifra y sin estudio en una fila citada en línea", () => {
    const md = doc(
      "| Diet breaks | Con matiz | Bajaron el hambre en entrenados (Peos 2021); sirven 2 semanas | Peos 2021 |",
    );
    expect(auditClaims(md, CLAIM_TOPICS).parteSinFuente).toEqual([
      { regla: "Diet breaks", texto: "sirven 2 semanas" },
    ]);
  });
});

describe("cómo se reconoce cada estudio", () => {
  const refs = parseReferences(doc(""));
  const ref = (inicio: string) => refs.find((r) => r.cita.startsWith(inicio))!;

  it("el apellido es una palabra entera: Campbell no es Bell", () => {
    expect(cites(ref("Bell L"), "Campbell 2023")).toBe(false);
    expect(cites(ref("Bell L"), "Bell 2023")).toBe(true);
    expect(cites(ref("Campbell BI"), "Campbell 2023")).toBe(true);
  });

  it("«un ensayo del NIH» es Hall 2019, no la ficha del magnesio", () => {
    const texto = "En un ensayo del NIH (Hall y cols., 2019), comieron más.";
    expect(cites(ref("NIH Office"), texto)).toBe(false);
    expect(cites(ref("Hall KD"), texto)).toBe(true);
    expect(cites(ref("NIH Office"), "NIH ODS (límite del IOM)")).toBe(true);
  });

  it("el año es el que sigue al apellido: «Schoenfeld 2014; Moro 2016»", () => {
    const s14 = {
      cita: "Schoenfeld BJ y cols. (2014). Fasted cardio.",
      autores: "Schoenfeld BJ y cols.",
      anio: 2014,
    } as ClaimRef;
    const s16 = {
      ...s14,
      cita: "Schoenfeld BJ y cols. (2016). Rest.",
      anio: 2016,
    };
    const fuente = "King 2022; Schoenfeld 2014; Moro 2016";
    expect(cites(s14, fuente)).toBe(true);
    expect(cites(s16, fuente)).toBe(false);
    expect(cites(s16, "3 min de descanso (Schoenfeld y cols., 2016)")).toBe(
      true,
    );
  });

  it("un párrafo con dos estudios da a cada uno su frase", () => {
    const md = doc(
      "",
      "- Con la dieta ultraprocesada se comió más (Hall y cols., 2019). Otra cosa sin cita. La keto no cambió la masa libre de grasa en entrenados (Vargas-Molina y cols., 2022).",
    );
    const r = parseReferences(md);
    const u = parseUnits(md).find((x) => x.tipo === "texto")!;
    expect(claimOf(ref("Hall KD"), u, r)).toBe(
      "Con la dieta ultraprocesada se comió más (Hall y cols., 2019).",
    );
  });
});
