import { expect, test, type Page } from "@playwright/test";
import { esperarAcceso } from "./helpers/auth";
import {
  adminClient,
  completeOnboarding,
  seedActiveWorkoutPlan,
} from "./helpers/seed";

/**
 * Mejoras del entrenamiento en el teléfono (entreno-mejoras, dic 2026):
 * rutina armada a mano con la guía del método, «Preguntar a la IA» con contexto y
 * cambiar por otro músculo con el antes y el después.
 */
const password = "password-e2e-entreno";
const users: string[] = [];

test.use({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  userAgent:
    "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
});
test.describe.configure({ mode: "serial" });

let email = "";
let userId = "";
let planId = "";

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
  email = `e2e-entreno-${Date.now()}@pancis.local`;
  const { data, error } = await adminClient().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error || !data.user) throw new Error(`createUser: ${error?.message}`);
  userId = data.user.id;
  users.push(userId);
  await completeOnboarding(userId);
  ({ planId } = await seedActiveWorkoutPlan(userId));
});

test.afterAll(async () => {
  for (const id of users) await adminClient().auth.admin.deleteUser(id);
});

test("armar a mano: la guía mide en vivo y guarda con origen manual", async ({
  page,
}) => {
  await login(page);
  await page.goto("/entrenamiento?vista=rutinas&paso=manual");
  await expect(page.getByText("Tú eliges; el método te guía")).toBeVisible({
    timeout: 30_000,
  });
  await page.getByLabel("Nombre", { exact: true }).fill("Mi rutina e2e");

  await page.getByRole("button", { name: /Agregar ejercicio a Día 1/ }).click();
  await page.getByRole("button", { name: "Pecho", exact: true }).click();
  const opciones = page
    .getByRole("list", { name: "Ejercicios" })
    .getByRole("listitem");
  await opciones.first().click({ timeout: 30_000 });
  // Antes de agregar: el cambio de series por músculo de la semana.
  await expect(page.getByText("Series por músculo cada semana")).toBeVisible({
    timeout: 30_000,
  });
  // Ronda 4: barras que se llenan (MuscleFill) en vez de la tabla.
  const cambio = page.getByRole("list", {
    name: /Series por músculo .*antes y después/,
  });
  await expect(cambio).toBeVisible();
  await expect(cambio.getByText(/^Pecho: de 0 a [1-9]/)).toBeAttached();
  // El botón principal, fijo abajo, dice el ejercicio y avisa al tocarlo.
  const agregar = page
    .locator(".m-replace-foot")
    .getByRole("button", { name: /^Agregar .+/ });
  await agregar.click();
  await expect(page.getByText(/^Listo: .+ agregado\.$/)).toBeVisible();

  // Con un solo día con ejercicios no deja guardar (límite duro §9.1).
  await expect(
    page.getByRole("button", { name: /Agrega ejercicios en al menos 2 días/ }),
  ).toBeDisabled();
  await page.getByRole("button", { name: /Agregar ejercicio a Día 2/ }).click();
  await page.getByRole("button", { name: "Pecho", exact: true }).click();
  await opciones.nth(1).click({ timeout: 30_000 });
  await agregar.click();

  // La guía en vivo cuenta las series de pecho.
  const guia = page.getByRole("region", { name: "Guía del método" });
  await expect(guia.getByText(/Pecho: [1-9]/)).toBeAttached({
    timeout: 30_000,
  });
  await expect(
    guia.getByText("Lista de control del método", { exact: false }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Revisar y guardar" }).click();
  await expect(page.getByText(/Armaste esta rutina tú/)).toBeVisible();
  await page.getByRole("button", { name: "Entiendo, guardar rutina" }).click();
  await expect(
    page.getByText("Rutina guardada.", { exact: false }),
  ).toBeVisible({
    timeout: 30_000,
  });
  await expect(page).not.toHaveURL(/paso=manual/, { timeout: 30_000 });

  const { data } = await adminClient()
    .from("workout_plans")
    .select("origin, active, name")
    .eq("user_id", userId)
    .eq("name", "Mi rutina e2e")
    .single();
  expect(data?.origin).toBe("manual");
  // Ya tenía una activa: la nueva no la reemplaza sin que lo pida.
  expect(data?.active).toBe(false);
  await expect(page.getByText("Creadas por ti")).toBeVisible();
});

test("Preguntar a la IA abre el chat de la rutina con el ejercicio y preguntas sugeridas", async ({
  page,
}) => {
  await login(page);
  const { data: pe } = await adminClient()
    .from("workout_plan_exercises")
    .select("exercise_id, workout_plan_days!inner(workout_plan_id)")
    .eq("workout_plan_days.workout_plan_id", planId)
    .limit(1)
    .single();
  await page.goto(
    `/entrenamiento/chat?plan=${planId}&ejercicio=${pe!.exercise_id}&volver=%2Fentrenamiento`,
  );
  const sugeridas = page.getByRole("group", { name: "Preguntas sugeridas" });
  await expect(sugeridas).toBeVisible({ timeout: 30_000 });
  await expect(
    sugeridas.getByRole("button", { name: /¿Por qué \d+ series?/ }),
  ).toBeVisible();
  await expect(
    sugeridas.getByRole("button", { name: "¿Por qué no otro?" }),
  ).toBeVisible();
  await expect(
    sugeridas.getByRole("button", { name: "¿Puedo agregar uno más?" }),
  ).toBeVisible();

  // Un «volver» externo no se acepta.
  await page.goto(
    `/entrenamiento/chat?plan=${planId}&volver=https://ejemplo.com`,
  );
  await expect(
    page.getByRole("group", { name: "Preguntas sugeridas" }),
  ).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.locator('a[href^="https://ejemplo.com"]')).toHaveCount(0);
});
