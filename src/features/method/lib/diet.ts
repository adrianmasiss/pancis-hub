/**
 * Plan de comida del Método AMS en código (Guía §5): la IA (o una plantilla
 * D#) propone qué alimentos y cuántos gramos; aquí se suman los macros con la
 * tabla del método, se ajustan las porciones y se valida con la lista de
 * control de §5.3. La IA nunca pone números.
 */
import reglas from "../reglas.json";
import {
  FOOD_BY_SLUG,
  METHOD_FOODS,
  foodSodium,
  type MethodFood,
} from "./foods";
import {
  DIET_TEMPLATES,
  TEMPLATE_BY_ID,
  type DietTemplate,
  type MealMoment,
} from "./diet-templates";
import type { MethodPhase } from "./targets";

const V = reglas.valores;

/** Proteína por kg del objetivo (1,6 del método; 2,0–2,2 en las variantes de déficit). */
function proteinMinKg(t: { proteinG: number; weightKg: number }): number {
  return t.proteinG / t.weightKg;
}

/** Tope de proteína (Base científica §2): 2,4 g/kg en déficit; si no, 2,2. */
function proteinMaxKg(t: { proteinG: number; weightKg: number }): number {
  return proteinMinKg(t) >= V.proteina_deficit_g_kg - 0.05
    ? V.proteina_deficit_max_g_kg
    : V.proteina_max_g_kg;
}

export type PlanItem = { slug: string; grams: number };
export type PlanMeal = { name: string; moment: MealMoment; items: PlanItem[] };
export type DietPlan = { meals: PlanMeal[] };

export type Macros = {
  kcal: number;
  p: number;
  c: number;
  f: number;
  fiber: number;
};

export type DietTargets = {
  calories: number;
  proteinG: number;
  fatG: number;
  carbohydrateG: number;
  weightKg: number;
  mealsPerDay?: number;
  /**
   * Enfermedad renal (SEG-RENAL-01): la proteína no pasa de aquí y el
   * mínimo por comida se reparte dentro de este tope.
   */
  proteinCapG?: number;
  /**
   * Presión alta (SEG-HTA-01): tope de sodio al día en mg
   * (`sodio_max_mg_dia_hipertension`). Sin tope, el sodio no se valida.
   */
  sodiumMaxMg?: number | null;
  /**
   * Sodio de la etiqueta que la persona registró (alimento propio), por slug
   * del método. Manda sobre USDA: hoy solo la whey, que cambia por marca.
   */
  sodiumLabels?: Record<string, { mgPer100g: number; label: string }>;
};

const ZERO: Macros = { kcal: 0, p: 0, c: 0, f: 0, fiber: 0 };

function food(slug: string): MethodFood {
  const f = FOOD_BY_SLUG.get(slug);
  if (!f) throw new Error(`Alimento desconocido: ${slug}`);
  return f;
}

export function itemMacros({ slug, grams }: PlanItem): Macros {
  const k = grams / 100;
  const p = food(slug).per100;
  return {
    kcal: p.kcal * k,
    p: p.p * k,
    c: p.c * k,
    f: p.f * k,
    fiber: p.fiber * k,
  };
}

const add = (a: Macros, b: Macros): Macros => ({
  kcal: a.kcal + b.kcal,
  p: a.p + b.p,
  c: a.c + b.c,
  f: a.f + b.f,
  fiber: a.fiber + b.fiber,
});

export function mealMacros(meal: PlanMeal): Macros {
  return meal.items.map(itemMacros).reduce(add, ZERO);
}

export function planMacros(plan: DietPlan): Macros {
  return plan.meals.map(mealMacros).reduce(add, ZERO);
}

/** Proteína de fuentes animales y whey (la que cuenta para el 1,6 g/kg). */
export function animalProtein(plan: DietPlan): number {
  return plan.meals
    .flatMap((m) => m.items)
    .filter((i) => food(i.slug).animal)
    .reduce((s, i) => s + itemMacros(i).p, 0);
}

/**
 * Sodio del plan con los datos de USDA FoodData Central (`foods.ts`). Los
 * alimentos sin dato NO se cuentan como 0: se listan en `missing` y el total
 * se presenta como aproximado. No incluye la sal que se agrega al cocinar.
 */
export function planSodium(
  plan: DietPlan,
  t?: Pick<DietTargets, "sodiumLabels">,
): { mg: number; missing: string[] } {
  let mg = 0;
  const missing = new Set<string>();
  for (const it of plan.meals.flatMap((m) => m.items)) {
    const per = sodiumPer100(it.slug, t);
    if (per === null) missing.add(it.slug);
    else mg += (per * it.grams) / 100;
  }
  return { mg, missing: [...missing] };
}

/** mg de sodio por 100 g: la etiqueta de la persona si la hay; si no, USDA. */
export function sodiumPer100(
  slug: string,
  t?: Pick<DietTargets, "sodiumLabels">,
): number | null {
  return t?.sodiumLabels?.[slug]?.mgPer100g ?? foodSodium(slug).mgPer100g;
}

