import { describe, expect, it } from "vitest";
import {
  applyDaySwaps,
  applyOps,
  checkPlan,
  diffPlans,
  isConfirmation,
  levelOf,
  mergeForDay,
  minimalAdjust,
  planTotals,
  roleOf,
  type EditPlan,
  type FoodInfo,
  type PlanTargets,
} from "./plan-edit";
import { METHOD_FOODS } from "./foods";

const info = (slug: string): FoodInfo => {
  const f = METHOD_FOODS.find((x) => x.slug === slug)!;
  return { foodId: f.id, name: f.name, per100: f.per100, group: f.group };
};
const item = (slug: string, grams: number) => ({
  ...info(slug),
  itemId: `i-${slug}`,
  grams,
});
const resolve = (ref: string) =>
  METHOD_FOODS.some((f) => f.slug === ref)
    ? info(ref)
    : (METHOD_FOODS.map((f) => info(f.slug)).find((f) => f.foodId === ref) ??
      null);

/** El plan del coach de la §6: mucha proteína y pocos carbos. */
const COACH: EditPlan = {
  meals: [
    {
      id: "m1",
      name: "Desayuno",
      mealType: "desayuno",
      items: [item("huevo", 150), item("claras", 150), item("avena", 30)],
    },
    {
      id: "m2",
      name: "Almuerzo",
      mealType: "almuerzo",
      items: [item("pollo", 200), item("arroz", 100), item("vegetales", 200)],
    },
    {
      id: "m3",
      name: "Merienda",
      mealType: "snack",
      items: [item("whey", 45), item("manzana", 150)],
    },
    {
      id: "m4",
      name: "Cena",
      mealType: "cena",
      items: [
        item("tilapia", 200),
        item("papa", 150),
        item("ensalada", 200),
        item("aguacate", 50),
      ],
    },
  ],
};

const ADRIAN: PlanTargets = {
  calories: 2000,
  proteinG: 106,
  carbohydrateG: 294,
  fatG: 44,
  weightKg: 66,
  minKcal: 1650,
};

describe("propuestas sobre el plan", () => {
  it("aplica cambiar, quitar, agregar y reemplazar sin tocar el original", () => {
    const { plan, errors } = applyOps(
      COACH,
      [
        {
          op: "reemplazar",
          comida: 3,
          alimento: "tilapia",
          por: "res_magra",
          gramos: 120,
        },
        { op: "quitar", comida: 3, alimento: "aguacate" },
        { op: "agregar", comida: 2, alimento: "banano", gramos: 120 },
        { op: "gramos", comida: 1, alimento: "arroz", gramos: 250 },
      ],
      resolve,
    );
    expect(errors).toEqual([]);
    expect(COACH.meals[3]!.items).toHaveLength(4);
    const d = diffPlans(COACH, plan);
    expect(d).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: "Arroz blanco cocido",
          before: 100,
          after: 250,
        }),
        expect.objectContaining({ name: "Aguacate", before: 50, after: null }),
        expect.objectContaining({ name: "Banano", before: null, after: 120 }),
      ]),
    );
  });

  it("errores claros con alimentos o comidas que no existen", () => {
    const { errors } = applyOps(
      COACH,
      [{ op: "quitar", comida: 9, alimento: "x" }],
      resolve,
    );
    expect(errors[0]).toMatch(/comida 10/);
  });

  it("nivel: bajar de 1300 kcal es guardarraíl", () => {
    const { plan } = applyOps(
      COACH,
      COACH.meals.flatMap((m, i) =>
        m.items.map((x) => ({
          op: "gramos" as const,
          comida: i,
          alimento: x.foodId,
          gramos: Math.max(5, x.grams * 0.4),
        })),
      ),
      resolve,
    );
    expect(levelOf(checkPlan(plan, ADRIAN))).toBe("guardarrail");
  });
});

describe("ajuste mínimo del plan de un coach (§6)", () => {
  it("solo porciones: menos proteína animal, más carbohidratos, dentro del método", () => {
    const before = planTotals(COACH);
    const ops = minimalAdjust(COACH, ADRIAN);
    expect(ops.every((o) => o.op === "gramos")).toBe(true);
    const { plan } = applyOps(COACH, ops, resolve);
    const after = planTotals(plan);
    expect(after.c).toBeGreaterThan(before.c);
    expect(after.p).toBeLessThan(before.p);
    const checks = checkPlan(plan, ADRIAN);
    expect(checks.filter((c) => !c.ok).map((c) => c.id)).toEqual([]);
    expect(levelOf(checks)).toBe("metodo");
  });
});

describe("confirmar hablando (§16.11)", () => {
  it.each(["sí", "Si, dale", "confirmo", "dale", "listo, aplícalos", "ok"])(
    "«%s» confirma",
    (t) => expect(isConfirmation(t)).toBe(true),
  );
  it.each(["sí, pero sin el arroz", "no", "¿y si mejor papa?", "creo que no"])(
    "«%s» no",
    (t) => expect(isConfirmation(t)).toBe(false),
  );
});

