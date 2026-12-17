/**
 * Editar un plan de comida con propuestas (Guía §16): los cambios son datos
 * (operaciones), el código los aplica sobre una copia, calcula antes y
 * después, valida y decide el nivel (§16.4). Sirve para cualquier dieta
 * guardada —generada, importada de un coach o hecha a mano—, con los
 * alimentos del catálogo y sus macros por 100 g.
 */
import { z } from "zod";
import {
  personFloorKcal,
  proteinCapG,
  validateHardLimits,
  type LimitPerson,
} from "./hard-limits";
import reglas from "../reglas.json";
import { METHOD_FOODS } from "./foods";

const V = reglas.valores;

export type Per100 = {
  kcal: number;
  p: number;
  c: number;
  f: number;
  fiber: number;
};

export type EditItem = {
  /** Id de la fila en diet_template_items (null si es nuevo). */
  itemId: string | null;
  foodId: string;
  name: string;
  grams: number;
  per100: Per100;
  group?: string | null;
};

export type EditMeal = {
  id: string | null;
  name: string;
  mealType: string;
  items: EditItem[];
};

export type EditPlan = { meals: EditMeal[] };

export type PlanTargets = {
  calories: number;
  proteinG: number;
  carbohydrateG: number;
  fatG: number;
  weightKg: number;
  /**
   * Piso de seguridad (SEG-BMR-01): basal o 1 500/1 200 kcal, lo que sea
   * mayor. Sin dato, el más alto de `piso_kcal` (lo prudente).
   */
  minKcal?: number;
  /**
   * La persona para el validador único (§9.1): piso, tope de proteína,
   * disponibilidad energética y banderas. Sin ella, solo `minKcal`.
   */
  limits?: LimitPerson;
  /** Datos de la disponibilidad energética guardados con el objetivo. */
  energy?: { exerciseKcalPerDay: number; fatFreeMassKg: number } | null;
  /** Mantenimiento (para el «sin déficit» de la §9.2). */
  maintenanceKcal?: number | null;
};

/** Una operación sobre el plan. `comida` es el índice (0…). */
export const opSchema = z.discriminatedUnion("op", [
  z.object({
    op: z.literal("gramos"),
    comida: z.number().int().min(0),
    alimento: z.string(),
    gramos: z.number().min(1).max(2000),
  }),
  z.object({
    op: z.literal("quitar"),
    comida: z.number().int().min(0),
    alimento: z.string(),
  }),
  z.object({
    op: z.literal("agregar"),
    comida: z.number().int().min(0),
    alimento: z.string(),
    gramos: z.number().min(1).max(2000),
  }),
  z.object({
    op: z.literal("reemplazar"),
    comida: z.number().int().min(0),
    alimento: z.string(),
    por: z.string(),
    gramos: z.number().min(1).max(2000),
  }),
]);
export type PlanOp = z.infer<typeof opSchema>;

export type FoodInfo = {
  foodId: string;
  name: string;
  per100: Per100;
  group?: string | null;
};

const ZERO: Per100 = { kcal: 0, p: 0, c: 0, f: 0, fiber: 0 };

export function itemTotals(it: { grams: number; per100: Per100 }): Per100 {
  const k = it.grams / 100;
  return {
    kcal: it.per100.kcal * k,
    p: it.per100.p * k,
    c: it.per100.c * k,
    f: it.per100.f * k,
    fiber: it.per100.fiber * k,
  };
}

const add = (a: Per100, b: Per100): Per100 => ({
  kcal: a.kcal + b.kcal,
  p: a.p + b.p,
  c: a.c + b.c,
  f: a.f + b.f,
  fiber: a.fiber + b.fiber,
});

export const mealTotals = (m: EditMeal) =>
  m.items.map(itemTotals).reduce(add, ZERO);
export const planTotals = (p: EditPlan) =>
  p.meals.map(mealTotals).reduce(add, ZERO);

/**
 * Aplica las operaciones sobre una copia. `resolve` traduce el `alimento`
 * de una operación (un alimento del plan o uno de la tabla del método) a
 * sus datos. Devuelve el plan nuevo y los errores (operaciones que no se
 * pudieron aplicar).
 */
