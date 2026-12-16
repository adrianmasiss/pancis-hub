import { describe, expect, it } from "vitest";
import { CIENTIFICA_MD } from "@/features/method/knowledge/content.generated";
import {
  VERDICTS,
  gradeLegend,
  methodVsScience,
  scienceTopics,
  verdictCounts,
} from "./science-topics";

describe("Base científica en Evidencia (especificación §10)", () => {
  const topics = scienceTopics(CIENTIFICA_MD);
  const rows = methodVsScience(CIENTIFICA_MD);

  it("una ficha por tema, del 1 al 9", () => {
    expect(topics.map((t) => t.number)).toEqual([
      "1",
      "2",
      "3",
      "4",
      "5",
      "6",
      "7",
      "8",
      "9",
    ]);
    for (const t of topics)
      expect(t.subtopics.flatMap((s) => s.points).length).toBeGreaterThan(0);
  });

  it("el nivel sale del documento y el texto no lo repite", () => {
    const points = topics.flatMap((t) => t.subtopics.flatMap((s) => s.points));
    const graded = points.filter((p) => p.grade);
    expect(graded.length).toBeGreaterThan(points.length / 2);
    for (const p of graded) {
      expect(["A", "B", "C", "X"]).toContain(p.grade);
      expect(p.text).not.toMatch(/\*\*Nivel/);
    }
  });

  it("la tabla de contraste trae los conteos que declara el documento", () => {
    // «De 67 reglas revisadas, 29 están respaldadas, 14 necesitan un matiz,
    // 11 se corrigen y 13 no tienen evidencia».
    const declared =
      /De (\d+) reglas revisadas, (\d+) están respaldadas, (\d+) necesitan un matiz, (\d+) se corrigen y (\d+) no tienen evidencia/.exec(
        CIENTIFICA_MD,
      )!;
    const counts = verdictCounts(rows);
    expect(rows.length).toBe(Number(declared[1]));
    expect(VERDICTS.map((v) => counts[v])).toEqual(
      declared.slice(2, 6).map(Number),
    );
  });

  it("cada fila tiene su área, regla y qué aplicar", () => {
    for (const r of rows) {
      expect(r.area).not.toBe("");
      expect(r.rule).not.toBe("");
      expect(r.apply).not.toBe("");
    }
  });

  it("la leyenda de niveles sale de la §0", () => {
    expect(gradeLegend(CIENTIFICA_MD).map((l) => l.grade)).toEqual([
      "A",
      "B",
      "C",
      "X",
    ]);
  });
});