export const round = (n: number, d = 0) => {
  const k = 10 ** d;
  return Math.round(n * k) / k;
};

// ------------------------------------------------------------ exclusiones

const norm = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

const VEGETARIAN = /vegetarian|sin carne|no como carne|no carne/;
const VEGAN = /vegan|vegetal estricto|sin productos animales/;

const tokens = (s: string) => s.split(/[^a-z0-9ñ]+/).filter(Boolean);
/** Plural sencillo: «huevo» → «huevos», «camarón» → «camarones». */
const sameWord = (a: string, b: string) =>
  a === b || a === `${b}s` || a === `${b}es` || b === `${a}s` || b === `${a}es`;

/**
 * ¿El texto `text` nombra la frase `phrase`, palabra por palabra? Por
 * palabras y no por pedazos: «restricción religiosa» no contiene «res».
 */
function mentions(text: string, phrase: string): boolean {
  const t = tokens(text);
  const p = tokens(phrase);
  if (!p.length) return false;
  for (let i = 0; i + p.length <= t.length; i++)
    if (p.every((w, j) => sameWord(t[i + j]!, w))) return true;
  return false;
}

/**
 * Los alimentos del método que la persona no come: alergias, restricciones y
 * lo que no le gusta (texto libre), cruzados con las palabras clave de cada
 * alimento. Vegetariano saca carnes y pescados; vegano, además huevo,
 * lácteos, whey y miel.
 */
export function excludedFoods(preferences: string[]): Set<string> {
  const out = new Set<string>();
  const prefs = preferences.map(norm).filter((p) => p.length >= 3);
  const vegan = prefs.some((p) => VEGAN.test(p));
  const vegetarian = vegan || prefs.some((p) => VEGETARIAN.test(p));
  for (const f of METHOD_FOODS) {
    if (vegetarian && f.meat) out.add(f.slug);
    if (vegan && (f.animal || f.slug === "miel")) out.add(f.slug);
    const words = [norm(f.name), ...f.keywords.map(norm)];
    if (prefs.some((p) => words.some((w) => mentions(p, w) || mentions(w, p))))
      out.add(f.slug);
  }
  return out;
}

export function isVegetarian(preferences: string[]): boolean {
  return preferences.map(norm).some((p) => VEGETARIAN.test(p) || VEGAN.test(p));
}

/** Por qué macro se intercambia cada papel (Plantillas: equivalencias). */
export const SWAP_BY: Record<MethodFood["role"], keyof Macros> = {
  proteina: "p",
  carbo: "c",
  grasa: "f",
  fruta: "c",
  vegetal: "kcal",
  lacteo: "p",
};

export const SUBSTITUTES: Record<MethodFood["role"], string[]> = {
  proteina: [
    "pollo",
    "tilapia",
    "res_magra",
    "atun",
    "claras",
    "yogur_griego",
    "huevo",
    "tofu",
    "cottage",
  ],
  carbo: [
    "arroz",
    "papa",
    "camote",
    "tortilla_maiz",
    "avena",
    "pasta",
    "maduro",
  ],
  grasa: ["aceite", "aguacate", "chia", "mani"],
  fruta: ["banano", "manzana", "papaya", "berries", "pina", "mango"],
  vegetal: ["vegetales", "ensalada"],
  lacteo: ["yogur_griego", "cottage", "whey"],
};

/**
 * Cambia lo excluido por el equivalente del mismo papel con el mismo macro
 * principal (la tabla de equivalencias del método). Sin sustituto se quita.
 */
export function swapExcluded(plan: DietPlan, excluded: Set<string>): DietPlan {
  if (excluded.size === 0) return plan;
  return {
    meals: plan.meals.map((meal) => {
      const items: PlanItem[] = [];
      for (const it of meal.items) {
        if (!excluded.has(it.slug)) {
          items.push(it);
          continue;
        }
        const f = food(it.slug);
        const raw = !meal.items.some((x) => food(x.slug).state === "cocido");
        const order =
          f.role === "grasa" && raw
            ? ["chia", "aguacate", "mani", "aceite"]
            : SUBSTITUTES[f.role];
        const sub = order.find(
          (s) =>
            !excluded.has(s) &&
            s !== it.slug &&
            !meal.items.some((x) => x.slug === s),
        );
        if (!sub) continue;
        const key = SWAP_BY[f.role];
        const per = food(sub).per100[key];
        const grams = per > 0 ? (itemMacros(it)[key] / per) * 100 : it.grams;
        items.push({ slug: sub, grams });
      }
      return { ...meal, items };
    }),
  };
}

// ------------------------------------------------------------ estructura

/**
 * Lo que la lista de control pide agregar (§5.3): vegetales en al menos 2
 * comidas y una porción de fruta. Se agrega a las comidas con proteína.
 */
