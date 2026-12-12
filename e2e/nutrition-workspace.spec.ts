import { expect as baseExpect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import {
  adminClient,
  completeOnboarding,
  seedActiveDiet,
  seedNutritionTarget,
  readSeededDietIds,
  readLoggedPlanMeals,
} from "./helpers/seed";

const expect = baseExpect.configure({ timeout: 20_000 });

// Solo cuentas desechables contra el Supabase local.
const env = readFileSync(".env.local", "utf8");
const url = env.match(/^NEXT_PUBLIC_SUPABASE_URL=(.*)$/m)?.[1]?.trim();
if (!url || !["localhost", "127.0.0.1"].includes(new URL(url).hostname))
  throw new Error("Esta prueba requiere Supabase local.");
const email = `e2e-nutrition-workspace-${Date.now()}@pancis.local`;
const password = "nutrition-workspace-e2e-2026";
let userId = "";
let templateId = "";
let templateMealId = "";
let templateItemId = "";
const date = new Date().toISOString().slice(0, 10);

test.beforeAll(async () => {
  const admin = adminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error || !data.user)
    throw error ?? new Error("No se pudo crear la cuenta de prueba");
  userId = data.user.id;
  await completeOnboarding(userId);
  templateId = await seedActiveDiet(userId);
  ({ templateMealId, templateItemId } = await readSeededDietIds(templateId));
  await seedNutritionTarget(userId, date);
  const { data: foods } = await admin
    .from("foods")
    .select("id")
    .is("deleted_at", null)
    // Solo del catálogo: los alimentos propios de otra usuaria no se ven.
    .is("owner_user_id", null)
    .limit(5);
  for (const [index, name, mealType, time] of [
    [1, "Media mañana", "snack", "10:30"],
    [2, "Almuerzo", "almuerzo", "13:00"],
    [3, "Merienda", "snack", "16:30"],
    [4, "Cena", "cena", "20:00"],
  ] as const) {
    const { data: meal, error: mealError } = await admin
      .from("diet_template_meals")
      .insert({
        template_id: templateId,
        name,
        meal_type: mealType,
        order_index: index,
        scheduled_time: time,
      })
      .select("id")
      .single();
    if (mealError) throw mealError;
    const { error: itemError } = await admin
      .from("diet_template_items")
      .insert({
        template_meal_id: meal!.id,
        food_id: foods![index]!.id,
        quantity_g: 100 + index * 20,
      });
    if (itemError) throw itemError;
  }
});

test.afterAll(async () => {
  if (userId) await adminClient().auth.admin.deleteUser(userId);
});

