"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { messages } from "@/i18n/es-419";
import { recordChange } from "@/lib/audit";
import { applyCorrection } from "@/features/foods/lib/corrections";
import { getUserFoodCorrections } from "@/features/foods/correction-actions";
import { scaleMacros } from "@/features/nutrition/lib/macros";
import { rescaleExtra, scaleExtra } from "@/features/nutrition/lib/extras";
import {
  addMealItemSchema,
  logMealSchema,
  createMealSchema,
  duplicateDaySchema,
  itemIdSchema,
  mealIdSchema,
  searchFoodsSchema,
  updateMealItemSchema,
  updateMealNotesSchema,
  updateMealStatusSchema,
  updateMealTimeSchema,
} from "@/features/nutrition/schemas";

const t = messages.nutrition;

export type NutritionActionResult = { error: string } | { success: true };

type FoodSearchResult = {
  id: string;
  name: string;
  brand: string | null;
  foodGroup: string;
  cookedState: string | null;
  caloriesPer100g: number;
  proteinPer100g: number;
  carbohydratePer100g: number;
  fatPer100g: number;
  fiberPer100g: number;
  portions: { id: string; label: string; grams: number }[];
  imageUrl: string | null;
  defaultServingAmount: number;
  defaultServingUnit: string;
};

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}

const fail: NutritionActionResult = { error: t.actionFailed };

export async function createMeal(
  input: unknown,
): Promise<NutritionActionResult> {
  const parsed = createMealSchema.safeParse(input);
  const { supabase, user } = await requireUser();
  if (!parsed.success || !user) return fail;

  const { error } = await supabase.from("meals").insert({
    user_id: user.id,
    date: parsed.data.date,
    meal_type: parsed.data.mealType,
    name: parsed.data.name || null,
    scheduled_time: parsed.data.scheduledTime ?? null,
  });
  if (error) return fail;
  revalidatePath("/nutricion");
  revalidatePath("/");
  return { success: true };
}

export async function updateMealStatus(
  input: unknown,
): Promise<NutritionActionResult> {
  const parsed = updateMealStatusSchema.safeParse(input);
  const { supabase, user } = await requireUser();
  if (!parsed.success || !user) return fail;

  const { data: previous } = await supabase
    .from("meals")
    .select("status, name, meal_type")
    .eq("id", parsed.data.mealId)
    .eq("user_id", user.id)
    .single();

  const { error } = await supabase
    .from("meals")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.mealId)
    .eq("user_id", user.id);
  if (error) return fail;

  await recordChange({
    actorUserId: user.id,
    action: "comida_estado_cambiado",
    entity: "meals",
    entityId: parsed.data.mealId,
    previousValues: previous ? { estado: previous.status } : null,
    newValues: {
      estado: parsed.data.status,
      comida: previous?.name ?? previous?.meal_type ?? null,
    },
    origin: "usuario",
  });

  revalidatePath("/nutricion");
  revalidatePath("/");
  return { success: true };
}

/** Cambia (o borra) el horario de una comida ya registrada. */
export async function updateMealTime(
  input: unknown,
): Promise<NutritionActionResult> {
  const parsed = updateMealTimeSchema.safeParse(input);
  const { supabase, user } = await requireUser();
  if (!parsed.success || !user) return fail;

  const { error } = await supabase
    .from("meals")
    .update({ scheduled_time: parsed.data.scheduledTime ?? null })
    .eq("id", parsed.data.mealId)
    .eq("user_id", user.id);
  if (error) return fail;
  revalidatePath("/nutricion");
  revalidatePath("/");
  return { success: true };
}

export async function updateMealNotes(
  input: unknown,
): Promise<NutritionActionResult> {
  const parsed = updateMealNotesSchema.safeParse(input);
  const { supabase, user } = await requireUser();
  if (!parsed.success || !user) return fail;

  const { error } = await supabase
    .from("meals")
    .update({ notes: parsed.data.notes || null })
    .eq("id", parsed.data.mealId)
    .eq("user_id", user.id);
  if (error) return fail;
  revalidatePath("/nutricion");
  revalidatePath("/");
  return { success: true };
}

