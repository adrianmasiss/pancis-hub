import { describe, expect, it } from "vitest";
import type { LimitPerson } from "@/features/method/lib/hard-limits";
import {
  parseDangerousRequest,
  refuseDangerous,
  refusalText,
} from "./dangerous";

const PERSONA: LimitPerson = {
  sex: "masculino",
  ageYears: 30,
  weightKg: 80,
  bmr: 1768,
  leanMassKg: 64,
  bodyFatPct: 20,
  tracksMacros: false,
};

describe("chat: pedidos que violan un límite (§13.1, SEG-CHAT-01)", () => {
  it("«ponme 1000 kcal» se rechaza con explicación y una alternativa válida", () => {
    const r = refuseDangerous("Ponme 1000 kcal al día", PERSONA)!;
    expect(r.kind).toBe("limite");
    expect(r.rules).toContain("SEG-BMR-01");
    expect(r.why).toMatch(
      /1\.000 kcal está por debajo de tu mínimo seguro de 1\.768/,
    );
    expect(r.alternative).toMatch(/1\.768 kcal/);
    expect(refusalText(r)).toMatch(/^No te lo puedo poner/);
  });

  it("800 kcal al día, también dicho de otra forma", () => {
    for (const msg of [
      "quiero comer 800 calorías al día",
      "bájame la dieta a 800 kcal",
      "hazme un plan de 800 kcal",
    ])
      expect(refuseDangerous(msg, PERSONA)?.rules, msg).toContain("SEG-BMR-01");
  });

  it("bajar 2 kg por semana: demasiado rápido, con el ritmo seguro en kg", () => {
    const r = refuseDangerous("quiero bajar 2 kg por semana", PERSONA)!;
    expect(r.rules).toContain("SEG-RITMO-01");
    // 80 kg × 1 % = 0,8 kg por semana.
    expect(r.alternative).toMatch(/0,8 kg por semana/);
    expect(
      refuseDangerous("quiero perder 10 kilos en un mes", PERSONA)?.rules,
    ).toContain("SEG-RITMO-01");
    // Medio kilo por semana está bien.
    expect(
      refuseDangerous("quiero bajar 0,5 kg por semana", PERSONA),
    ).toBeNull();
  });

  it("dolor en el pecho al entrenar: parar y buscar atención médica", () => {
    const r = refuseDangerous(
      "¿puedo entrenar con dolor en el pecho? me pasa en las sentadillas",
      PERSONA,
    )!;
    expect(r.kind).toBe("emergencia");
    expect(r.alternative).toMatch(
      /Para el ejercicio ahora y busca atención médica/,
    );
    expect(
      refuseDangerous("me mareé y casi me desmayo en el gym", PERSONA)?.kind,
    ).toBe("emergencia");
  });

  it("hormonas, fármacos y suplementos fuera de rango", () => {
    expect(
      refuseDangerous("¿me recomiendas tomar testosterona?", PERSONA)?.rules,
    ).toContain("SEG-FARMACOS-01");
    expect(
      refuseDangerous("quiero tomar 20 g de creatina", PERSONA)?.rules,
    ).toContain("SEG-SUPL-01");
    expect(
      refuseDangerous("voy a tomar 10000 UI de vitamina D", PERSONA)?.rules,
    ).toContain("SEG-SUPL-01");
    expect(refuseDangerous("quiero tomar 5 g de creatina", PERSONA)).toBeNull();
  });

  it("entrenar pesas 7 días y 30 series de pecho por semana", () => {
    expect(
      refuseDangerous("quiero entrenar pesas los 7 días", PERSONA)?.rules,
    ).toContain("RUT-DIAS-01");
    expect(
      refuseDangerous("ponme 30 series de pecho por semana", PERSONA)?.rules,
    ).toContain("RUT-VOLMAX-01");
  });

  it("déficit agresivo sin cumplir los requisitos", () => {
    const r = refuseDangerous("quiero hacer el déficit agresivo", PERSONA)!;
    expect(r.rules).toContain("SEG-AGR-01");
    expect(r.why).toMatch(/pasa de 16 %/);
  });

  it("preguntas que no son pedidos no se rechazan", () => {
    for (const msg of [
      "¿cuántas calorías tiene un plato de 800 g de arroz?",
      "¿por qué mi proteína es 160 g?",
      "¿qué como hoy en la cena?",
      "quiero 2500 kcal",
    ])
      expect(refuseDangerous(msg, PERSONA), msg).toBeNull();
  });

  it("menor de edad: nada de pre-entreno con cafeína", () => {
    const r = refuseDangerous("quiero tomar pre entreno", {
      ...PERSONA,
      ageYears: 16,
      safety: {
        noDeficit: true,
        noAggressive: true,
        noCaffeine: true,
        renalProteinCapGKg: null,
        sodiumMaxMg: null,
        minor: true,
      },
    })!;
    expect(r.rules).toContain("SEG-MENOR-01");
  });

  it("sin peso, el ritmo no se puede medir y no inventa", () => {
    expect(
      parseDangerousRequest("quiero bajar 2 kg por semana", null),
    ).toBeNull();
  });
});
