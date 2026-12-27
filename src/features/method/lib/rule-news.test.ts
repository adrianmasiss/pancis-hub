import { describe, expect, it } from "vitest";
import reglas from "../reglas.json";
import { coachLinkLabel, latestRuleDate, methodNews, ruleOrigin } from "./rule-news";

describe("novedades del método (Evidencia y Método)", () => {
  const news = methodNews();
  const byId = new Map(news.map((n) => [n.id, n]));

  it("la última versión es la de reglas.json", () => {
    expect(latestRuleDate()).toBe("2026-12-27");
    expect(reglas.version).toBe("2026.12.27");
  });

  it("lista lo nuevo y lo cambiado, con nombre, nivel y enlace del coach", () => {
    for (const id of [
      "proteina_deficit_g_kg",
      "viaje",
      "pausa_dieta_semanas_max",
      "NUT-PROT-01",
      "SEG-FARMACOS-01",
      "SEG-SUPL-02",
      "SEG-ATRACON-01",
      "AJ-PAUSA-02",
      "AJ-PAUSA-03",
      "VIAJE-01",
    ])
      expect(byId.has(id), id).toBe(true);
    for (const n of news) {
      expect(n.name, n.id).not.toBe("");
      expect(n.level, n.id).toMatch(/^[A-DX]$/);
    }
    expect(byId.get("VIAJE-01")!.coach.length).toBeGreaterThan(0);
  });

  it("proteína en déficit: antes 2 → ahora 1,8, con Morton 2018", () => {
    const p = byId.get("proteina_deficit_g_kg")!;
    expect(p).toMatchObject({ change: "cambia", before: 2, after: 1.8 });
    expect(p.science.map((s) => s.url).join(" ")).toContain("28698222");
  });

  it("nunca una escala 1–10 como evidencia", () => {
    const text = JSON.stringify(news);
    expect(text).not.toMatch(/escala|\b\d+\s*\/\s*10\b/i);
  });

  it("origen por clave del registro y rótulo del enlace", () => {
    expect(ruleOrigin("viaje").coach.length).toBeGreaterThan(0);
    expect(ruleOrigin("ams.viaje")).toEqual(ruleOrigin("viaje"));
    expect(ruleOrigin("clave_que_no_existe")).toEqual({ coach: [], science: [] });
    expect(
      coachLinkLabel({
        url: "https://www.instagram.com/reel/DhInbVdRqG3/",
        fecha: "2026-12-19",
      }),
    ).toBe("Reel del coach del 19 dic 2026");
  });
});
