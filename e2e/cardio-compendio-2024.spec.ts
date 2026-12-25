import { expect, test, type Page } from "@playwright/test";
import { todayInTimezone } from "../src/lib/dates";
import { esperarAcceso } from "./helpers/auth";
import {
  adminClient,
  completeOnboarding,
  seedActiveWorkoutPlan,
} from "./helpers/seed";

/**
 * Registro de cardio con el Compendio 2024 (rama cardio-compendio-2024): la
 * hoja muestra los códigos y detalles nuevos, y una sesión guardada con los
 * MET del 2011 conserva sus kcal tal cual.
 */
const password = "password-e2e-cardio";
let email = "";
let userId = "";

test.describe.configure({ mode: "serial" });

test.use({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  userAgent:
    "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
});

async function login(page: Page) {
  await page.goto("/login");
  await esperarAcceso(page);
  await page.getByLabel("Correo o usuario").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page
    .getByRole("button", { name: "Iniciar sesión", exact: true })
    .click();
  await expect(page).not.toHaveURL(/\/login/, { timeout: 20_000 });
}

test.beforeAll(async () => {
  email = `e2e-cardio-${Date.now()}@pancis.local`;
  const { data, error } = await adminClient().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error || !data.user) throw new Error(`createUser: ${error?.message}`);
  userId = data.user.id;
  await completeOnboarding(userId);
  await seedActiveWorkoutPlan(userId);
});

test.afterAll(async () => {
  if (userId) await adminClient().auth.admin.deleteUser(userId);
});

test("sesión vieja intacta y la hoja con el Compendio 2024", async ({
  page,
}) => {
  const admin = adminClient();
  const { data: perfil } = await admin
    .from("profiles")
    .select("timezone")
    .eq("id", userId)
    .single();
  const hoy = todayInTimezone(perfil?.timezone ?? "UTC");

  // Como la guardaba la versión anterior: caminadora inclinada moderada,
  // 17211 del 2011 (8,0 MET), 70 kg, 30 min = 280 kcal.
  const vieja = {
    user_id: userId,
    performed_on: hoy,
    activity: "caminadora_inclinada",
    intensity: "moderada",
    minutes: 30,
    met: 8,
    weight_kg: 70,
    kcal: 280,
  };
  const { data: fila, error } = await admin
    .from("cardio_sessions")
    .insert(vieja)
    .select("id")
    .single();
  if (error || !fila) throw new Error(`insert: ${error?.message}`);

  await login(page);
  await page.goto("/entrenamiento");
  const tarjeta = page.locator("section", {
    has: page.locator("#m-cardio-title"),
  });
  await expect(tarjeta).toBeVisible({ timeout: 30_000 });
  // Nombre nuevo para el id viejo, y las kcal guardadas, no recalculadas
  // (con 17035, 7,0 MET, serían 245).
  await expect(tarjeta.getByText("Caminata en subida")).toBeVisible();
  await expect(tarjeta.getByText("280 kcal", { exact: true })).toBeVisible();

  await tarjeta.getByRole("button", { name: "Registrar cardio" }).click();
  // Sin peso registrado: se estima con 70 kg y se avisa.
  await expect(
    page.getByText(/Sin peso registrado: se estima con 70/),
  ).toBeVisible();
  await page.getByRole("button", { name: "Caminata en subida" }).click();
  await expect(page.getByText(/1–5 % de pendiente/)).toBeVisible();
  await expect(page.getByText(/código 17034/)).toBeVisible();
  await page
    .getByRole("group", { name: "Intensidad" })
    .getByRole("button", { name: "Moderada" })
    .click();
  await expect(page.getByText(/6–10 % de pendiente/)).toBeVisible();
  await expect(page.getByText(/código 17035/)).toBeVisible();

  await page.getByRole("button", { name: "Elíptica", exact: true }).click();
  await page
    .getByRole("group", { name: "Intensidad" })
    .getByRole("button", { name: "Fuerte" })
    .click();
  await expect(page.getByText(/código 02049/)).toBeVisible();

  // La fila vieja sigue igual en la base.
  const { data: despues } = await admin
    .from("cardio_sessions")
    .select("activity, met, weight_kg, kcal")
    .eq("id", fila.id)
    .single();
  expect(despues).toEqual({
    activity: "caminadora_inclinada",
    met: 8,
    weight_kg: 70,
    kcal: 280,
  });
});

test("con peso registrado se usa el más reciente, nunca el de 70 kg", async ({
  page,
}) => {
  const admin = adminClient();
  const { data: perfil } = await admin
    .from("profiles")
    .select("timezone")
    .eq("id", userId)
    .single();
  const hoy = todayInTimezone(perfil?.timezone ?? "UTC");
  const ayer = new Date(`${hoy}T12:00:00Z`);
  ayer.setUTCDate(ayer.getUTCDate() - 1);
  const t = (min: number) => new Date(Date.now() - min * 60_000).toISOString();

  // Dos del mismo día (gana la última registrada), una de ayer registrada
  // después (gana la fecha) y una de hoy sin peso (no cuenta).
  const { error } = await admin.from("body_measurements").insert([
    { user_id: userId, measured_at: hoy, weight_kg: 80, created_at: t(60) },
    { user_id: userId, measured_at: hoy, weight_kg: 90, created_at: t(30) },
    {
      user_id: userId,
      measured_at: ayer.toISOString().slice(0, 10),
      weight_kg: 60,
      created_at: t(10),
    },
    { user_id: userId, measured_at: hoy, waist_cm: 80, created_at: t(5) },
  ]);
  if (error) throw new Error(`medidas: ${error.message}`);

  await login(page);
  await page.goto("/entrenamiento");
  await page.getByRole("button", { name: "Registrar cardio" }).click();
  await expect(page.getByText(/MET × 90 kg ×/)).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.getByText(/Sin peso registrado/)).toHaveCount(0);

  await page.getByRole("button", { name: /^Guardar ·/ }).click();
  await expect(page.getByText(/Cardio guardado/)).toBeVisible();
  const { data: ultima } = await admin
    .from("cardio_sessions")
    .select("weight_kg")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();
  expect(ultima?.weight_kg).toBe(90);
});