export function applyOps(
  plan: EditPlan,
  ops: PlanOp[],
  resolve: (ref: string) => FoodInfo | null,
): { plan: EditPlan; errors: string[] } {
  const next: EditPlan = structuredClone(plan);
  const errors: string[] = [];
  for (const op of ops) {
    const meal = next.meals[op.comida];
    if (!meal) {
      errors.push(`No existe la comida ${op.comida + 1}.`);
      continue;
    }
    const food = resolve(op.alimento);
    const idx = food
      ? meal.items.findIndex((i) => i.foodId === food.foodId)
      : -1;
    if (op.op === "agregar") {
      if (!food) {
        errors.push(`No conozco el alimento «${op.alimento}».`);
        continue;
      }
      if (idx >= 0) meal.items[idx]!.grams += op.gramos;
      else
        meal.items.push({
          itemId: null,
          foodId: food.foodId,
          name: food.name,
          grams: op.gramos,
          per100: food.per100,
          group: food.group,
        });
      continue;
    }
    if (idx < 0) {
      errors.push(`«${op.alimento}» no está en ${meal.name}.`);
      continue;
    }
    if (op.op === "quitar") meal.items.splice(idx, 1);
    else if (op.op === "gramos") meal.items[idx]!.grams = op.gramos;
    else {
      const by = resolve(op.por);
      if (!by) {
        errors.push(`No conozco el alimento «${op.por}».`);
        continue;
      }
      meal.items[idx] = {
        itemId: meal.items[idx]!.itemId,
        foodId: by.foodId,
        name: by.name,
        grams: op.gramos,
        per100: by.per100,
        group: by.group,
      };
    }
  }
  return { plan: next, errors };
}

export type DiffLine = {
  meal: string;
  name: string;
  before: number | null;
  after: number | null;
};

/** Línea por línea: qué cambió (§16.3: «siempre el antes y el después»). */
export function diffPlans(a: EditPlan, b: EditPlan): DiffLine[] {
  const out: DiffLine[] = [];
  b.meals.forEach((mb, i) => {
    const ma = a.meals[i];
    const before = new Map(ma?.items.map((x) => [x.foodId, x]) ?? []);
    const after = new Map(mb.items.map((x) => [x.foodId, x]));
    for (const [id, x] of before) {
      const y = after.get(id);
      if (!y)
        out.push({ meal: mb.name, name: x.name, before: x.grams, after: null });
      else if (Math.abs(y.grams - x.grams) >= 1)
        out.push({
          meal: mb.name,
          name: x.name,
          before: x.grams,
          after: y.grams,
        });
    }
    for (const [id, y] of after)
      if (!before.has(id))
        out.push({ meal: mb.name, name: y.name, before: null, after: y.grams });
  });
  return out;
}

export type Level = "metodo" | "fuera" | "guardarrail";

export type PlanCheck = {
  id: string;
  label: string;
  ok: boolean;
  detail: string;
  /** Romperla es un guardarraíl (§9), no solo salir del método. */
  guardrail?: boolean;
  /** La cifra que se compara contra el mínimo (para saber si empeora). */
  value?: number;
  /** Cuánto puede bajar `value` sin contar como empeorar. */
  tolerance?: number;
};

const fmt = (n: number, d = 0) =>
  n.toLocaleString("es-ES", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });

/**
 * Lista de control para cualquier plan (§5.3 con los guardarraíles de §9):
 * sin saber qué alimento es animal, la proteína se mide total.
 */
