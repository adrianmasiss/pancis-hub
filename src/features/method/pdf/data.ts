import type { createClient } from "@/lib/supabase/server";
import {
  eatingOutNote,
  mealPrep,
  SUBSTITUTES,
  SWAP_BY,
  type DietPlan,
  type PrepLine,
} from "@/features/method/lib/diet";
import { FOOD_BY_SLUG, METHOD_FOODS } from "@/features/method/lib/foods";
import { PHASE_LABELS, type MethodPhase } from "@/features/method/lib/targets";

type Supa = Awaited<ReturnType<typeof createClient>>;

export type PdfItem = {
  name: string;
  grams: number;
  kcal: number;
  p: number;
  c: number;
  f: number;
};

export type PdfMeal = {
  name: string;
  time: string | null;
  items: PdfItem[];
  kcal: number;
  p: number;
  c: number;
  f: number;
};

export type PdfEquivalence = {
  role: string;
  /** Qué se mantiene al cambiar: «misma proteína», «mismos carbohidratos»… */
  keeps: string;
  options: { name: string; grams: number }[];
};

/** Todo lo que lleva el PDF del plan (Guía §5.4). */
export type PlanPdfData = {
  person: string | null;
  planName: string;
  date: string;
  phase: string | null;
  targets: { kcal: number; p: number; c: number; f: number } | null;
  weightKg: number | null;
  meals: PdfMeal[];
  totals: {
    kcal: number;
    p: number;
    c: number;
    f: number;
    fiber: number;
    fatPct: number;
  };
  /** Fibra recomendada: 15–20 g por cada 1000 kcal. */
  fiberRange: [number, number];
  proteinNote: string | null;
  prep: PrepLine[];
  equivalences: PdfEquivalence[];
  eatingOut: string | null;
};

const MEAL_LABEL: Record<string, string> = {
  desayuno: "Desayuno",
  almuerzo: "Almuerzo",
  cena: "Cena",
  snack: "Merienda",
  otro: "Comida",
};

const ROLE_LABEL: Record<string, [string, string]> = {
  proteina: ["Proteínas", "misma proteína"],
  carbo: ["Carbohidratos", "mismos carbohidratos"],
  grasa: ["Grasas", "misma grasa"],
  fruta: ["Frutas", "mismos carbohidratos"],
};

const METHOD_BY_ID = new Map(METHOD_FOODS.map((f) => [f.id, f]));

const norm = (x: string) =>
  x
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

/**
 * El alimento del método que corresponde a uno de la biblioteca, por nombre
 * («Arroz blanco» es el arroz cocido del método). Solo si las kcal por 100 g
 * se parecen (±35 %): así «arroz crudo» no se confunde con el cocido y las
 * cantidades para cocinar no salen al triple.
 */
export function methodFoodFor(
  id: string,
  name: string,
  kcal100: number,
): (typeof METHOD_FOODS)[number] | null {
  const byId = METHOD_BY_ID.get(id);
  if (byId) return byId;
  const first = norm(name).split(/\s+/)[0] ?? "";
  if (first.length < 3) return null;
  const candidates = [
    ...METHOD_FOODS.filter((f) => norm(f.name).split(/\s+/)[0] === first),
    ...METHOD_FOODS.filter((f) => f.keywords.some((k) => norm(k) === first)),
  ];
  return (
    candidates.find(
      (f) =>
        kcal100 > 0 &&
        Math.abs(f.per100.kcal - kcal100) <= f.per100.kcal * 0.35,
    ) ?? null
  );
}
const r = (n: number) => Math.round(n);
const fmt = (n: number) => Math.round(n).toLocaleString("es-ES");

/**
 * Lee el plan activo con sus metas. Devuelve null si no hay plan activo.
 * Los alimentos del Método AMS (por id) dan las cantidades para cocinar y
 * las equivalencias; los demás solo cuentan en la tabla.
 */