export function ensureStructure(
  input: DietPlan,
  excluded: Set<string> = new Set(),
): DietPlan {
  const plan: DietPlan = structuredClone(input);
  const veg = ["ensalada", "vegetales"].find((s) => !excluded.has(s));
  const hasRole = (m: PlanMeal, role: MethodFood["role"]) =>
    m.items.some((x) => food(x.slug).role === role);
  const byProtein = [...plan.meals].sort(
    (a, b) => mealMacros(b).p - mealMacros(a).p,
  );
  if (veg)
    for (const m of byProtein) {
      if (plan.meals.filter((x) => hasRole(x, "vegetal")).length >= 2) break;
      if (!hasRole(m, "vegetal") && m.moment !== "desayuno")
        m.items.push({ slug: veg, grams: 150 });
    }
  const fruitG = plan.meals
    .flatMap((m) => m.items)
    .filter((x) => food(x.slug).role === "fruta")
    .reduce((s, x) => s + x.grams, 0);
  const fruit = ["berries", "sandia", "manzana", "papaya"].find(
    (s) => !excluded.has(s),
  );
  if (fruitG < V.fruta_min_g_dia && fruit) {
    const target =
      plan.meals.find((m) => m.moment === "desayuno") ?? byProtein[0];
    target?.items.push({ slug: fruit, grams: food(fruit).portion.g });
  }
  return plan;
}

// --------------------------------------------------------------- ajuste

/** Gramos redondeados a como se sirve cada alimento. */
function roundGrams(slug: string, g: number): number {
  const step =
    slug === "huevo"
      ? 50
      : slug === "whey"
        ? 15
        : slug === "pan_integral" || slug === "tortilla_maiz"
          ? 15
          : 5;
  const min = slug === "aceite" ? 0 : step;
  return Math.max(min, Math.round(g / step) * step);
}

function scale(plan: DietPlan, pick: (f: MethodFood) => boolean, k: number) {
  for (const m of plan.meals)
    for (const it of m.items) if (pick(food(it.slug))) it.grams *= k;
}

const clamp = (x: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, x));

/**
 * Proteína mínima por comida (NUT-COMIDAS-01, §4.4): 25 g o 0,25 g/kg, lo
 * que sea mayor.
 */
export function perMealProteinMin(
  weightKg?: number,
  cap?: { proteinCapG?: number; meals?: number },
): number {
  const std = Math.max(
    V.proteina_min_por_comida_g,
    weightKg ? Math.round(weightKg * V.proteina_min_por_comida_g_kg) : 0,
  );
  // Con un tope de proteína (renal), el mínimo cabe dentro del tope.
  return cap?.proteinCapG && cap.meals
    ? Math.min(std, Math.floor(cap.proteinCapG / cap.meals))
    : std;
}

/** Comidas que cuentan para el mínimo (las que llevan su proteína). */
export function proteinMeals(
  plan: DietPlan,
  weightKg?: number,
  proteinCapG?: number,
): PlanMeal[] {
  const min = perMealProteinMin(weightKg, {
    proteinCapG,
    meals: plan.meals.length,
  });
  return plan.meals.filter((m) => mealMacros(m).p >= min);
}

/**
 * Ajusta porciones para llegar a los objetivos (Guía §5.3, «si falla»):
 * 1. la proteína animal y whey al objetivo (1,6 g/kg; 2,0–2,2 en las variantes de déficit),
 *    sin que el total pase del tope (2,2, o 2,4 en déficit; Base científica
 *    §2) («si se pasa, bajar carne y subir carbos»);
 * 2. cada comida con proteína a más de 25 g;
 * 3. las grasas añadidas (aceite, aguacate, maní, chía) a ~22 %, para no
 *    quedar bajo el piso de 20 % al redondear;
 * 4. los carbohidratos a las calorías.
 * Después redondea a porciones reales y corrige lo que mueve el redondeo.
 */