export function checkPlan(plan: EditPlan, t: PlanTargets): PlanCheck[] {
  const tot = planTotals(plan);
  const pKg = tot.p / t.weightKg;
  const fatPct = tot.kcal ? ((tot.f * 9) / tot.kcal) * 100 : 0;
  const off = t.calories ? (tot.kcal - t.calories) / t.calories : 0;
  const fiberK = tot.kcal ? (tot.fiber / tot.kcal) * 1000 : 0;
  const perMealMin = Math.max(
    V.proteina_min_por_comida_g,
    Math.round(t.weightKg * V.proteina_min_por_comida_g_kg),
  );
  const mealsWithP = plan.meals.filter(
    (m) => mealTotals(m).p >= perMealMin,
  ).length;
  // SEG-VALIDA-01: los límites duros los decide el validador único; aquí
  // solo se traducen a la lista de control de la tarjeta.
  const limits = validateHardLimits({
    person: {
      sex: null,
      ...t.limits,
      weightKg: t.limits?.weightKg ?? t.weightKg,
      floorKcal: t.minKcal ?? null,
    },
    nutrition: {
      calories: tot.kcal,
      proteinG: tot.p,
      fatG: tot.f,
      maintenanceKcal: t.maintenanceKcal ?? null,
      exerciseKcalPerDay: t.energy?.exerciseKcalPerDay ?? null,
      fatFreeMassKg: t.energy?.fatFreeMassKg ?? null,
    },
  });
  const hit = (id: string) =>
    limits.violations.find((v) => v.id === id && v.blocking);
  const minKcal = personFloorKcal({
    sex: null,
    ...t.limits,
    floorKcal: t.minKcal ?? null,
  });
  const [fLo, fHi] = (V.grasa_rango_pct as [number, number]).map(
    (x) => x * 100,
  ) as [number, number];
  const cap = proteinCapG({ ...t.limits, sex: null, weightKg: t.weightKg });
  const extra: PlanCheck[] = [];
  if (cap !== null)
    extra.push({
      id: "SEG-PROT-01",
      label: "Tope de proteína",
      ok: !hit("proteina_tope"),
      value: -tot.p,
      tolerance: 5,
      detail: `${fmt(tot.p)} g (tope ${fmt(cap)})`,
      guardrail: true,
    });
  const ea = hit("disponibilidad_energetica");
  if (t.energy)
    extra.push({
      id: "SEG-DE-01",
      label: "Disponibilidad energética",
      ok: !ea,
      value: tot.kcal,
      tolerance: 50,
      detail: ea ? ea.text : "Por encima del umbral de alerta",
      guardrail: true,
    });
  const noDeficit = hit("sin_deficit");
  if (noDeficit)
    extra.push({
      id: noDeficit.rule,
      label: "Sin déficit",
      ok: false,
      value: tot.kcal,
      tolerance: 50,
      detail: noDeficit.text,
      guardrail: true,
    });
  return [
    {
      id: "SEG-BMR-01",
      label: "Mínimo de calorías",
      ok: !hit("calorias_minimas"),
      value: tot.kcal,
      tolerance: 50,
      detail: `${fmt(tot.kcal)} kcal (piso ${fmt(minKcal)})`,
      guardrail: true,
    },
    {
      id: "DIET-KCAL-01",
      label: "Calorías",
      ok: Math.abs(off) <= V.tolerancias_dieta.kcal_pct,
      detail: `${fmt(tot.kcal)} de ${fmt(t.calories)} kcal (${off >= 0 ? "+" : ""}${fmt(off * 100, 1)} %)`,
    },
    {
      id: "NUT-PROT-01",
      label: "Proteína",
      // El mínimo es el de su objetivo (1,6, o más en una variante de déficit).
      ok: pKg >= t.proteinG / t.weightKg - 0.05,
      value: pKg,
      tolerance: 0.1,
      detail: `${fmt(tot.p)} g (${fmt(pKg, 1)} g/kg; mínimo ${fmt(t.proteinG / t.weightKg, 1)})`,
      guardrail: true,
    },
    {
      id: "DIET-GRASA-01",
      label: "Grasa",
      // Base científica §3: nunca por debajo de 20 % de las calorías; el
      // techo es el de DIET-GRASA-01 (35 %, decisión 3 del 2026-12-07).
      ok: fatPct >= fLo - 0.5 && fatPct <= fHi + 0.5,
      value: fatPct,
      tolerance: 1,
      detail: `${fmt(tot.f)} g (${fmt(fatPct)} %; va de ${fLo} a ${fHi} %)`,
      guardrail: Boolean(hit("grasa_minima")),
    },
    {
      id: "DIET-FIBRA-01",
      label: "Fibra",
      ok: fiberK >= (V.fibra_g_por_1000kcal[0] ?? 15) - 0.2,
      detail: `${fmt(tot.fiber)} g (${fmt(fiberK, 1)} por 1000 kcal)`,
    },
    {
      id: "DIET-COMIDAS-01",
      label: "Comidas con proteína",
      ok: mealsWithP >= V.comidas_minimas,
      detail: `${mealsWithP} con al menos ${perMealMin} g (mínimo ${V.comidas_minimas})`,
    },
    ...extra,
  ];
}