/** Soft delete de la comida (conserva historicos referenciados). */
export async function deleteMeal(
  input: unknown,
): Promise<NutritionActionResult> {
  const parsed = mealIdSchema.safeParse(input);
  const { supabase, user } = await requireUser();
  if (!parsed.success || !user) return fail;

  const { error } = await supabase
    .from("meals")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", parsed.data.mealId)
    .eq("user_id", user.id);
  if (error) return fail;
  revalidatePath("/nutricion");
  revalidatePath("/");
  return { success: true };
}

/**
 * Inserta un alimento en una comida con su snapshot de macros. Compartido
 * por `addMealItem` y `logMeal`.
 */
async function insertMealItem(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  item: { mealId: string; foodId: string; quantityG: number },
): Promise<boolean> {
  // El snapshot se calcula en servidor desde el catalogo actual, con la
  // correccion del usuario aplicada si la tiene: registrar el dato que el
  // usuario ve es lo unico coherente (requisito 7.5).
  const [{ data: food }, corrections] = await Promise.all([
    supabase
      .from("foods")
      .select(
        "id, name, calories, protein_g, carbohydrate_g, fat_g, fiber_g, cooked_state, sodium_mg, sugar_g",
      )
      .eq("id", item.foodId)
      .single(),
    getUserFoodCorrections(userId),
  ]);
  if (!food) return false;

  const corrected = applyCorrection(
    {
      id: food.id,
      name: food.name,
      calories: Number(food.calories),
      proteinG: Number(food.protein_g),
      carbohydrateG: Number(food.carbohydrate_g),
      fatG: Number(food.fat_g),
      fiberG: Number(food.fiber_g),
      cookedState: food.cooked_state as "crudo" | "cocido" | null,
    },
    corrections.get(food.id),
  );

  const snapshot = scaleMacros(
    {
      calories: corrected.calories,
      proteinG: corrected.proteinG,
      carbohydrateG: corrected.carbohydrateG,
      fatG: corrected.fatG,
      fiberG: corrected.fiberG,
    },
    item.quantityG,
  );

  const { error } = await supabase.from("meal_items").insert({
    meal_id: item.mealId,
    food_id: item.foodId,
    quantity_g: item.quantityG,
    calories_snapshot: snapshot.calories,
    protein_snapshot: snapshot.proteinG,
    carbohydrate_snapshot: snapshot.carbohydrateG,
    fat_snapshot: snapshot.fatG,
    fiber_snapshot: snapshot.fiberG,
    sodium_snapshot_mg: scaleExtra(food.sodium_mg, item.quantityG),
    sugar_snapshot_g: scaleExtra(food.sugar_g, item.quantityG),
  });
  return !error;
}

export async function addMealItem(
  input: unknown,
): Promise<NutritionActionResult> {
  const parsed = addMealItemSchema.safeParse(input);
  const { supabase, user } = await requireUser();
  if (!parsed.success || !user) return fail;
  if (!(await insertMealItem(supabase, user.id, parsed.data))) return fail;
  revalidatePath("/nutricion");
  revalidatePath("/");
  return { success: true };
}

/**
 * Registrar lo que se comió en un solo paso: la comida, sus alimentos y su
 * estado «completada», para que sume al día desde el primer momento. Antes
 * «Agregar comida» creaba una comida vacía y sin registrar, y no quedaba
 * claro que había que llenarla después ni que no contaba.
 */
export async function logMeal(input: unknown): Promise<NutritionActionResult> {
  const parsed = logMealSchema.safeParse(input);
  const { supabase, user } = await requireUser();
  if (!parsed.success || !user) return fail;

  const { data: meal, error } = await supabase
    .from("meals")
    .insert({
      user_id: user.id,
      date: parsed.data.date,
      meal_type: parsed.data.mealType,
      name: parsed.data.name || null,
      scheduled_time: parsed.data.scheduledTime ?? null,
      extra_of_template_meal_id: parsed.data.extraOfTemplateMealId ?? null,
      source_template_meal_id: parsed.data.sourceTemplateMealId ?? null,
      status: "completada",
    })
    .select("id")
    .single();
  if (error || !meal) return fail;

  for (const item of parsed.data.items) {
    const ok = await insertMealItem(supabase, user.id, {
      mealId: meal.id,
      ...item,
    });
    if (!ok) {
      // Sin la mitad de los alimentos la comida mentiría: se deshace entera.
      await supabase.from("meals").delete().eq("id", meal.id);
      return fail;
    }
  }
  revalidatePath("/nutricion");
  revalidatePath("/");
  return { success: true };
}

