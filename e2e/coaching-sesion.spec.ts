import { expect, test, type Page } from "@playwright/test";
import { esperarAcceso } from "./helpers/auth";
import {
  adminClient,
  createRegisteredUser,
  seedActiveWorkoutPlan,
  seedPastSession,
} from "./helpers/seed";

/**
 * Paso 6 (especificación §7.1 y §7.2): la sesión dice qué toca en cada serie
 * con la doble progresión, el RIR se registra con un toque, al terminar hay
 * un resumen y el inicio muestra «Cómo vas».
 *
 * La rutina sembrada pide 4 × 8–10. La última vez: 60 × 10 en las 4 series
 * (todas en el tope) → hoy toca 62,5 × 8.
 */

const email = `e2e-coach-${Date.now()}@pancis.local`;
const password = "password-e2e-12345";

test.describe.configure({ mode: "serial" });

let exerciseName = "";

async function login(page: Page) {
  await page.goto("/login");
  await esperarAcceso(page);
  await page.getByLabel("Correo o usuario").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page).toHaveURL("/", { timeout: 20_000 });
}

test("siembra: rutina y una sesión anterior en el tope del rango", async () => {
  const userId = await createRegisteredUser(email, password);
  const seeded = await seedActiveWorkoutPlan(userId);
  // Un ejercicio con barra: el escalón es el de barra (2,5 kg).
  const admin = adminClient();
  const { data: barbell } = await admin
    .from("exercise_catalog")
    .select("id, name")
    .eq("primary_muscle", "cuadriceps")
    .eq("equipment", "barra")
    .is("deleted_at", null)
    .order("name")
    .limit(1)
    .single();
  await admin
    .from("workout_plan_exercises")
    .update({ exercise_id: barbell!.id })
    .eq("id", seeded.planExerciseId);
  exerciseName = barbell!.name;
  await seedPastSession({
    userId,
    planId: seeded.planId,
    exerciseId: barbell!.id,
    // Una semana atrás, siempre en la semana anterior: con «hace 3 días»,
    // de jueves a domingo caía en esta semana y la app (con razón) pedía
    // confirmar «Ya hiciste este día esta semana» antes de abrir la sesión.
    daysAgo: 7,
    sets: [10, 10, 10, 10].map((reps) => ({ kg: 60, reps, rir: 2 })),
  });
});

test("la sesión dice la meta, guarda el RIR y resume al terminar", async ({
  page,
}) => {
  await login(page);
  await page.goto("/entrenamiento");
  await page.getByRole("button", { name: "Iniciar entrenamiento" }).click();
  await expect(page).toHaveURL(/vista=sesion/, { timeout: 20_000 });

  await page
    .getByRole("button", { name: new RegExp(exerciseName) })
    .first()
    .click();
  await expect(
    page.getByText(
      "Hoy te toca 62,5 kg × 8 porque la última vez hiciste 60 × 10 en las 4 series.",
    ),
  ).toBeVisible();

  // RIR con un toque y la serie registrada con la meta.
  const rir = page.getByRole("radiogroup", { name: /^RIR/ });
  await rir.getByRole("radio", { name: "4+" }).click();
  await expect(rir.getByRole("radio", { name: "4+" })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await page.getByRole("button", { name: "Registrar serie 1" }).click();
  // Sobró mucho más que el objetivo: sugiere subir en la siguiente.
  await expect(
    page.getByText("Te sobró bastante: sube el peso en la siguiente serie."),
  ).toBeVisible();

  await page.getByRole("button", { name: "Finalizar entrenamiento" }).click();
  const resumen = page.getByRole("region", { name: "Resumen" });
  await expect(resumen).toBeVisible();
  await expect(
    resumen.getByText(/nuevo récord de peso, 62,5 kg × 8/),
  ).toBeVisible();
  await expect(
    resumen.getByText(/\+2,5 kg frente a la vez anterior/),
  ).toBeVisible();
  await page.getByRole("button", { name: "Guardar entrenamiento" }).click();
  await expect(page).toHaveURL(/\/entrenamiento$/, { timeout: 20_000 });
});

test("el inicio muestra «Cómo vas» con la constancia", async ({ page }) => {
  await login(page);
  const panel = page.getByRole("region", { name: /Cómo vas/ });
  await expect(panel).toBeVisible({ timeout: 20_000 });
  await expect(panel.getByText(/de \d+ sesiones/)).toBeVisible();
});