export function adjustPortions(input: DietPlan, t: DietTargets): DietPlan {
  const plan: DietPlan = structuredClone(input);
  const maxP = Math.min(
    proteinMaxKg(t) * t.weightKg,
    t.proteinCapG ?? Infinity,
  );
  const minMealP = t.proteinCapG
    ? perMealProteinMin(t.weightKg, {
        proteinCapG: t.proteinCapG,
        meals: plan.meals.length,
      })
    : perMealProteinMin(t.weightKg) + 1;

  for (let i = 0; i < 6; i++) {
    // 1. Proteína animal.
    const animal = animalProtein(plan);
    const animalTarget = Math.min(t.proteinG, maxP);
    if (animal > 0)
      scale(
        plan,
        (f) => f.animal && f.role === "proteina",
        clamp(animalTarget / animal, 0.5, 2),
      );

    // 2. Mínimo por comida: sube la fuente animal principal de esa comida.
    for (const m of plan.meals) {
      const p = mealMacros(m).p;
      const main = m.items
        .filter((x) => food(x.slug).role === "proteina")
        .sort((a, b) => itemMacros(b).p - itemMacros(a).p)[0];
      if (main && p < minMealP) {
        const per = food(main.slug).per100.p;
        main.grams += ((minMealP - p) / per) * 100;
      }
    }

    // 3. Grasa añadida. Se apunta al objetivo (nunca bajo el piso de 20 %)
    // más media tolerancia, para que el redondeo a porciones reales no la
    // deje debajo (§4.5, Base científica §3).
    const fatGoal =
      Math.max(t.fatG, (t.calories * V.grasa_pct) / 9) +
      V.tolerancias_dieta.grasa_g / 2;
    const fat = planMacros(plan).f;
    const added = plan.meals
      .flatMap((m) => m.items)
      .filter((x) => food(x.slug).role === "grasa")
      .reduce((s, x) => s + itemMacros(x).f, 0);
    if (added > 0)
      scale(
        plan,
        (f) => f.role === "grasa",
        clamp((fatGoal - (fat - added)) / added, 0, 5),
      );

    // 4. Carbohidratos a las calorías.
    const total = planMacros(plan).kcal;
    const carbKcal = plan.meals
      .flatMap((m) => m.items)
      .filter((x) => food(x.slug).role === "carbo")
      .reduce((s, x) => s + itemMacros(x).kcal, 0);
    if (carbKcal > 0)
      scale(
        plan,
        (f) => f.role === "carbo",
        clamp((t.calories - (total - carbKcal)) / carbKcal, 0.3, 3),
      );
  }

  for (const m of plan.meals)
    m.items = m.items
      .map((x) => ({ ...x, grams: roundGrams(x.slug, x.grams) }))
      .filter((x) => x.grams > 0);

  // El redondeo puede dejar una comida bajo 25 g: un paso más de su fuente.
  for (const m of plan.meals) {
    const main = m.items
      .filter((x) => food(x.slug).role === "proteina")
      .sort((a, b) => itemMacros(b).p - itemMacros(a).p)[0];
    for (let k = 0; main && k < 8 && mealMacros(m).p < minMealP - 0.5; k++)
      main.grams = roundGrams(
        main.slug,
        main.grams +
          (main.slug === "huevo" ? 50 : main.slug === "whey" ? 15 : 10),
      );
  }

  // Fibra corta (§5.3: «sumar vegetales»): más vegetales, que casi no suman
  // calorías; lo poco que suman lo corrige el paso siguiente.
  const minFiber = (V.fibra_g_por_1000kcal[0] ?? 15) / 1000;
  for (let k = 0; k < 4; k++) {
    const tot = planMacros(plan);
    if (tot.fiber >= Math.max(tot.kcal * minFiber, V.fibra_min_g_dia) + 0.5)
      break;
    for (const it of plan.meals.flatMap((m) => m.items))
      if (food(it.slug).role === "vegetal") it.grams += 50;
  }

  // Grasa bajo el piso de 20 % (Base científica §3) o bajo su objetivo: la plantilla trae poca
  // grasa añadida. Se suben sus grasas de 5 en 5 g, y si no tiene ninguna se
  // agrega aceite a la comida más grande; el exceso de calorías lo corrige
  // el paso siguiente con los carbohidratos.
  const fatFloor = (V.grasa_rango_pct[0] ?? 0.2) * 100 + 0.5;
  const fatPctOf = () => {
    const m = planMacros(plan);
    return m.kcal > 0 ? ((m.f * 9) / m.kcal) * 100 : 0;
  };
  // También si quedó bajo el objetivo menos su tolerancia (§4.5), que con
  // una preferencia de más grasa está por encima del piso.
  const fatShort = () =>
    fatPctOf() < fatFloor ||
    planMacros(plan).f < t.fatG - V.tolerancias_dieta.grasa_g + 1;
  for (let k = 0; k < 12 && fatShort(); k++) {
    const fats = plan.meals
      .flatMap((m) => m.items)
      .filter((x) => food(x.slug).role === "grasa");
    if (fats.length === 0) {
      const biggest = [...plan.meals].sort(
        (a, b) => mealMacros(b).kcal - mealMacros(a).kcal,
      )[0];
      if (!biggest) break;
      biggest.items.push({ slug: "aceite", grams: 5 });
      continue;
    }
    for (const x of fats) x.grams = roundGrams(x.slug, x.grams + 5);
    // Mismo cambio en calorías, quitado del carbohidrato (§3: la grasa
    // sube, los carbos bajan).
    const carb = plan.meals
      .flatMap((m) => m.items)
      .filter((x) => food(x.slug).role === "carbo" && x.slug !== "miel")
      .sort((a, b) => b.grams - a.grams)[0];
    if (carb) {
      const added = fats.reduce(
        (s2, x) => s2 + (food(x.slug).per100.kcal * 5) / 100,
        0,
      );
      carb.grams = roundGrams(
        carb.slug,
        Math.max(20, carb.grams - (added / food(carb.slug).per100.kcal) * 100),
      );
    }
  }

  trimToTolerances(plan, t, minMealP);

  // El redondeo mueve las calorías: se corrige con el carbohidrato más grande.
  const diff = t.calories - planMacros(plan).kcal;
  const biggest = plan.meals
    .flatMap((m) => m.items)
    .filter((x) => food(x.slug).role === "carbo" && x.slug !== "miel")
    .sort((a, b) => b.grams - a.grams)[0];
  if (biggest && Math.abs(diff) > t.calories * 0.02) {
    const per = food(biggest.slug).per100.kcal;
    biggest.grams = roundGrams(
      biggest.slug,
      Math.max(20, biggest.grams + (diff / per) * 100),
    );
  }
  return plan;
}

