import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { esperarAcceso } from "./helpers/auth";
import { adminClient } from "./helpers/seed";

const env = readFileSync(".env.local", "utf8");
const url =
  env.match(/^NEXT_PUBLIC_SUPABASE_URL=(.*)$/m)?.[1]?.trim() ?? "";
if (!url || !["localhost", "127.0.0.1"].includes(new URL(url).hostname))
  throw new Error("Solo Supabase local");

/**
 * Modo viaje (VIAJE-01, Método AMS 2026.12.27): ver el antes y el después,
 * activarlo, y volver a la rutina de siempre confirmando.
 */
const password = "test-modo-viaje-2026";
const users: string[] = [];

test.afterAll(async () => {
  for (const id of users) await adminClient().auth.admin.deleteUser(id);
});

function bornYearsAgo(years: number): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() - years);
  d.setMonth(d.getMonth() - 1);
  return d.toISOString().slice(0, 10);
}

async function register(page: Page) {
  const email = `e2e-viaje-${Date.now()}@pancis.local`;
  const { data, error } = await adminClient().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error || !data.user) throw new Error(`createUser: ${error?.message}`);
  users.push(data.user.id);
  await page.goto("/login");
  await esperarAcceso(page);
  await page.getByLabel("Correo o usuario").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page
    .getByRole("button", { name: "Iniciar sesión", exact: true })
    .click();
  const siguiente = () =>
    page.getByRole("button", { name: "Siguiente" }).click();
  await expect(page).toHaveURL(/\/onboarding/, { timeout: 20_000 });
  await page.locator("#qf-displayName").fill("Viajero");
  await page.getByRole("radio", { name: "Hombre" }).click();
  await page.locator("#qf-birthDate").fill(bornYearsAgo(30));
  await page.locator("#qf-heightCm").fill("175");
  await siguiente();
  await page.locator("#qf-weightKg").fill("78");
  await page.getByRole("radio", { name: "No sé" }).click();
  await siguiente();
  await page.getByRole("radio", { name: /De pie/ }).click();
  await siguiente();
  await page.getByRole("button", { name: "Como de todo" }).click();
  await siguiente();
  const salud = page.locator(".qf-yesno");
  await expect(salud.first()).toBeVisible();
  for (let i = 0; i < (await salud.count()); i++)
    await salud.nth(i).getByRole("radio", { name: "No" }).click();
  await siguiente();
  await page.getByRole("button", { name: "Confirmar" }).click();
  await expect(page).toHaveURL(/\/onboarding\/bienvenida/, {
    timeout: 20_000,
  });
  await page.getByRole("button", { name: /Ahora no/ }).click();
  await expect(page).toHaveURL("/", { timeout: 20_000 });
  return data.user.id;
}

test("modo viaje: antes y después, activar y volver", async ({ page }) => {
  test.setTimeout(120_000);
  const userId = await register(page);
  await page.goto("/entrenamiento");
  const card = page.getByTestId("travel-card");
  await expect(card).toContainText("¿Te vas de viaje o de vacaciones?");
  await card.getByRole("button", { name: "Preparar modo viaje" }).click();
  await card.getByRole("radio", { name: "Solo mancuernas" }).click();
  await card
    .getByRole("button", { name: "Ver el antes y el después" })
    .click();

  // El antes y el después, con la rutina de viaje de 2 días.
  const change = card.getByLabel("El antes y el después");
  await expect(change).toContainText("Viaje: cuerpo completo A/B (2 días)", {
    timeout: 30_000,
  });
  await expect(card.getByText(/Cuerpo completo A · ~\d+ min/)).toBeVisible();
  await expect(card).toContainText("2 series en los compuestos");
  // Nada se guardó todavía.
  const before = await adminClient()
    .from("travel_modes")
    .select("id")
    .eq("user_id", userId);
  expect(before.data).toHaveLength(0);

  await card.getByRole("button", { name: "Activar modo viaje" }).click();
  await expect(card).toContainText(/De viaje hasta el/, { timeout: 30_000 });
  const { data: travel } = await adminClient()
    .from("travel_modes")
    .select("status, travel_plan_id")
    .eq("user_id", userId)
    .single();
  expect(travel?.status).toBe("activo");
  const { data: plan } = await adminClient()
    .from("workout_plans")
    .select("active, name")
    .eq("id", travel!.travel_plan_id!)
    .single();
  expect(plan).toMatchObject({ active: true });

  // En Rutinas va en su propio grupo, no mezclada con las creadas por IA.
  await page.goto("/entrenamiento?vista=rutinas");
  const viajeGroup = page.getByRole("region", { name: /Modo viaje/ });
  await expect(viajeGroup).toContainText(plan!.name);
  const iaGroup = page.getByRole("region", { name: /Creadas por IA/ });
  await expect(iaGroup).toBeVisible();
  await expect(iaGroup).not.toContainText(plan!.name);
  await page.goto("/entrenamiento");

  // Volver pide confirmar con el antes y el después.
  await card.getByRole("button", { name: "Volver a mi plan" }).click();
  await expect(card.getByLabel("Lo que cambia al volver")).toBeVisible();
  await card.getByRole("button", { name: "Confirmar y volver" }).click();
  await expect(card).toContainText("¿Te vas de viaje o de vacaciones?", {
    timeout: 30_000,
  });
  const { data: after } = await adminClient()
    .from("travel_modes")
    .select("status")
    .eq("user_id", userId)
    .single();
  expect(after?.status).toBe("terminado");
});