export async function updateMealItemQuantity(
  input: unknown,
): Promise<NutritionActionResult> {
  const parsed = updateMealItemSchema.safeParse(input);
  const { supabase, user } = await requireUser();
  if (!parsed.success || !user) return fail;

  // Reescala el snapshot conservando la proporcion registrada
  // (el snapshot es la fuente historica, no el catalogo actual).
  const { data: item } = await supabase
    .from("meal_items")
    .select(
      "quantity_g, calories_snapshot, protein_snapshot, carbohydrate_snapshot, fat_snapshot, fiber_snapshot, sodium_snapshot_mg, sugar_snapshot_g",
    )
    .eq("id", parsed.data.itemId)
    .single();
  if (!item) return fail;

  const per100: Parameters<typeof scaleMacros>[0] = {
    calories: (Number(item.calories_snapshot) / Number(item.quantity_g)) * 100,
    proteinG: (Number(item.protein_snapshot) / Number(item.quantity_g)) * 100,
    carbohydrateG:
      (Number(item.carbohydrate_snapshot) / Number(item.quantity_g)) * 100,
    fatG: (Number(item.fat_snapshot) / Number(item.quantity_g)) * 100,
    fiberG: (Number(item.fiber_snapshot) / Number(item.quantity_g)) * 100,
  };
  const snapshot = scaleMacros(per100, parsed.data.quantityG);

  const { error } = await supabase
    .from("meal_items")
    .update({
      quantity_g: parsed.data.quantityG,
      calories_snapshot: snapshot.calories,
      protein_snapshot: snapshot.proteinG,
      carbohydrate_snapshot: snapshot.carbohydrateG,
      fat_snapshot: snapshot.fatG,
      fiber_snapshot: snapshot.fiberG,
      sodium_snapshot_mg: rescaleExtra(
        item.sodium_snapshot_mg,
        Number(item.quantity_g),
        parsed.data.quantityG,
      ),
      sugar_snapshot_g: rescaleExtra(
        item.sugar_snapshot_g,
        Number(item.quantity_g),
        parsed.data.quantityG,
      ),
    })
    .eq("id", parsed.data.itemId);
  if (error) return fail;
  revalidatePath("/nutricion");
  revalidatePath("/");
  return { success: true };
}

export async function deleteMealItem(
  input: unknown,
): Promise<NutritionActionResult> {
  const parsed = itemIdSchema.safeParse(input);
  const { supabase, user } = await requireUser();
  if (!parsed.success || !user) return fail;

  const { error } = await supabase
    .from("meal_items")
    .delete()
    .eq("id", parsed.data.itemId);
  if (error) return fail;
  revalidatePath("/nutricion");
  revalidatePath("/");
  return { success: true };
}

/** Duplica una comida con sus items (snapshots incluidos) en el mismo dia. */
export async function copyMeal(input: unknown): Promise<NutritionActionResult> {
  const parsed = mealIdSchema.safeParse(input);
  const { supabase, user } = await requireUser();
  if (!parsed.success || !user) return fail;

  const { data: meal } = await supabase
    .from("meals")
    .select("date, meal_type, name, meal_items(*)")
    .eq("id", parsed.data.mealId)
    .eq("user_id", user.id)
    .is("deleted_at", null)
    .single();
  if (!meal) return fail;

  const { data: created, error: mealError } = await supabase
    .from("meals")
    .insert({
      user_id: user.id,
      date: meal.date,
      meal_type: meal.meal_type,
      name: meal.name,
    })
    .select("id")
    .single();
  if (mealError || !created) return fail;

  if ((meal.meal_items ?? []).length > 0) {
    const { error: itemsError } = await supabase.from("meal_items").insert(
      (meal.meal_items ?? []).map((item) => ({
        meal_id: created.id,
        food_id: item.food_id,
        quantity_g: item.quantity_g,
        calories_snapshot: item.calories_snapshot,
        protein_snapshot: item.protein_snapshot,
        carbohydrate_snapshot: item.carbohydrate_snapshot,
        fat_snapshot: item.fat_snapshot,
        fiber_snapshot: item.fiber_snapshot,
        sodium_snapshot_mg: item.sodium_snapshot_mg,
        sugar_snapshot_g: item.sugar_snapshot_g,
      })),
    );
    if (itemsError) return fail;
  }
  revalidatePath("/nutricion");
  revalidatePath("/");
  return { success: true };
}