/** §16.4: guardarraíl si rompe uno; fuera del método si rompe otra regla. */
export function levelOf(checks: PlanCheck[], before?: PlanCheck[]): Level {
  const broken = (c: PlanCheck) => {
    if (c.ok || !c.guardrail) return false;
    const b = before?.find((x) => x.id === c.id);
    // Si ya fallaba antes, solo cuenta como guardarraíl si el cambio empeora.
    if (b && !b.ok && b.value !== undefined && c.value !== undefined)
      return c.value < b.value - (c.tolerance ?? 0);
    return true;
  };
  if (checks.some(broken)) return "guardarrail";
  if (checks.some((c) => !c.ok)) return "fuera";
  return "metodo";
}

// ------------------------------------------------- ajuste mínimo (coach)

type Role = "proteina" | "carbo" | "grasa" | "fijo";

/** El macro que manda en cada alimento; fruta y verdura no se mueven. */
export function roleOf(it: { per100: Per100; group?: string | null }): Role {
  if (it.group === "verdura" || it.group === "fruta") return "fijo";
  const { p, c, f } = it.per100;
  const kp = p * 4;
  const kc = c * 4;
  const kf = f * 9;
  const total = kp + kc + kf;
  if (total < V.ajuste_porciones.kcal_min_para_rol) return "fijo";
  // Por la parte de las calorías: el huevo (35 % proteína) es proteína,
  // las nueces o el aguacate (más del 60 % grasa) son grasa.
  if (kp / total >= V.ajuste_porciones.rol_proteina_pct) return "proteina";
  if (kf / total >= V.ajuste_porciones.rol_grasa_pct) return "grasa";
  return "carbo";
}

const roundG = (g: number) => Math.max(5, Math.round(g / 5) * 5);

/**
 * El ajuste mínimo para un plan ajeno (§6.5): mismos alimentos y comidas,
 * solo porciones. La proteína se lleva a su objetivo más la de cereales y
 * legumbres (sin bajar de 25 g por comida), la grasa al 20 % y los
 * carbohidratos a las calorías. Devuelve operaciones de gramos (y de
 * agregar aceite cuando el plan no trae ninguna grasa).
 */
export function minimalAdjust(plan: EditPlan, t: PlanTargets): PlanOp[] {
  const work: EditPlan = structuredClone(plan);
  const all = () => work.meals.flatMap((m) => m.items);
  const sumBy = (role: Role, key: keyof Per100) =>
    all()
      .filter((x) => roleOf(x) === role)
      .reduce((s, x) => s + itemTotals(x)[key], 0);
  const scaleRole = (role: Role, k: number) => {
    for (const x of all()) if (roleOf(x) === role) x.grams *= k;
  };
  const clamp = (x: number, lo: number, hi: number) =>
    Math.min(hi, Math.max(lo, x));

  // Sin ninguna grasa añadida no hay cómo llegar al 20–30 %: se agrega
  // aceite a las dos comidas más grandes (el resto sigue siendo del coach).
  const oil = METHOD_FOODS.find((f) => f.slug === "aceite");
  if (oil && sumBy("grasa", "f") === 0 && planTotals(work).f < t.fatG * 0.75)
    [...work.meals]
      .sort((a, b) => mealTotals(b).kcal - mealTotals(a).kcal)
      .slice(0, 2)
      .forEach((m) =>
        m.items.push({
          itemId: null,
          foodId: oil.id,
          name: oil.name,
          grams: 5,
          per100: oil.per100,
          group: oil.group,
        }),
      );

  const AP = V.ajuste_porciones;
  for (let i = 0; i < AP.iteraciones; i++) {
    const protP = sumBy("proteina", "p");
    const otherP = planTotals(work).p - protP;
    if (protP > 0)
      scaleRole(
        "proteina",
        clamp(
          (t.proteinG + Math.min(otherP, AP.proteina_de_otros_max_g) - otherP) /
            protP,
          AP.escala.proteina[0]!,
          AP.escala.proteina[1]!,
        ),
      );
    for (const m of work.meals) {
      const main = m.items
        .filter((x) => roleOf(x) === "proteina")
        .sort((a, b) => itemTotals(b).p - itemTotals(a).p)[0];
      const p = mealTotals(m).p;
      // Un gramo por encima del mínimo: la lista pide más de esa cifra.
      const goal = V.proteina_min_por_comida_g + 1;
      if (main && p < goal) main.grams += ((goal - p) / main.per100.p) * 100;
    }
    const fat = planTotals(work).f;
    const added = sumBy("grasa", "f");
    if (added > 0)
      // Un poco sobre el mínimo de grasa: margen para que el redondeo no la deje debajo.
      scaleRole(
        "grasa",
        clamp(
          (Math.max(t.fatG, (t.calories * AP.grasa_margen_pct) / 9) -
            (fat - added)) /
            added,
          AP.escala.grasa[0]!,
          AP.escala.grasa[1]!,
        ),
      );
    const kcal = planTotals(work).kcal;
    const carbK = sumBy("carbo", "kcal");
    if (carbK > 0)
      scaleRole(
        "carbo",
        clamp(
          (t.calories - (kcal - carbK)) / carbK,
          AP.escala.carbo[0]!,
          AP.escala.carbo[1]!,
        ),
      );
  }

  const ops: PlanOp[] = [];
  work.meals.forEach((m, mi) =>
    m.items.forEach((x, ii) => {
      const original = plan.meals[mi]!.items[ii];
      if (!original) {
        ops.push({
          op: "agregar",
          comida: mi,
          alimento: x.foodId,
          gramos: roundG(x.grams),
        });
        return;
      }
      const before = original.grams;
      const after = roundG(x.grams);
      if (
        Math.abs(after - before) >= V.cambio_minimo_porcion.g &&
        Math.abs(after - before) / before >= V.cambio_minimo_porcion.pct
      )
        ops.push({
          op: "gramos",
          comida: mi,
          alimento: x.foodId,
          gramos: after,
        });
    }),
  );
  return ops;
}