/**
 * Tolerancias de la §4.5 después de redondear a porciones reales: si la
 * proteína animal o la grasa quedaron por encima del objetivo más su
 * tolerancia, se bajan de a una porción (sin dejar una comida bajo su mínimo
 * de proteína ni la grasa bajo el 20 %). Las calorías que se van las repone
 * el carbohidrato en el paso siguiente.
 */
function trimToTolerances(plan: DietPlan, t: DietTargets, minMealP: number) {
  const T = V.tolerancias_dieta;
  const items = () =>
    plan.meals.flatMap((m) => m.items.map((it) => ({ it, meal: m })));
  const fatFloorG = (t.calories * V.grasa_pct) / 9;

  for (
    let k = 0;
    k < 20 && animalProtein(plan) > t.proteinG + T.proteina_g - 1;
    k++
  ) {
    const candidates = items()
      .filter(
        ({ it }) => food(it.slug).animal && food(it.slug).role === "proteina",
      )
      .sort((a, b) => itemMacros(b.it).p - itemMacros(a.it).p);
    let done = false;
    for (const { it, meal } of candidates) {
      const before = it.grams;
      it.grams = roundGrams(it.slug, it.grams - 1);
      if (it.grams === before) it.grams = roundGrams(it.slug, before - 5);
      if (it.grams < before && mealMacros(meal).p >= minMealP - 0.5) {
        done = true;
        break;
      }
      it.grams = before;
    }
    if (!done) break;
  }

  for (let k = 0; k < 20 && planMacros(plan).f > t.fatG + T.grasa_g - 1; k++) {
    const fats = items()
      .filter(({ it }) => food(it.slug).role === "grasa" && it.grams > 0)
      .sort((a, b) => b.it.grams - a.it.grams);
    const first = fats[0];
    if (first) {
      const before = first.it.grams;
      first.it.grams = roundGrams(first.it.slug, before - 5);
      if (first.it.grams < before && planMacros(plan).f >= fatFloorG + 0.5)
        continue;
      first.it.grams = before;
    }
    // Sin grasa añadida que quitar (planes con huevo, lácteos o tofu): la
    // fuente de proteína más grasa, si la proteína sigue en su tolerancia.
    const fatty = items()
      .filter(({ it }) => food(it.slug).role === "proteina")
      .sort(
        (a, b) =>
          food(b.it.slug).per100.f / Math.max(1, food(b.it.slug).per100.p) -
          food(a.it.slug).per100.f / Math.max(1, food(a.it.slug).per100.p),
      );
    let done = false;
    for (const { it, meal } of fatty) {
      const before = it.grams;
      it.grams = roundGrams(it.slug, before - 1);
      if (it.grams === before) it.grams = roundGrams(it.slug, before - 5);
      if (
        it.grams < before &&
        mealMacros(meal).p >= minMealP - 0.5 &&
        animalProtein(plan) >= t.proteinG - T.proteina_g + 1 &&
        planMacros(plan).f >= fatFloorG + 0.5
      ) {
        done = true;
        break;
      }
      it.grams = before;
    }
    if (!done) break;
  }
}

/**
 * Presión alta (SEG-HTA-01): si el plan pasa el tope de sodio, cambia el
 * alimento que más sodio aporta por el equivalente de su mismo papel (la
 * tabla de equivalencias del método) con menos sodio por gramo de su macro
 * principal, y vuelve a ajustar las porciones. Solo elige sustitutos CON dato
 * de sodio: uno sin dato no se supone bajo. Si ya no hay cambio posible, el
 * plan sale como está y la lista de control lo marca (DIET-SODIO-01).
 */
export function limitSodium(
  input: DietPlan,
  t: DietTargets,
  excluded: Set<string> = new Set(),
): DietPlan {
  const max = t.sodiumMaxMg;
  if (max == null) return input;
  let plan = input;
  const perMacro = (slug: string, key: keyof Macros) => {
    const mg = sodiumPer100(slug, t);
    const macro = food(slug).per100[key];
    return mg === null || macro <= 0 ? null : mg / macro;
  };
  for (let k = 0; k < 8 && planSodium(plan, t).mg > max; k++) {
    const next: DietPlan = structuredClone(plan);
    const ranked = next.meals
      .flatMap((meal) => meal.items.map((it) => ({ it, meal })))
      .map((x) => ({
        ...x,
        mg: ((sodiumPer100(x.it.slug, t) ?? 0) * x.it.grams) / 100,
      }))
      .filter((x) => x.mg > 0)
      .sort((a, b) => b.mg - a.mg);
    let swapped = false;
    for (const { it, meal } of ranked) {
      const f = food(it.slug);
      const key = SWAP_BY[f.role];
      const current = perMacro(it.slug, key);
      if (current === null) continue;
      const sub = SUBSTITUTES[f.role]
        .filter(
          (s) =>
            s !== it.slug &&
            !excluded.has(s) &&
            !meal.items.some((x) => x.slug === s) &&
            // Una proteína animal se cambia por otra animal (cuenta para el
            // objetivo); una vegetal, por cualquiera.
            (!f.animal || food(s).animal),
        )
        .map((s) => ({ s, per: perMacro(s, key) }))
        .filter((c): c is { s: string; per: number } => c.per !== null)
        .filter((c) => c.per < current * 0.5)
        .sort((a, b) => a.per - b.per)[0];
      if (!sub) continue;
      const per = food(sub.s).per100[key];
      it.grams = per > 0 ? (itemMacros(it)[key] / per) * 100 : it.grams;
      it.slug = sub.s;
      swapped = true;
      break;
    }
    if (!swapped) break;
    plan = adjustPortions(ensureStructure(next, excluded), t);
  }
  return plan;
}