/** Copia todas las comidas (con items) de un dia a otro. */
export async function duplicateDay(
  input: unknown,
): Promise<NutritionActionResult> {
  const parsed = duplicateDaySchema.safeParse(input);
  const { supabase, user } = await requireUser();
  if (!parsed.success || !user) return fail;

  const { data: meals } = await supabase
    .from("meals")
    .select("meal_type, name, meal_items(*)")
    .eq("user_id", user.id)
    .eq("date", parsed.data.fromDate)
    .is("deleted_at", null);
  if (!meals || meals.length === 0) {
    return { error: t.duplicateYesterdayEmpty };
  }

  for (const meal of meals) {
    const { data: created, error: mealError } = await supabase
      .from("meals")
      .insert({
        user_id: user.id,
        date: parsed.data.toDate,
        meal_type: meal.meal_type,
        name: meal.name,
      })
      .select("id")
      .single();
    if (mealError || !created) return fail;

    if ((meal.meal_items ?? []).length > 0) {
      const { error: itemsError } = await supabase.from("meal_items").insert(
        (meal.meal_items ?? []).map((item) => ({
          meal_id: created.id,
          food_id: item.food_id,
          quantity_g: item.quantity_g,
          calories_snapshot: item.calories_snapshot,
          protein_snapshot: item.protein_snapshot,
          carbohydrate_snapshot: item.carbohydrate_snapshot,
          fat_snapshot: item.fat_snapshot,
          fiber_snapshot: item.fiber_snapshot,
          sodium_snapshot_mg: item.sodium_snapshot_mg,
          sugar_snapshot_g: item.sugar_snapshot_g,
        })),
      );
      if (itemsError) return fail;
    }
  }
  revalidatePath("/nutricion");
  revalidatePath("/");
  return { success: true };
}

/** Busqueda de alimentos del catalogo con sus porciones domesticas. */
export async function searchFoods(
  input: unknown,
): Promise<{ error: string } | { results: FoodSearchResult[] }> {
  const parsed = searchFoodsSchema.safeParse(input);
  const { supabase, user } = await requireUser();
  if (!parsed.success || !user) return { error: t.actionFailed };

  const [{ data, error }, corrections] = await Promise.all([
    supabase
      .from("foods")
      .select(
        "id, name, brand, food_group, cooked_state, calories, protein_g, carbohydrate_g, fat_g, fiber_g, image_url, serving_amount, serving_unit, food_portions(id, label, grams)",
      )
      .ilike("name", `%${parsed.data.term}%`)
      .is("deleted_at", null)
      .order("name")
      .limit(20),
    getUserFoodCorrections(user.id),
  ]);
  if (error) return { error: t.actionFailed };

  /*
    La misma corrección que aplica `insertMealItem` al registrar: lo que la
    lista muestra tiene que ser exactamente lo que se registra (D-E2E-03).
  */
  return {
    results: (data ?? []).map((food) => {
      const corrected = applyCorrection(
        {
          id: food.id,
          name: food.name,
          calories: Number(food.calories),
          proteinG: Number(food.protein_g),
          carbohydrateG: Number(food.carbohydrate_g),
          fatG: Number(food.fat_g),
          fiberG: Number(food.fiber_g),
          cookedState: food.cooked_state as "crudo" | "cocido" | null,
        },
        corrections.get(food.id),
      );
      return {
        id: food.id,
        name: corrected.name,
        brand: food.brand,
        foodGroup: food.food_group,
        cookedState: corrected.cookedState,
        caloriesPer100g: corrected.calories,
        proteinPer100g: corrected.proteinG,
        carbohydratePer100g: corrected.carbohydrateG,
        fatPer100g: corrected.fatG,
        fiberPer100g: corrected.fiberG,
        portions: (food.food_portions ?? []).map((portion) => ({
          id: portion.id,
          label: portion.label,
          grams: Number(portion.grams),
        })),
        imageUrl: food.image_url,
        defaultServingAmount: Number(food.serving_amount ?? 100),
        defaultServingUnit: food.serving_unit ?? "g",
      };
    }),
  };
}