/** «Sí», «dale», «confirmo»… sin «pero» (§16.11). */
export function isConfirmation(text: string): boolean {
  const t = text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
  if (/\b(pero|aunque|excepto|menos|no\b)/.test(t)) return false;
  return /^(si|sip|dale|confirmo|confirmado|ok|okay|va|listo|hazlo|aplicalo|aplicalos|aplica|de una|claro|perfecto|adelante)\b/.test(
    t,
  );
}

// ------------------------------------------------------------ solo hoy

/** Una excepción del día (`diet_item_day_swaps`) sobre un alimento del plan. */
export type DaySwap = {
  itemId: string;
  omitted: boolean;
  grams: number;
  /** El alimento que va hoy; null si es el mismo del plan. */
  food: {
    foodId: string;
    name: string;
    per100: Per100;
    group?: string | null;
  } | null;
};

/** El plan como está HOY: con las sustituciones y omisiones del día. */
export function applyDaySwaps(
  plan: EditPlan,
  swaps: ReadonlyMap<string, DaySwap>,
): EditPlan {
  return {
    meals: plan.meals.map((m) => ({
      ...m,
      items: m.items.flatMap((it) => {
        const s = it.itemId ? swaps.get(it.itemId) : undefined;
        if (!s) return [it];
        if (s.omitted) return [];
        return [
          {
            ...it,
            grams: s.grams,
            ...(s.food
              ? {
                  foodId: s.food.foodId,
                  name: s.food.name,
                  per100: s.food.per100,
                  group: s.food.group ?? null,
                }
              : {}),
          },
        ];
      }),
    })),
  };
}

/**
 * Lo que queda hoy si se aplica una propuesta «solo hoy»: los alimentos que
 * la propuesta toca toman su valor nuevo (así se guardan en el día) y el
 * resto queda como ya estaba hoy, con lo que se hubiera cambiado antes.
 */
export function mergeForDay(
  base: EditPlan,
  afterBase: EditPlan,
  day: EditPlan,
): EditPlan {
  return {
    meals: base.meals.map((meal, mi) => {
      const after = afterBase.meals[mi]?.items ?? [];
      const today = day.meals[mi]?.items ?? [];
      const items = meal.items.flatMap((it) => {
        const next = after.find((x) => x.itemId === it.itemId);
        const touched =
          !next || next.grams !== it.grams || next.foodId !== it.foodId;
        if (touched) return next ? [next] : [];
        const now = today.find((x) => x.itemId === it.itemId);
        return now ? [now] : [];
      });
      return { ...meal, items: [...items, ...after.filter((x) => !x.itemId)] };
    }),
  };
}
