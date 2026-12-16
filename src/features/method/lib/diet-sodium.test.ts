import { describe, expect, it } from "vitest";
import sodio from "../sodio-alimentos.json";
import reglas from "../reglas.json";
import {
  DIET_TEMPLATES,
  dietFromTemplate,
  limitSodium,
  planFromTemplate,
  planSodium,
  validatePlan,
  type DietPlan,
  type DietTargets,
} from "./diet";
import { METHOD_FOODS, foodSodium } from "./foods";

const TOPE = reglas.valores.sodio_max_mg_dia_hipertension;

const BASE: DietTargets = {
  calories: 2250,
  proteinG: 128,
  fatG: 50,
  carbohydrateG: 310,
  weightKg: 80,
};

describe("sodio de los alimentos del método (USDA FoodData Central)", () => {
  it("cada alimento del método tiene una decisión: valor de USDA o «sin dato» con motivo", () => {
    const bySlug = new Map(sodio.alimentos.map((a) => [a.slug, a]));
    for (const f of METHOD_FOODS) {
      const a = bySlug.get(f.slug);
      expect(a, f.slug).toBeDefined();
      if (a!.sodioMg100g === null) {
        expect("motivo" in a! && a!.motivo, f.slug).toBeTruthy();
      } else {
        // Un valor siempre viene de un registro de FoodData Central.
        expect("fdcId" in a! && typeof a!.fdcId, f.slug).toBe("number");
        expect(a!.sodioMg100g).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("sin dato no se cuenta como 0: queda listado y el total es aproximado", () => {
    // La whey cambia por marca: USDA no la trae.
    expect(foodSodium("whey").mgPer100g).toBeNull();
    const plan: DietPlan = {
      meals: [
        {
          name: "Desayuno",
          moment: "desayuno",
          items: [
            { slug: "pollo", grams: 100 },
            { slug: "whey", grams: 30 },
          ],
        },
      ],
    };
    const s = planSodium(plan);
    expect(s.missing).toEqual(["whey"]);
    expect(s.mg).toBe(foodSodium("pollo").mgPer100g);
  });

  it("frutos rojos y ensalada usan un equivalente de USDA, con su fdcId", () => {
    for (const slug of ["berries", "ensalada"]) {
      const s = foodSodium(slug);
      expect(s.mgPer100g, slug).not.toBeNull();
      expect(s.fdcId, slug).not.toBeNull();
    }
  });

  it("la etiqueta que registró la persona manda sobre «sin dato»", () => {
    const plan: DietPlan = {
      meals: [
        {
          name: "Desayuno",
          moment: "desayuno",
          items: [{ slug: "whey", grams: 30 }],
        },
      ],
    };
    const t = { sodiumLabels: { whey: { mgPer100g: 500, label: "Mi whey" } } };
    expect(planSodium(plan, t)).toEqual({ mg: 150, missing: [] });
    const check = validatePlan(
      plan,
      { ...BASE, sodiumMaxMg: TOPE, ...t },
      new Set(),
    ).find((c) => c.id === "DIET-SODIO-01");
    expect(check?.detail).toContain("de tu etiqueta");
    expect(check?.detail).toContain("No incluye la sal de cocina");
  });
});

describe("tope de sodio con presión alta (SEG-HTA-01)", () => {
  it("sin tope no hay chequeo de sodio", () => {
    const plan = dietFromTemplate(DIET_TEMPLATES[0]!, BASE, new Set());
    expect(
      validatePlan(plan, BASE, new Set()).some((c) => c.id === "DIET-SODIO-01"),
    ).toBe(false);
  });

  it("con el tope de reglas.json, toda plantilla generada lo respeta", () => {
    const t = { ...BASE, sodiumMaxMg: TOPE };
    for (const tpl of DIET_TEMPLATES) {
      const plan = dietFromTemplate(tpl, t, new Set());
      const check = validatePlan(plan, t, new Set()).find(
        (c) => c.id === "DIET-SODIO-01",
      );
      expect(check?.ok, `${tpl.id}: ${check?.detail}`).toBe(true);
      expect(planSodium(plan).mg).toBeLessThanOrEqual(TOPE);
    }
  });

  it("si el plan se pasa, cambia lo más salado por un equivalente con menos sodio", () => {
    // Cottage y queso (400–870 mg/100 g) con pan: se pasa de un tope bajo.
    const salty: DietPlan = {
      meals: [
        {
          name: "Desayuno",
          moment: "desayuno",
          items: [
            { slug: "cottage", grams: 300 },
            { slug: "pan_integral", grams: 120 },
          ],
        },
        {
          name: "Almuerzo",
          moment: "almuerzo",
          items: [
            { slug: "queso_bajo", grams: 150 },
            { slug: "arroz", grams: 200 },
          ],
        },
      ],
    };
    const tope = 900;
    const before = planSodium(salty).mg;
    expect(before).toBeGreaterThan(tope);
    const after = limitSodium(salty, { ...BASE, sodiumMaxMg: tope });
    expect(planSodium(after).mg).toBeLessThan(before);
    const slugs = after.meals.flatMap((m) => m.items.map((i) => i.slug));
    expect(slugs).not.toContain("queso_bajo");
  });

  it("nunca elige un sustituto sin dato de sodio", () => {
    const plan = limitSodium(planFromTemplate(DIET_TEMPLATES[0]!), {
      ...BASE,
      sodiumMaxMg: 1,
    });
    const before = new Set(
      planFromTemplate(DIET_TEMPLATES[0]!).meals.flatMap((m) =>
        m.items.map((i) => i.slug),
      ),
    );
    for (const it of plan.meals.flatMap((m) => m.items))
      if (!before.has(it.slug))
        expect(foodSodium(it.slug).mgPer100g, it.slug).not.toBeNull();
  });
});