// ------------------------------------------------------------- validador

export type CheckId =
  | "DIET-KCAL-01"
  | "DIET-PROT-01"
  | "DIET-GRASA-01"
  | "DIET-FIBRA-01"
  | "DIET-COMIDAS-01"
  | "DIET-VEG-01"
  | "DIET-FRUTA-01"
  | "DIET-EXCL-01"
  | "DIET-SODIO-01";

export type Check = {
  id: CheckId;
  label: string;
  ok: boolean;
  /** Lo que se midió, para mostrar y para devolverle a la IA. */
  detail: string;
  /** Qué hacer si falla (la columna «Si falla» de §5.3). */
  fix: string;
};

const fmt = (n: number, d = 0) =>
  n.toLocaleString("es-ES", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });

/** La lista de control de §5.3. */
export function validatePlan(
  plan: DietPlan,
  t: DietTargets,
  excluded: Set<string> = new Set(),
): Check[] {
  const tot = planMacros(plan);
  const pKg = tot.p / t.weightKg;
  const animal = animalProtein(plan);
  const aKg = animal / t.weightKg;
  const fatPct = tot.kcal > 0 ? ((tot.f * 9) / tot.kcal) * 100 : 0;
  const fiberPer1000 = tot.kcal > 0 ? (tot.fiber / tot.kcal) * 1000 : 0;
  const kcalOff = t.calories > 0 ? (tot.kcal - t.calories) / t.calories : 0;
  const withProtein = proteinMeals(plan, t.weightKg, t.proteinCapG).length;
  const minMeals = Math.max(V.comidas_minimas, t.mealsPerDay ?? 0);
  const vegMeals = plan.meals.filter((m) =>
    m.items.some((x) => food(x.slug).role === "vegetal"),
  ).length;
  const fruitG = plan.meals
    .flatMap((m) => m.items)
    .filter((x) => food(x.slug).role === "fruta")
    .reduce((s, x) => s + x.grams, 0);
  const bad = plan.meals
    .flatMap((m) => m.items)
    .filter((x) => excluded.has(x.slug))
    .map((x) => food(x.slug).name);
  // Tolerancias de la especificación §4.5 (`tolerancias_dieta`).
  const T = V.tolerancias_dieta;
  const [fLo, fHi] = V.grasa_rango_pct as [number, number];
  const [fiberMin] = V.fibra_g_por_1000kcal as [number, number];
  const protMax = proteinMaxKg(t) * t.weightKg;
  const protLo = t.proteinG - T.proteina_g;
  const protHi = Math.min(t.proteinG + T.proteina_g, protMax);
  const fatOff = tot.f - t.fatG;
  const fiberNeed = Math.max((tot.kcal / 1000) * fiberMin, V.fibra_min_g_dia);
  const sodium = planSodium(plan, t);
  const sodiumMax = t.sodiumMaxMg ?? null;
  const labels = Object.entries(t.sodiumLabels ?? {})
    .filter(([slug]) =>
      plan.meals.some((m) => m.items.some((i) => i.slug === slug)),
    )
    .map(
      ([slug, l]) =>
        `${food(slug).name.toLowerCase()} de tu etiqueta («${l.label}»)`,
    );
  const missingNames = sodium.missing.map((s) => food(s).name.toLowerCase());

  const checks: Check[] = [
    {
      id: "DIET-KCAL-01",
      label: "Calorías",
      ok: Math.abs(kcalOff) <= T.kcal_pct,
      detail: `${fmt(tot.kcal)} kcal de ${fmt(t.calories)} (${kcalOff >= 0 ? "+" : ""}${fmt(kcalOff * 100, 1)} %; tolerancia ±${fmt(T.kcal_pct * 100)} %)`,
      fix: "Ajustar porciones de carbohidrato.",
    },
    {
      id: "DIET-PROT-01",
      label: "Proteína",
      // El objetivo ± `proteina_g`, sin pasar el tope (2,2 o 2,4 g/kg; Base
      // científica §2). Se mide la animal: la de cereales y legumbres sube el
      // total sin contar.
      ok: animal >= protLo && animal <= protHi,
      detail: `${fmt(animal)} g de fuentes animales y whey (${fmt(aKg, 1)} g/kg; objetivo ${fmt(t.proteinG)} g ± ${T.proteina_g}); ${fmt(tot.p)} g contando cereales y legumbres (${fmt(pKg, 1)} g/kg)`,
      fix: "Si se pasa, bajar carne y subir carbohidratos; si falta, subir la fuente animal.",
    },
    {
      id: "DIET-GRASA-01",
      label: "Grasa",
      // El objetivo ± `grasa_g`, y nunca fuera del 20–35 % de las calorías.
      ok:
        Math.abs(fatOff) <= T.grasa_g &&
        fatPct >= fLo * 100 - 0.5 &&
        fatPct <= fHi * 100 + 0.5,
      detail: `${fmt(tot.f)} g de ${fmt(t.fatG)} (${fatOff >= 0 ? "+" : ""}${fmt(fatOff)} g; tolerancia ±${T.grasa_g} g) · ${fmt(fatPct)} % de las calorías (va de ${fLo * 100} a ${fHi * 100} %)`,
      fix: "Ajustar aceite, aguacate o maní.",
    },
    {
      id: "DIET-FIBRA-01",
      label: "Fibra",
      ok: tot.fiber >= fiberNeed - 0.5,
      detail: `${fmt(tot.fiber)} g (${fmt(fiberPer1000, 1)} g por 1000 kcal; mínimo ${fiberMin} por 1000 y ${V.fibra_min_g_dia} g al día)`,
      fix: "Sumar legumbres, papa, fruta o vegetales.",
    },
    {
      id: "DIET-COMIDAS-01",
      label: "Comidas",
      ok: withProtein >= minMeals,
      detail: `${withProtein} comidas con al menos ${perMealProteinMin(t.weightKg, { proteinCapG: t.proteinCapG, meals: plan.meals.length })} g de proteína (mínimo ${minMeals})`,
      fix: "Redistribuir la proteína entre las comidas.",
    },
    {
      id: "DIET-VEG-01",
      label: "Vegetales",
      ok: vegMeals >= V.vegetales_comidas_min,
      detail: `en ${vegMeals} comidas (mínimo ${V.vegetales_comidas_min})`,
      fix: "Agregar vegetales o ensalada.",
    },
    {
      id: "DIET-FRUTA-01",
      label: "Fruta",
      ok: fruitG >= V.fruta_min_g_dia,
      detail: fruitG > 0 ? `${fmt(fruitG)} g en el día` : "ninguna",
      fix: "Agregar una porción (sandía o berries de postre).",
    },
    {
      id: "DIET-EXCL-01",
      label: "Lo que no comes",
      ok: bad.length === 0,
      detail: bad.length ? `lleva ${bad.join(", ")}` : "nada de tu lista",
      fix: "Reemplazar por un equivalente.",
    },
  ];
  // Presión alta (SEG-HTA-01): el tope de sodio es un límite del plan.
  if (sodiumMax !== null)
    checks.push({
      id: "DIET-SODIO-01",
      label: "Sodio",
      ok: sodium.mg <= sodiumMax,
      detail: `${fmt(sodium.mg)} mg de ${fmt(sodiumMax)} al día (USDA FoodData Central${labels.length ? `; ${labels.join(", ")}` : ""}${missingNames.length ? `; sin dato: ${missingNames.join(", ")}` : ""}). No incluye la sal de cocina.`,
      fix: "Cambiar quesos, pan o embutidos por equivalentes con menos sodio.",
    });
  return checks;
}

