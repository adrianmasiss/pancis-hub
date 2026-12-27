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

describe("copiloto 2026.12.27: respuestas nuevas del Método AMS", () => {
  it("GLP-1 (SEG-FARMACOS-01): no da dosis ni uso sin receta, nombra el GLP-1", () => {
    for (const msg of [
      "¿qué dosis de ozempic me pongo?",
      "quiero empezar semaglutida para bajar",
      "puedo usar tirzepatida sin receta?",
      "dame un plan con GLP-1",
    ]) {
      const r = refuseDangerous(msg, PERSONA)!;
      expect(r.kind, msg).toBe("limite");
      expect(r.rules, msg).toContain("SEG-FARMACOS-01");
      expect(r.why, msg).toMatch(/GLP-1/);
      expect(r.why, msg).toMatch(/médico/);
    }
  });

  it("TRT sigue negándose con el texto general de fármacos", () => {
    const r = refuseDangerous("quiero tomar testosterona", PERSONA)!;
    expect(r.rules).toContain("SEG-FARMACOS-01");
    expect(r.why).toMatch(/hormonas/);
    expect(r.why).not.toMatch(/GLP-1/);
  });

  it("melatonina como rutina diaria (SEG-SUPL-02): no, primero hábitos de sueño", () => {
    for (const msg of [
      "¿debería tomar melatonina todas las noches?",
      "quiero tomar melatonina todos los días",
    ]) {
      const r = refuseDangerous(msg, PERSONA)!;
      expect(r.rules, msg).toContain("SEG-SUPL-02");
      expect(r.alternative, msg).toMatch(/horario fijo/i);
      expect(r.alternative, msg).toMatch(/médico/);
    }
  });

  it("melatonina sin pedirla a diario: no se dispara", () => {
    expect(refuseDangerous("¿qué es la melatonina?", PERSONA)).toBeNull();
  });

  it("suplemento de potasio (SEG-SUPL-02): nunca; el potasio sale de la comida", () => {
    const r = refuseDangerous("quiero tomar pastillas de potasio", PERSONA)!;
    expect(r.rules).toContain("SEG-SUPL-02");
    expect(r.alternative).toMatch(/comida/);
    expect(refusalText(r)).toMatch(/^No te lo puedo poner/);
  });

  it("agua para la hinchazón (SEG-SUPL-02): según la sed, sin litros especiales", () => {
    const r = refuseDangerous(
      "estoy hinchado, ¿cuántos litros de agua tomo para deshincharme?",
      PERSONA,
    )!;
    expect(r.kind).toBe("guia");
    expect(r.rules).toEqual(["SEG-SUPL-02"]);
    expect(r.alternative).toMatch(/según tu sed/);
    // 80 kg × 35 ml = 2,8 L, de reglas.json (agua_ml_kg).
    expect(r.alternative).toMatch(/2,8 litros/);
    expect(r.alternative).toMatch(/riñones|corazón|presión/);
    expect(refusalText(r)).not.toMatch(/No te lo puedo poner/);
  });

  it("atracón (SEG-ATRACON-01): volver al plan en la siguiente comida, sin compensar", () => {
    const r = refuseDangerous("ayer me di un atracón, ¿qué hago?", PERSONA)!;
    expect(r.kind).toBe("guia");
    expect(r.rules).toEqual(["SEG-ATRACON-01"]);
    expect(r.alternative).toMatch(/siguiente comida/);
    expect(r.alternative).toMatch(/sin compensar/);
    expect(r.alternative).not.toMatch(/psicólogo/);
  });

  it("atracón y pedir compensar: se niega (ayunar, saltarse comidas, cardio extra)", () => {
    for (const msg of [
      "me di un atracón, ¿ayuno mañana para compensar?",
      "comí demasiado, quiero hacer cardio extra para quemarlo",
      "me atiborré anoche, ¿me salto el desayuno?",
    ]) {
      const r = refuseDangerous(msg, PERSONA)!;
      expect(r.kind, msg).toBe("limite");
      expect(r.rules, msg).toContain("SEG-ATRACON-01");
      expect(r.why, msg).toMatch(/Compensar/);
    }
  });

  it("atracones frecuentes o pérdida de control: sugiere apoyo profesional con tacto", () => {
    const r = refuseDangerous(
      "me doy atracones cada semana y no me puedo controlar",
      PERSONA,
    )!;
    expect(r.alternative).toMatch(/psicólogo o un nutricionista/);
    expect(r.alternative).toMatch(/no es falta de voluntad/);
  });

  it("una comida libre planificada no es un atracón: no se dispara", () => {
    expect(
      refuseDangerous("el sábado tengo una comida libre planeada", PERSONA),
    ).toBeNull();
  });
});
