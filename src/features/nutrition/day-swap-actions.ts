"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { messages } from "@/i18n/es-419";
import { recordChange } from "@/lib/audit";

/**
 * Sustituciones del plan validas para un solo dia.
 *
 * Se separan a proposito de swapDietTemplateItem, que reescribe el plan. Aqui
 * el plan no se toca: se anota que hoy, en lugar de un alimento, va otro. Al
 * dia siguiente el plan reaparece como estaba.
 */

const daySwapSchema = z.object({
  templateItemId: z.uuid(),
  date: z.iso.date(),
  quantityG: z.number().positive().max(5000),
  /** Alimento de la biblioteca. Excluyente con el bloque externo. */
  foodId: z.uuid().optional(),
  /** Sustituto fuera de la biblioteca, con macros ya resueltos. */
  external: z
    .object({
      name: z.string().trim().min(1).max(120),
      calories: z.number().min(0),
      proteinG: z.number().min(0),
      carbohydrateG: z.number().min(0),
      fatG: z.number().min(0),
    })
    .optional(),
});

export type DaySwapInput = z.infer<typeof daySwapSchema>;

export async function swapDietItemForDay(
  input: DaySwapInput,
): Promise<{ error?: string }> {
  const parsed = daySwapSchema.safeParse(input);
  if (!parsed.success) return { error: messages.common.genericError };

  const { templateItemId, date, quantityG, foodId, external } = parsed.data;
  if (!foodId && !external) return { error: messages.common.genericError };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: messages.common.genericError };

  // Lo que había antes, para el historial: la sustitución previa de ese día
  // si la hay; si no, el alimento del plan. RLS limita ambas a lo propio.
  const [{ data: planItem }, { data: previousSwap }, { data: newFood }] =
    await Promise.all([
      supabase
        .from("diet_template_items")
        .select("quantity_g, foods(name)")
        .eq("id", templateItemId)
        .maybeSingle(),
      supabase
        .from("diet_item_day_swaps")
        .select("quantity_g, external_name, omitted, foods(name)")
        .eq("user_id", user.id)
        .eq("template_item_id", templateItemId)
        .eq("date", date)
        .maybeSingle(),
      foodId
        ? supabase.from("foods").select("name").eq("id", foodId).maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

  // upsert sobre (user_id, template_item_id, date): sustituir dos veces el
  // mismo dia reemplaza la anterior en vez de acumular filas.
  const { error } = await supabase.from("diet_item_day_swaps").upsert(
    {
      user_id: user.id,
      template_item_id: templateItemId,
      date,
      quantity_g: quantityG,
      food_id: foodId ?? null,
      external_name: external?.name ?? null,
      external_calories: external?.calories ?? null,
      external_protein_g: external?.proteinG ?? null,
      external_carbohydrate_g: external?.carbohydrateG ?? null,
      external_fat_g: external?.fatG ?? null,
      source: foodId ? "biblioteca" : "asistente",
      // Sustituir un alimento omitido lo vuelve a contar.
      omitted: false,
    },
    { onConflict: "user_id,template_item_id,date" },
  );

  if (error) return { error: messages.common.genericError };

  // «Todo cambio queda registrado» (/historial), también el de solo hoy
  // (D-E2E-05). Nunca lanza: si el registro falla, la sustitución vale.
  const previous =
    previousSwap && !previousSwap.omitted
      ? {
          alimento:
            previousSwap.external_name ?? previousSwap.foods?.name ?? null,
          cantidad_g: Number(previousSwap.quantity_g),
        }
      : planItem
        ? {
            alimento: planItem.foods?.name ?? null,
            cantidad_g: Number(planItem.quantity_g),
          }
        : null;
  await recordChange({
    actorUserId: user.id,
    action: "alimento_sustituido_por_dia",
    entity: "diet_item_day_swaps",
    entityId: templateItemId,
    previousValues: previous,
    newValues: {
      alimento: external?.name ?? newFood?.name ?? null,
      cantidad_g: quantityG,
      fecha: date,
    },
    reason: messages.nutrition.daySwapReason,
    origin: foodId ? "usuario" : "ia",
  });

  revalidatePath("/");
  revalidatePath("/nutricion");
  return {};
}

/**
 * «Hoy no me lo comí»: omite un alimento del plan SOLO en esta fecha. Se
 * guarda como excepción del día con el alimento y la cantidad originales, así
 * que el plan no se toca y deshacerlo es borrar la fila
 * (`undoDietItemDaySwap`), igual que con una sustitución.
 */
export async function omitDietItemForDay(input: {
  templateItemId: string;
  date: string;
}): Promise<{ error?: string }> {
  const parsed = z
    .object({ templateItemId: z.uuid(), date: z.iso.date() })
    .safeParse(input);
  if (!parsed.success) return { error: messages.common.genericError };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: messages.common.genericError };

  // RLS limita la lectura a la dieta propia: si no aparece, no es suya.
  const { data: item } = await supabase
    .from("diet_template_items")
    .select("food_id, quantity_g")
    .eq("id", parsed.data.templateItemId)
    .maybeSingle();
  if (!item) return { error: messages.common.genericError };

  const { error } = await supabase.from("diet_item_day_swaps").upsert(
    {
      user_id: user.id,
      template_item_id: parsed.data.templateItemId,
      date: parsed.data.date,
      food_id: item.food_id,
      quantity_g: item.quantity_g,
      external_name: null,
      external_calories: null,
      external_protein_g: null,
      external_carbohydrate_g: null,
      external_fat_g: null,
      source: "biblioteca",
      omitted: true,
    },
    { onConflict: "user_id,template_item_id,date" },
  );
  if (error) return { error: messages.common.genericError };

  revalidatePath("/");
  revalidatePath("/nutricion");
  return {};
}

