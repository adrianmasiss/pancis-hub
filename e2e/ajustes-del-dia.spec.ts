import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import {
  adminClient,
  completeOnboarding,
  seedNutritionTarget,
} from "./helpers/seed";

const url = readFileSync(".env.local", "utf8")
  .match(/^NEXT_PUBLIC_SUPABASE_URL=(.*)$/m)?.[1]
  ?.trim();
if (!url || !["localhost", "127.0.0.1"].includes(new URL(url).hostname))
  throw new Error("Solo Supabase local");

/**
 * Paso 4 · §4.6: «Tomé alcohol» y «Hice deporte extra» en Hoy cambian solo
 * las metas del día y muestran el cambio; el objetivo guardado no se toca.
 */
test("ajustes de hoy: alcohol y deporte extra cambian solo las metas del día", async ({
  page,
}) => {
  const db = adminClient();
  const email = `e2e-ajuste-dia-${Date.now()}@pancis.local`;
  const password = "test-ajuste-dia-2026";
  const { data, error } = await db.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error || !data.user) throw error ?? new Error("No user");
  const userId = data.user.id;
  try {
    await completeOnboarding(userId);
    await seedNutritionTarget(userId, "2026-01-01");
    const { error: pesoError } = await db.from("body_measurements").insert({
      user_id: userId,
      measured_at: "2026-12-01T12:00:00Z",
      weight_kg: 70,
    });
    if (pesoError) throw pesoError;
    await page.goto("/login");
    await page.getByLabel("Correo o usuario").fill(email);
    await page.getByLabel("Contraseña", { exact: true }).fill(password);
    await page
      .getByRole("button", { name: "Iniciar sesión", exact: true })
      .click();
    await expect(page).toHaveURL("/", { timeout: 20000 });

    const card = page.locator(".day-adjust");
    await expect(card).toContainText("tu plan no se toca");

    // Dos latas de 355 ml al 4,5 %: 25,2 g → 176 kcal.
    await card.getByRole("button", { name: "Tomé alcohol" }).click();
    const alcohol = page.getByRole("dialog", { name: "Tomé alcohol" });
    await alcohol.getByLabel("Cada una").fill("355");
    await alcohol.getByRole("spinbutton", { name: "Alcohol" }).fill("4.5");
    await alcohol.getByLabel("Cuántas").fill("2");
    await expect(alcohol).toContainText("25,2 g de alcohol · 176 kcal");
    await alcohol
      .getByRole("button", { name: "Ajustar mis metas de hoy" })
      .click();
    await expect(alcohol).toBeHidden();
    const cambios = card.getByRole("list", {
      name: "Cambio en tus metas de hoy",
    });
    await expect(cambios).toContainText("Calorías de comida");
    await expect(cambios).toContainText("2000 → 1824 kcal");
    await expect(card).toContainText("nunca de la proteína");

    // Pádel 60 min: se suma el punto medio del 50–75 %, en carbohidratos.
    await card.getByRole("button", { name: "Hice deporte extra" }).click();
    const extra = page.getByRole("dialog", { name: "Hice deporte extra" });
    await extra.getByRole("button", { name: "Pádel" }).click();
    await extra.getByLabel("Duración").fill("60");
    await extra
      .getByRole("button", { name: "Ajustar mis metas de hoy" })
      .click();
    await expect(extra).toBeHidden();
    await expect(card).toContainText("Compendio 2024");
    await expect(
      card.getByRole("button", { name: "Hice deporte extra" }),
    ).toHaveAttribute("aria-pressed", "true");

    // El objetivo guardado sigue igual.
    const { data: t } = await db
      .from("nutrition_targets")
      .select("calories, carbohydrate_g")
      .eq("user_id", userId)
      .eq("status", "active")
      .single();
    expect(t?.calories).toBe(2000);

    // Quitar los dos devuelve las metas del plan.
    await card.getByRole("button", { name: "Quitar alcohol" }).click();
    await expect(
      card.getByRole("button", { name: "Quitar alcohol" }),
    ).toBeHidden();
    await card.getByRole("button", { name: "Quitar deporte extra" }).click();
    await expect(card).toContainText("tu plan no se toca");
    const { count } = await db
      .from("daily_target_adjustments")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId);
    expect(count).toBe(0);
  } finally {
    await db.auth.admin.deleteUser(userId);
  }
});
