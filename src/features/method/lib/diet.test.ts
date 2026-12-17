import { describe, expect, it } from "vitest";
import {
  DIET_TEMPLATES,
  adjustPortions,
  dietFromTemplate,
  excludedFoods,
  mealPrep,
  passes,
  pickDietTemplate,
  planFromTemplate,
  planMacros,
  validatePlan,
  type DietTargets,
} from "./diet";
import { FOOD_BY_SLUG } from "./foods";

/** Guía §13: Adrian, 2000 kcal, P106, G44, C294. */
const ADRIAN: DietTargets = {
  calories: 2000,
  proteinG: 106,
  fatG: 44,
  carbohydrateG: 294,
  weightKg: 66,
  mealsPerDay: 4,
};

/** Base §4: hombre de 80 kg, 2250 kcal, P128, G50. */
const BASE: DietTargets = {
  calories: 2250,
  proteinG: 128,
  fatG: 50,
  carbohydrateG: 310,
  weightKg: 80,
};

const failed = (checks: ReturnType<typeof validatePlan>) =>
  checks.filter((c) => !c.ok).map((c) => `${c.id}: ${c.detail}`);

describe("plantillas D#", () => {
  it("solo usan alimentos de la tabla del método", () => {
    for (const t of DIET_TEMPLATES)
      for (const m of t.meals)
        for (const [slug] of m.items) expect(FOOD_BY_SLUG.has(slug)).toBe(true);
  });

  it("los macros sumados se parecen a los de la tabla del método (±8 %)", () => {
    for (const t of DIET_TEMPLATES) {
      const kcal = planMacros(planFromTemplate(t)).kcal;
      expect(Math.abs(kcal - t.kcal) / t.kcal, t.id).toBeLessThan(0.08);
    }
  });
});

describe("ajuste de porciones", () => {
  it.each(DIET_TEMPLATES.map((t) => t.id))(
    "%s ajustada al caso Adrian pasa la lista de control",
    (id) => {
      const t = DIET_TEMPLATES.find((x) => x.id === id)!;
      const plan = dietFromTemplate(t, ADRIAN, new Set());
      expect(failed(validatePlan(plan, ADRIAN))).toEqual([]);
    },
  );

  it.each(DIET_TEMPLATES.map((t) => t.id))(
    "%s ajustada al ejemplo de la Base pasa la lista de control",
    (id) => {
      const t = DIET_TEMPLATES.find((x) => x.id === id)!;
      const plan = dietFromTemplate(t, BASE, new Set());
      expect(failed(validatePlan(plan, BASE))).toEqual([]);
    },
  );

  it("sube a 3300 kcal sin romper la lista", () => {
    const big = { ...BASE, calories: 3300, fatG: 73, carbohydrateG: 530 };
    const plan = adjustPortions(
      planFromTemplate(DIET_TEMPLATES.find((t) => t.id === "D11")!),
      big,
    );
    expect(failed(validatePlan(plan, big))).toEqual([]);
  });
});

