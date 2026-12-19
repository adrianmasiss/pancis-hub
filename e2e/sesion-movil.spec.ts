import { expect, test, type Page } from "@playwright/test";
import { esperarAcceso } from "./helpers/auth";
import {
  adminClient,
  completeOnboarding,
  seedActiveWorkoutPlan,
} from "./helpers/seed";

/**
 * La sesión en el teléfono (ronda 4 de entreno-mejoras): el RIR va en la
 * fila de cada serie (único control, con el objetivo en gris) y el tiempo
 * se pausa tocándolo, sin hojas, y la pausa no cuenta en la duración.
 */
const password = "password-e2e-sesion-movil";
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
  email = `e2e-sesion-movil-${Date.now()}@pancis.local`;
  const { data, error } = await adminClient().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error || !data.user) throw new Error(`createUser: ${error?.message}`);
  userId = data.user.id;
  users.push(userId);
  await completeOnboarding(userId);
  const seeded = await seedActiveWorkoutPlan(userId);
  // La rutina pide RIR 2: la casilla lo muestra en gris.
  await adminClient()
    .from("workout_plan_exercises")
    .update({ target_rir: 2 })
    .eq("id", seeded.planExerciseId);
});

test.afterAll(async () => {
  for (const id of users) await adminClient().auth.admin.deleteUser(id);
});

async function abrirSesion(page: Page) {
  await login(page);
  // La primera prueba deja la sesión abierta: se entra por «Continuar».
  await page.goto("/entrenamiento");
  await page
    .getByRole("button", { name: "Empezar entrenamiento" })
    .or(page.getByRole("link", { name: /Continuar entrenamiento/ }))
    .first()
    .click();
  await expect(page).toHaveURL(/vista=sesion/, { timeout: 20_000 });
  await expect(page.getByText("RIR objetivo: 2")).toBeVisible();
}

test("el RIR va en la fila de cada serie, con el objetivo en gris", async ({
  page,
}) => {
  await abrirSesion(page);
  // Ya no hay fila aparte de «RIR 0 1 2 3 4+».
  await expect(page.getByRole("radiogroup", { name: /^RIR/ })).toHaveCount(0);

  const rir1 = page.getByRole("button", {
    name: /^Serie 1, RIR 2 \(objetivo\)/,
  });
  await expect(rir1).toBeVisible();
  await expect(rir1).toHaveAttribute("data-hint", "");
  await rir1.click();
  const rueda = page.getByRole("listbox", { name: "Repeticiones en reserva" });
  await rueda.getByRole("option", { name: "4", exact: true }).click();
  await expect(
    rueda.getByRole("option", { name: "4", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await page.getByRole("button", { name: "Listo" }).click();

  // Lo elegido deja de ser sugerencia; las siguientes siguen en gris.
  const elegido = page.getByRole("button", { name: /^Serie 1, RIR 4\./ });
  await expect(elegido).toBeVisible();
  await expect(elegido).not.toHaveAttribute("data-hint", "");
  await expect(
    page.getByRole("button", { name: /^Serie 2, RIR 2 \(objetivo\)/ }),
  ).toBeVisible();

  // Se anota el RIR elegido.
  await page.getByRole("button", { name: "Completar serie 1" }).click();
  await expect(
    page.getByRole("button", { name: "Desmarcar serie 1" }),
  ).toBeVisible();
  await expect
    .poll(
      async () => {
        const { data } = await adminClient()
          .from("workout_sets")
          .select("rir, workout_sessions!inner(user_id)")
          .eq("workout_sessions.user_id", userId)
          .eq("set_number", 1);
        return data?.[0]?.rir ?? null;
      },
      { timeout: 15_000 },
    )
    .toBe(4);
});

test("tocar el tiempo pausa y reanuda sin abrir ninguna hoja", async ({
  page,
}) => {
  await abrirSesion(page);
  const reloj = page.getByRole("button", { name: "Pausar sesión" });
  await expect(reloj).toHaveAttribute("aria-pressed", "false");

  await reloj.click();
  const pausado = page.getByRole("button", {
    name: "Sesión en pausa. Seguir",
  });
  await expect(pausado).toHaveAttribute("aria-pressed", "true");
  await expect(pausado).toHaveAttribute("data-paused", "");
  // Ninguna hoja ni ventana.
  await expect(page.getByRole("dialog")).toHaveCount(0);
  // El tiempo no avanza en pausa y no se registran series.
  const antes = await pausado.textContent();
  await page.waitForTimeout(2_500);
  await expect(pausado).toHaveText(antes ?? "");
  await expect(
    page.getByRole("button", { name: /^Completar serie/ }).first(),
  ).toBeDisabled();

  await pausado.click();
  await expect(
    page.getByRole("button", { name: "Pausar sesión" }),
  ).toHaveAttribute("aria-pressed", "false");

  // La pausa se descuenta de la duración guardada.
  await expect
    .poll(
      async () => {
        const { data } = await adminClient()
          .from("workout_sessions")
          .select("paused_seconds")
          .eq("user_id", userId)
          .is("completed_at", null)
          .maybeSingle();
        return data?.paused_seconds ?? 0;
      },
      { timeout: 15_000 },
    )
    .toBeGreaterThanOrEqual(2);
});