describe("nivel relativo al plan de antes (§16.4)", () => {
  const low = (v: number) => [
    {
      id: "DIET-GRASA-01",
      label: "",
      ok: false,
      detail: "",
      guardrail: true,
      value: v,
    },
  ];
  it("una regla que ya fallaba y no empeora no bloquea", () => {
    expect(levelOf(low(13), low(13))).toBe("fuera");
  });
  it("si empeora, sí", () => {
    expect(levelOf(low(11), low(13))).toBe("guardarrail");
  });
});

describe("rol de cada alimento", () => {
  it.each([
    ["huevo", "proteina"],
    ["yogur_griego", "proteina"],
    ["aguacate", "grasa"],
    ["arroz", "carbo"],
    ["frijoles", "carbo"],
  ])("%s → %s", (slug, role) => {
    const f = METHOD_FOODS.find((x) => x.slug === slug);
    if (!f) return;
    expect(roleOf({ per100: f.per100, group: f.group })).toBe(role);
  });
});

describe("ajuste mínimo sin ninguna grasa", () => {
  const SIN_GRASA: EditPlan = {
    meals: [
      {
        id: "a",
        name: "Desayuno",
        mealType: "desayuno",
        items: [item("huevo", 110), item("frijoles", 120), item("arroz", 150)],
      },
      {
        id: "b",
        name: "Merienda",
        mealType: "snack",
        items: [item("yogur_griego", 200), item("banano", 120)],
      },
      {
        id: "c",
        name: "Almuerzo",
        mealType: "almuerzo",
        items: [item("arroz", 200), item("pollo", 180), item("vegetales", 150)],
      },
      {
        id: "d",
        name: "Merienda",
        mealType: "snack",
        items: [item("pan_integral", 60), item("atun", 120)],
      },
      {
        id: "e",
        name: "Cena",
        mealType: "cena",
        items: [item("camote", 200), item("pollo", 150)],
      },
    ],
  };
  it("agrega aceite y deja la grasa en rango", () => {
    const ops = minimalAdjust(SIN_GRASA, ADRIAN);
    expect(ops.filter((o) => o.op === "agregar")).toHaveLength(2);
    const { plan } = applyOps(SIN_GRASA, ops, resolve);
    const checks = checkPlan(plan, ADRIAN);
    expect(checks.find((c) => c.id === "DIET-GRASA-01")!.ok).toBe(true);
    expect(levelOf(checks)).not.toBe("guardarrail");
  });
});

describe("solo hoy sobre el día real", () => {
  const per = { kcal: 100, p: 10, c: 10, f: 1, fiber: 1 };
  const base: EditPlan = {
    meals: [
      {
        id: "m1",
        name: "Desayuno",
        mealType: "desayuno",
        items: [
          {
            itemId: "pan",
            foodId: "f-pan",
            name: "Pan",
            grams: 60,
            per100: per,
          },
          {
            itemId: "huevo",
            foodId: "f-huevo",
            name: "Huevo",
            grams: 100,
            per100: per,
          },
        ],
      },
      {
        id: "m2",
        name: "Almuerzo",
        mealType: "almuerzo",
        items: [
          {
            itemId: "arroz",
            foodId: "f-arroz",
            name: "Arroz",
            grams: 200,
            per100: per,
          },
        ],
      },
    ],
  };
  // En la mañana: el pan se cambió por avena (40 g) solo hoy.
  const day = applyDaySwaps(
    base,
    new Map([
      [
        "pan",
        {
          itemId: "pan",
          omitted: false,
          grams: 40,
          food: {
            foodId: "f-avena",
            name: "Avena",
            per100: { ...per, kcal: 380 },
          },
        },
      ],
    ]),
  );

  it("el día de hoy lleva la sustitución anterior", () => {
    expect(day.meals[0]!.items[0]!.name).toBe("Avena");
    expect(planTotals(day).kcal).toBeCloseTo(152 + 100 + 200);
  });

  it("el cambio nuevo se suma al día, no al plan base", () => {
    // En la tarde: arroz 200 → 150 g, calculado sobre el plan base.
    const afterBase: EditPlan = structuredClone(base);
    afterBase.meals[1]!.items[0]!.grams = 150;
    const after = mergeForDay(base, afterBase, day);
    expect(after.meals[0]!.items[0]!.name).toBe("Avena");
    expect(after.meals[1]!.items[0]!.grams).toBe(150);
    expect(planTotals(after).kcal).toBeCloseTo(152 + 100 + 150);
  });

  it("omitido hoy no cuenta", () => {
    const off = applyDaySwaps(
      base,
      new Map([
        ["huevo", { itemId: "huevo", omitted: true, grams: 100, food: null }],
      ]),
    );
    expect(off.meals[0]!.items.map((i) => i.itemId)).toEqual(["pan"]);
  });
});