export const passes = (checks: Check[]) => checks.every((c) => c.ok);

// ------------------------------------------------------ elegir plantilla

export type DietContext = {
  phase: MethodPhase;
  /** Eligió el bloque de déficit agresivo de 8 semanas. */
  aggressive?: boolean;
  calories: number;
  cooking?: "meal_prep" | "diario" | "no_cocina";
  budget?: "bajo" | "medio" | "sin_limite";
  eatingOut?: "nunca" | "a_veces" | "seguido";
  /** «HH:MM» del entreno habitual. */
  trainingTime?: string | null;
  vegetarian?: boolean;
};

/** La plantilla D# que mejor encaja con la persona, y por qué. */
export function pickDietTemplate(c: DietContext): {
  template: DietTemplate;
  why: string;
} {
  const pick = (id: string, why: string) => ({
    template: TEMPLATE_BY_ID.get(id)!,
    why,
  });
  const hour = c.trainingTime ? Number(c.trainingTime.slice(0, 2)) : NaN;
  if (c.vegetarian) return pick("D13", "comes sin carne ni pescado");
  if (c.aggressive)
    return pick("D12", "es el plan del bloque de déficit agresivo");
  if (c.cooking === "no_cocina")
    return pick("D16", "no cocinas: todo se compra listo");
  if (c.budget === "bajo")
    return pick(
      "D15",
      "tu presupuesto es ajustado: alimentos baratos y sin whey",
    );
  if (c.cooking === "meal_prep")
    return pick("D4", "cocinas por adelantado para varios días");
  if (c.calories >= V.plantilla_dieta.kcal_altas_desde)
    return c.phase === "crecimiento_limpio"
      ? pick("D11", "estás en crecimiento con calorías altas")
      : pick("D10", "tus calorías de mantenimiento son altas");
  if (Number.isFinite(hour) && hour >= V.plantilla_dieta.entreno_tarde_desde_h)
    return pick("D7", "entrenas en la tarde: pre-entreno y cena post-entreno");
  if (c.eatingOut === "seguido")
    return pick(
      "D3",
      "comes afuera seguido: deja la cena libre para el restaurante",
    );
  return pick("D1", "es la estructura base del coach para un día de trabajo");
}