/**
 * Quitar o devolver un alimento del dia SIN perder lo que ya se cambio de el.
 * A diferencia de `omitDietItemForDay`, que pisa la fila con el original,
 * aqui una sustitucion previa se conserva y solo cambia `omitted`: al
 * devolverlo vuelve con el sustituto. Si la fila era solo la omision (mismo
 * alimento y cantidad del plan), devolverlo la borra.
 */
export async function setDietItemOmittedForDay(input: {
  templateItemId: string;
  date: string;
  omitted: boolean;
}): Promise<{ error?: string }> {
  const parsed = z
    .object({
      templateItemId: z.uuid(),
      date: z.iso.date(),
      omitted: z.boolean(),
    })
    .safeParse(input);
  if (!parsed.success) return { error: messages.common.genericError };
  const { templateItemId, date, omitted } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: messages.common.genericError };

  // RLS limita la lectura a la dieta propia: si no aparece, no es suya.
  const [{ data: item }, { data: swap }] = await Promise.all([
    supabase
      .from("diet_template_items")
      .select("food_id, quantity_g")
      .eq("id", templateItemId)
      .maybeSingle(),
    supabase
      .from("diet_item_day_swaps")
      .select("food_id, quantity_g, external_name")
      .eq("user_id", user.id)
      .eq("template_item_id", templateItemId)
      .eq("date", date)
      .maybeSingle(),
  ]);
  if (!item) return { error: messages.common.genericError };

  if (!swap) {
    // Sin cambio previo: quitarlo es lo mismo de siempre; devolverlo, nada.
    return omitted ? omitDietItemForDay({ templateItemId, date }) : {};
  }

  const soloOmision =
    !swap.external_name &&
    swap.food_id === item.food_id &&
    Number(swap.quantity_g) === Number(item.quantity_g);

  const { error } =
    !omitted && soloOmision
      ? await supabase
          .from("diet_item_day_swaps")
          .delete()
          .eq("user_id", user.id)
          .eq("template_item_id", templateItemId)
          .eq("date", date)
      : await supabase
          .from("diet_item_day_swaps")
          .update({ omitted })
          .eq("user_id", user.id)
          .eq("template_item_id", templateItemId)
          .eq("date", date);
  if (error) return { error: messages.common.genericError };

  revalidatePath("/");
  revalidatePath("/nutricion");
  return {};
}

/** Deshace la sustitucion del dia y devuelve el alimento original al plan. */
export async function undoDietItemDaySwap(input: {
  templateItemId: string;
  date: string;
}): Promise<{ error?: string }> {
  const parsed = z
    .object({ templateItemId: z.uuid(), date: z.iso.date() })
    .safeParse(input);
  if (!parsed.success) return { error: messages.common.genericError };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: messages.common.genericError };

  const { error } = await supabase
    .from("diet_item_day_swaps")
    .delete()
    .eq("user_id", user.id)
    .eq("template_item_id", parsed.data.templateItemId)
    .eq("date", parsed.data.date);

  if (error) return { error: messages.common.genericError };

  revalidatePath("/");
  revalidatePath("/nutricion");
  return {};
}