export async function loadPlanPdfData(
  supabase: Supa,
  userId: string,
): Promise<PlanPdfData | null> {
  const [{ data: template }, { data: profile }, { data: target }, { data: w }] =
    await Promise.all([
      supabase
        .from("diet_templates")
        .select(
          "name, diet_template_meals(name, meal_type, order_index, scheduled_time, diet_template_items(food_id, quantity_g, foods(name, food_group, calories, protein_g, carbohydrate_g, fat_g, fiber_g)))",
        )
        .eq("user_id", userId)
        .eq("is_active", true)
        .maybeSingle(),
      supabase
        .from("profiles")
        .select("display_name, timezone")
        .eq("id", userId)
        .maybeSingle(),
      supabase
        .from("nutrition_targets")
        .select(
          "calories, protein_g, carbohydrate_g, fat_g, calculation_inputs",
        )
        .eq("user_id", userId)
        .eq("status", "active")
        .maybeSingle(),
      supabase
        .from("body_measurements")
        .select("weight_kg")
        .eq("user_id", userId)
        .not("weight_kg", "is", null)
        .order("measured_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);
  if (!template) return null;

  const methodPlan: DietPlan = { meals: [] };
  let fiber = 0;
  let animalP = 0;
  const meals: PdfMeal[] = [...(template.diet_template_meals ?? [])]
    .sort((a, b) => a.order_index - b.order_index)
    .map((m) => {
      const items: PdfItem[] = [];
      const methodItems: DietPlan["meals"][number]["items"] = [];
      for (const it of m.diet_template_items ?? []) {
        const g = Number(it.quantity_g);
        const f = it.foods;
        const per = (v: number | null | undefined) =>
          (Number(v ?? 0) * g) / 100;
        const item = {
          name: f?.name ?? "Alimento",
          grams: g,
          kcal: per(f?.calories),
          p: per(f?.protein_g),
          c: per(f?.carbohydrate_g),
          f: per(f?.fat_g),
        };
        items.push(item);
        fiber += per(f?.fiber_g);
        const method = methodFoodFor(
          it.food_id,
          f?.name ?? "",
          Number(f?.calories ?? 0),
        );
        if (method) methodItems.push({ slug: method.slug, grams: g });
        // Proteína que cuenta para el método: animal o whey.
        if (
          method
            ? method.animal
            : f?.food_group === "proteina" || f?.food_group === "lacteo"
        )
          animalP += item.p;
      }
      methodPlan.meals.push({
        name: m.name ?? "",
        moment: "almuerzo",
        items: methodItems,
      });
      const sum = (k: "kcal" | "p" | "c" | "f") =>
        items.reduce((s, x) => s + x[k], 0);
      return {
        name: m.name ?? MEAL_LABEL[m.meal_type] ?? "Comida",
        time: m.scheduled_time ? m.scheduled_time.slice(0, 5) : null,
        items,
        kcal: sum("kcal"),
        p: sum("p"),
        c: sum("c"),
        f: sum("f"),
      };
    });

  const tot = (k: "kcal" | "p" | "c" | "f") =>
    meals.reduce((s, m) => s + m[k], 0);
  const totals = {
    kcal: tot("kcal"),
    p: tot("p"),
    c: tot("c"),
    f: tot("f"),
    fiber,
    fatPct: tot("kcal") ? (tot("f") * 9 * 100) / tot("kcal") : 0,
  };

  const inputs = target?.calculation_inputs as { phase?: MethodPhase } | null;
  const weightKg = w?.weight_kg ? Number(w.weight_kg) : null;
  const targets = target
    ? {
        kcal: target.calories,
        p: Number(target.protein_g),
        c: Number(target.carbohydrate_g),
        f: Number(target.fat_g),
      }
    : null;

  // §5.4.2: la nota solo hace falta cuando la proteína total se ve alta.
  const proteinNote =
    targets && totals.p > targets.p * 1.1
      ? `La proteína total (${fmt(totals.p)} g) se ve más alta que tu objetivo de ${fmt(targets.p)} g porque ~${fmt(totals.p - animalP)} g vienen de cereales, legumbres y vegetales. La que cuenta para el método es la de fuentes animales y whey: ${fmt(animalP)} g${weightKg ? ` (${(animalP / weightKg).toLocaleString("es-ES", { maximumFractionDigits: 1 })} g/kg)` : ""}.`
      : null;

  return {
    person: profile?.display_name ?? null,
    planName: template.name,
    date: new Date().toLocaleDateString("es-ES", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: profile?.timezone ?? "America/Costa_Rica",
    }),
    phase: inputs?.phase ? (PHASE_LABELS[inputs.phase] ?? null) : null,
    targets,
    weightKg,
    meals,
    totals,
    fiberRange: [r((totals.kcal * 15) / 1000), r((totals.kcal * 20) / 1000)],
    proteinNote,
    prep: mealPrep(methodPlan, 3),
    equivalences: equivalences(methodPlan),
    eatingOut: targets
      ? eatingOutNote({
          calories: targets.kcal,
          proteinG: targets.p,
          carbohydrateG: targets.c,
          fatG: targets.f,
          weightKg: weightKg ?? 70,
        })
      : null,
  };
}

/**
 * Equivalencias para cambiar sin recalcular (§5.4.4): por cada papel que
 * tiene el plan, el alimento que más pesa y lo que lo reemplaza con el mismo
 * macro principal (la tabla de equivalencias del método).
 */
export function equivalences(plan: DietPlan): PdfEquivalence[] {
  const items = plan.meals.flatMap((m) => m.items);
  return Object.entries(ROLE_LABEL).flatMap(([role, [label, keeps]]) => {
    const ofRole = items
      .map((it) => ({ it, f: FOOD_BY_SLUG.get(it.slug)! }))
      .filter(({ f }) => f.role === role);
    if (!ofRole.length) return [];
    const macro = SWAP_BY[role as keyof typeof SWAP_BY];
    // Referencia: el que más aporta de ese macro (no el que más pesa).
    const give = (x: (typeof ofRole)[number]) =>
      (x.f.per100[macro] * x.it.grams) / 100;
    const ref = ofRole.sort((a, b) => give(b) - give(a))[0]!;
    const amount = (ref.f.per100[macro] * ref.it.grams) / 100;
    const options = SUBSTITUTES[role as keyof typeof SUBSTITUTES]
      .filter((slug) => slug !== ref.f.slug)
      .flatMap((slug) => {
        const s = FOOD_BY_SLUG.get(slug);
        if (!s || s.per100[macro] <= 0) return [];
        const grams = Math.round(((amount / s.per100[macro]) * 100) / 5) * 5;
        return grams > 0 && grams <= 600 ? [{ name: s.name, grams }] : [];
      })
      .slice(0, 5);
    return [
      {
        role: label,
        keeps,
        options: [{ name: ref.f.name, grams: ref.it.grams }, ...options],
      },
    ];
  });
}