export function planFromTemplate(t: DietTemplate): DietPlan {
  return {
    meals: t.meals.map((m) => ({
      name: m.name,
      moment: m.moment,
      items: m.items.map(([slug, grams]) => ({ slug, grams })),
    })),
  };
}

/**
 * El respaldo sin IA: la plantilla elegida, sin lo que no come, con las
 * porciones ajustadas a sus objetivos.
 */
export function dietFromTemplate(
  template: DietTemplate,
  t: DietTargets,
  excluded: Set<string>,
): DietPlan {
  return limitSodium(
    adjustPortions(
      ensureStructure(
        swapExcluded(planFromTemplate(template), excluded),
        excluded,
      ),
      t,
    ),
    t,
    excluded,
  );
}

export { DIET_TEMPLATES };

// ---------------------------------------------------------- presentación

/** Crudo aproximado por gramo cocido (para el meal prep). */
const RAW_PER_COOKED: Record<string, number> = {
  pollo: 1.4,
  muslo_pollo: 1.35,
  res_magra: 1.35,
  tilapia: 1.25,
  salmon: 1.25,
  camarones: 1.2,
  arroz: 0.36,
  pasta: 0.42,
  frijoles: 0.4,
  lentejas: 0.4,
  garbanzos: 0.45,
  papa: 1,
  camote: 1,
  vegetales: 1.1,
};

export type PrepLine = {
  name: string;
  cookedG: number;
  rawG: number | null;
};

/** Cantidades para cocinar de una vez `days` días (Guía §5.4.3). */
export function mealPrep(plan: DietPlan, days = 3): PrepLine[] {
  const sum = new Map<string, number>();
  for (const it of plan.meals.flatMap((m) => m.items)) {
    const f = food(it.slug);
    if (f.state !== "cocido" || it.slug === "huevo") continue;
    sum.set(it.slug, (sum.get(it.slug) ?? 0) + it.grams * days);
  }
  return [...sum.entries()]
    .filter(([slug]) => slug in RAW_PER_COOKED)
    .map(([slug, g]) => ({
      name: food(slug).name,
      cookedG: round(g, -1),
      rawG:
        RAW_PER_COOKED[slug] === 1
          ? null
          : round(g * RAW_PER_COOKED[slug]!, -1),
    }))
    .sort((a, b) => b.cookedG - a.cookedG);
}

/** «Se ve alta porque ~X g vienen de cereales y legumbres» (§5.4.2). */
export function proteinNote(plan: DietPlan, t: DietTargets): string {
  const tot = planMacros(plan).p;
  const animal = animalProtein(plan);
  const plant = tot - animal;
  return `La proteína total (${fmt(tot)} g) se ve más alta que tu objetivo de ${fmt(t.proteinG)} g porque ~${fmt(plant)} g vienen de cereales, legumbres y vegetales. La que cuenta para el método es la de fuentes animales y whey: ${fmt(animal)} g (${fmt(animal / t.weightKg, 1)} g/kg).`;
}

/** Comer afuera ese mes: calorie banking (§5.4.5). */
export function eatingOutNote(t: DietTargets): string {
  const bank = round((t.calories * 0.1) / 50, 0) * 50;
  return `Para una comida afuera, guarda calorías en la semana (calorie banking): unas ${fmt(bank)} kcal menos de lunes a viernes, recortando grasas y algo de carbohidratos, nunca la proteína, te dejan ~${fmt(bank * 5)} kcal extra para el fin de semana. En el restaurante: carne o pescado a la plancha, papa o arroz, ensalada con el aderezo aparte.`;
}

/** «2 huevos», «1 scoop de whey (30 g)», «150 g de papa». */
export function describeItem({ slug, grams }: PlanItem): string {
  const f = food(slug);
  const n = grams / f.portion.g;
  const units = Number.isInteger(n * 2) ? fmt(n, n % 1 ? 1 : 0) : null;
  if (slug === "huevo" && units)
    return `${units} ${n === 1 ? "huevo" : "huevos"}`;
  if (slug === "whey" && units)
    return `${units} scoop${n === 1 ? "" : "s"} de whey (${fmt(grams)} g)`;
  return `${fmt(grams)} g de ${f.name.charAt(0).toLowerCase()}${f.name.slice(1)}`;
}