test("compara, sustituye solo un día, registra y conserva el plan habitual", async ({
  page,
}) => {
  test.setTimeout(150_000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/login");
  await page.getByLabel("Correo o usuario").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page).toHaveURL("/", { timeout: 20_000 });
  await page.goto(`/nutricion?fecha=${date}`);
  await expect(
    page.getByRole("heading", { name: "Mi plan de comidas" }),
  ).toBeVisible();
  const breakfast = page.getByRole("listitem", {
    name: "Desayuno",
    exact: true,
  });
  await expect(
    breakfast.getByRole("heading", { name: "Desayuno", exact: true }),
  ).toBeVisible();
  const overview = page.getByRole("region", { name: "Resumen del día" });
  await expect(overview.getByText("0 comidas registradas")).toBeVisible();
  await expect(
    overview
      .getByRole("list", { name: "Macronutrientes" })
      .getByRole("listitem"),
  ).toHaveCount(4);
  await expect(page.getByText("0 de 5 completadas")).toBeVisible();
  await expect(
    breakfast.getByText("Avena en hojuelas", { exact: true }),
  ).toBeVisible();

  // El resumen va antes que las comidas y nada se desborda a lo ancho.
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(
      page.getByRole("button", { name: "Comparar — Desayuno", exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    const summaryBox = await overview.boundingBox();
    const mealsBox = await page
      .getByRole("heading", { name: "Mi plan de comidas" })
      .boundingBox();
    expect(summaryBox!.y + summaryBox!.height).toBeLessThanOrEqual(mealsBox!.y);
    if (width === 390 || width === 1440)
      await page.screenshot({
        path: test.info().outputPath(`nutricion-${width}.png`),
        fullPage: true,
      });
  }

  // Comparar es una vista previa: muestra la comida y no cambia el plan.
  await page.getByRole("button", { name: "Comparar — Desayuno" }).click();
  let dialog = page.getByRole("dialog", { name: "Comparar comida" });
  await expect(dialog.getByText(/sin cambiar tu plan/)).toBeVisible();
  await expect(
    dialog.getByRole("heading", { name: "Avena en hojuelas" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);

  // Sustituir solo hoy: el plan habitual queda igual.
  const admin = adminClient();
  const { data: original } = await admin
    .from("diet_template_items")
    .select("food_id,quantity_g")
    .eq("id", templateItemId)
    .single();
  await breakfast
    .getByRole("button", { name: "Intercambiar — Avena en hojuelas" })
    .click();
  dialog = page.getByRole("dialog", { name: "Comparar alimentos" });
  await expect(dialog.getByText(`Solo para ${date}`)).toBeVisible();
  await dialog
    .getByRole("region", { name: "Elegir alternativa" })
    .getByRole("listitem")
    .nth(1)
    .getByRole("button")
    .click();
  const confirmation = dialog.getByRole("button", {
    name: "Sustituir solo este día",
    exact: true,
  });
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await confirmation.scrollIntoViewIfNeeded();
    await expect(confirmation).toBeInViewport();
    await page.screenshot({
      path: test.info().outputPath(`sustituir-${width}.png`),
      fullPage: false,
    });
  }
  await confirmation.click();
  await expect(dialog).toHaveCount(0);
  await expect(
    breakfast.getByText("En lugar de Avena en hojuelas"),
  ).toBeVisible();
  const { data: unchanged } = await admin
    .from("diet_template_items")
    .select("food_id,quantity_g")
    .eq("id", templateItemId)
    .single();
  expect(unchanged).toEqual(original);
  await page.reload();
  await expect(
    breakfast.getByText("En lugar de Avena en hojuelas"),
  ).toBeVisible();

  // Plan habitual: aquí sí se cambia la plantilla, y no se registran comidas.
  await page
    .getByRole("navigation", { name: "Qué estás viendo" })
    .getByRole("link", { name: "Plan habitual", exact: true })
    .click();
  await expect(page).toHaveURL(/vista=plan/, { timeout: 20_000 });
  await expect(
    breakfast.getByText("Avena en hojuelas", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("switch", { name: /Marcar como comida/ }),
  ).toHaveCount(0);
  await breakfast
    .getByRole("button", { name: "Intercambiar — Avena en hojuelas" })
    .click();
  dialog = page.getByRole("dialog", { name: "Comparar alimentos" });
  await expect(dialog.getByText("En tu plan habitual")).toBeVisible();
  await dialog
    .getByRole("region", { name: "Elegir alternativa" })
    .getByRole("listitem")
    .nth(1)
    .getByRole("button")
    .click();
  await dialog
    .getByRole("button", { name: "Sustituir en mi plan", exact: true })
    .click();
  await expect(dialog).toHaveCount(0);
  await expect
    .poll(async () => {
      const { data } = await admin
        .from("diet_template_items")
        .select("food_id")
        .eq("id", templateItemId)
        .single();
      return data?.food_id;
    })
    .not.toBe(original?.food_id);

  // De vuelta en Hoy: marcar el desayuno lo registra una sola vez.
  await page
    .getByRole("navigation", { name: "Qué estás viendo" })
    .getByRole("link", { name: "Hoy", exact: true })
    .click();
  await page
    .getByRole("switch", { name: "Marcar como comida — Desayuno" })
    .click();
  await expect(overview.getByText(/1 comida registrada/)).toBeVisible();
  await expect(
    page.getByRole("switch", { name: "Registrada — Desayuno" }),
  ).toBeChecked();
  await expect(
    page.getByRole("heading", { name: "Media mañana", exact: true }),
  ).toBeVisible();
  const logged = await readLoggedPlanMeals({ userId, templateMealId, date });
  expect(logged).toHaveLength(1);
  expect(logged[0]!.status).toBe("completada_con_cambios");
  await page.reload();
  await expect(overview.getByText(/1 comida registrada/)).toBeVisible();

  const sections = page.getByRole("navigation", {
    name: "Secciones de nutrición",
  });
  await sections.getByRole("link", { name: "Historial", exact: true }).click();
  await expect(
    page
      .getByRole("term")
      .filter({ hasText: "Comidas registradas" })
      .locator("xpath=following-sibling::*[1]"),
  ).toHaveText("1");
  await sections.getByRole("link", { name: "Biblioteca", exact: true }).click();
  await expect(
    sections.getByRole("link", { name: "Biblioteca", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await sections
    .getByRole("link", { name: "Comparar comida", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Antes de cambiar, compara" }),
  ).toBeVisible();
  await page.setViewportSize({ width: 390, height: 900 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);

  // Sin dieta activa no se fabrican consumo ni comidas de muestra.
  await admin
    .from("diet_templates")
    .update({ is_active: false })
    .eq("id", templateId);
  await page.goto("/nutricion?fecha=2026-01-01");
  await expect(
    page.getByRole("heading", { name: "Todavía no tienes un plan" }),
  ).toBeVisible();
  await expect(
    page.getByRole("switch", { name: /Marcar como comida/ }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Importar mi dieta", exact: true }),
  ).toHaveAttribute("href", "/nutricion/dieta");
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    if (width === 390 || width === 1440)
      await page.screenshot({
        path: test.info().outputPath(`sin-dieta-${width}.png`),
        fullPage: true,
      });
  }
  expect(errors).toEqual([]);
});