describe("exclusiones", () => {
  it("cruza alergias y gustos con los alimentos", () => {
    const ex = excludedFoods(["lactosa", "no me gusta el atún"]);
    expect(ex.has("leche_descremada")).toBe(true);
    expect(ex.has("yogur_griego")).toBe(true);
    expect(ex.has("whey")).toBe(true);
    expect(ex.has("atun")).toBe(true);
    expect(ex.has("pollo")).toBe(false);
  });

  // Paso 9: «Restricción religiosa» sacaba la res porque contiene «res».
  it("compara palabras, no pedazos de palabra", () => {
    expect([...excludedFoods(["Restricción religiosa"])]).toEqual([]);
    expect([...excludedFoods(["Sin cerdo"])]).toEqual([]);
    expect([...excludedFoods(["Sin mariscos"])]).toEqual(["camarones"]);
    expect(excludedFoods(["no me gustan los huevos"]).has("huevo")).toBe(true);
    expect(excludedFoods(["camarón"]).has("camarones")).toBe(true);
    expect(excludedFoods(["mantequilla de maní"]).has("mani")).toBe(true);
    expect(excludedFoods(["carne roja"]).has("res_magra")).toBe(true);
    const gluten = excludedFoods(["Sin gluten"]);
    expect(gluten.has("pan_integral")).toBe(true);
    expect(gluten.has("arroz")).toBe(false);
  });

  it("vegetariano saca carnes y pescados", () => {
    const ex = excludedFoods(["vegetariano"]);
    expect(ex.has("pollo")).toBe(true);
    expect(ex.has("camarones")).toBe(true);
    expect(ex.has("huevo")).toBe(false);
  });

  it("D1 sin lácteos ni whey sigue pasando y no lleva nada excluido", () => {
    const ex = excludedFoods(["lactosa"]);
    const plan = dietFromTemplate(DIET_TEMPLATES[0]!, ADRIAN, ex);
    expect(failed(validatePlan(plan, ADRIAN, ex))).toEqual([]);
  });
});

describe("elegir plantilla", () => {
  it("decide por el contexto", () => {
    const base = { phase: "deficit_moderado" as const, calories: 2000 };
    expect(pickDietTemplate(base).template.id).toBe("D1");
    expect(pickDietTemplate({ ...base, vegetarian: true }).template.id).toBe(
      "D13",
    );
    expect(
      pickDietTemplate({ ...base, cooking: "meal_prep" }).template.id,
    ).toBe("D4");
    expect(pickDietTemplate({ ...base, budget: "bajo" }).template.id).toBe(
      "D15",
    );
    expect(
      pickDietTemplate({ ...base, trainingTime: "18:00" }).template.id,
    ).toBe("D7");
    expect(pickDietTemplate({ ...base, aggressive: true }).template.id).toBe(
      "D12",
    );
  });
});

describe("meal prep", () => {
  it("da cocido y crudo para 3 días", () => {
    const plan = planFromTemplate(DIET_TEMPLATES.find((t) => t.id === "D4")!);
    const pollo = mealPrep(plan).find((l) => l.name.startsWith("Pechuga"));
    expect(pollo?.cookedG).toBe(540);
    expect(pollo?.rawG).toBe(760);
  });
});

it("passes", () => expect(passes([])).toBe(true));

describe("§4.5 · tolerancias con las metas del motor del paso 4", () => {
  // calculateMethodTargets de Adrian: 2 000 kcal, 2,0 g/kg (132 g), 20 % de grasa.
  const PASO4: DietTargets = {
    calories: 2000,
    proteinG: 132,
    fatG: 44,
    carbohydrateG: 268,
    weightKg: 66,
    mealsPerDay: 4,
  };
  // Con la preferencia de grasa al 30 %.
  const GRASA30: DietTargets = { ...PASO4, fatG: 67, carbohydrateG: 217 };

  it.each(DIET_TEMPLATES.map((t) => t.id))(
    "%s cumple ±5 % kcal, ±10 g P y ±5 g G",
    (id) => {
      const t = DIET_TEMPLATES.find((x) => x.id === id)!;
      for (const targets of [PASO4, GRASA30]) {
        const plan = dietFromTemplate(t, targets, new Set());
        expect(
          failed(validatePlan(plan, targets)),
          `${id} grasa ${targets.fatG}`,
        ).toEqual([]);
      }
    },
  );

  it("una comida con 0,25 g/kg: a 120 kg el mínimo por comida es 30 g", () => {
    const heavy = { ...PASO4, weightKg: 120, proteinG: 240 };
    const checks = validatePlan(
      dietFromTemplate(DIET_TEMPLATES[0]!, heavy, new Set()),
      heavy,
    );
    expect(checks.find((c) => c.id === "DIET-COMIDAS-01")?.detail).toMatch(
      /al menos 30 g/,
    );
  });
});
