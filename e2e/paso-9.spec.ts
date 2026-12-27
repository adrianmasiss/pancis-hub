import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { esperarAcceso } from "./helpers/auth";
import { adminClient, seedNutritionTarget } from "./helpers/seed";

const env = readFileSync(".env.local", "utf8");
const read = (name: string) =>
  env.match(new RegExp(`^${name}=(.*)$`, "m"))?.[1]?.trim() ?? "";
const url = read("NEXT_PUBLIC_SUPABASE_URL");
if (!url || !["localhost", "127.0.0.1"].includes(new URL(url).hostname))
  throw new Error("Solo Supabase local");

/**
 * Paso 9 · lo de la especificación que solo tenía pruebas unitarias:
 * registro con S1–S6 y el bloqueo de menores (§3.0, §9.2), la tarjeta
 * «Crea tu plan» mientras no hay metas, las metas al confirmar el
 * cuestionario de dieta (§11.3), un «sí» de salud que cambia el plan, y el
 * check-in diario con hambre y estrés (§7.3).
 */
const password = "test-paso-9-2026";
const users: string[] = [];

async function newAccount(tag: string): Promise<string> {
  const email = `e2e-paso9-${tag}-${Date.now()}@pancis.local`;
  const { data, error } = await adminClient().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error || !data.user) throw new Error(`createUser: ${error?.message}`);
  users.push(data.user.id);
  return email;
}

async function login(page: Page, email: string) {
  await page.goto("/login");
  await esperarAcceso(page);
  await page.getByLabel("Correo o usuario").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page
    .getByRole("button", { name: "Iniciar sesión", exact: true })
    .click();
}

const siguiente = (page: Page) =>
  page.getByRole("button", { name: "Siguiente" }).click();

/** Fecha de nacimiento para cumplir `years` años hoy menos un mes. */
function bornYearsAgo(years: number): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() - years);
  d.setMonth(d.getMonth() - 1);
  return d.toISOString().slice(0, 10);
}

/** El registro del paso 3 (§3.0) por la interfaz, hasta el inicio. */
async function register(page: Page, opts: { s6: boolean }) {
  await expect(page).toHaveURL(/\/onboarding/, { timeout: 20_000 });
  await page.locator("#qf-displayName").fill("Usuaria Paso 9");
  await page.getByRole("radio", { name: "Mujer" }).click();
  await page.locator("#qf-birthDate").fill(bornYearsAgo(30));
  await page.locator("#qf-heightCm").fill("165");
  await siguiente(page);
  await page.locator("#qf-weightKg").fill("68");
  await page.getByRole("radio", { name: "No sé" }).click();
  await siguiente(page);
  await page.getByRole("radio", { name: /De pie/ }).click();
  await siguiente(page);
  await page.getByRole("button", { name: "Como de todo" }).click();
  await siguiente(page);
  // S1–S6: todas «No», salvo S6 si se pide.
  const salud = page.locator(".qf-yesno");
  await expect(salud.first()).toBeVisible();
  for (let i = 0; i < (await salud.count()); i++)
    await salud.nth(i).getByRole("radio", { name: "No" }).click();
  if (opts.s6)
    await salud
      .filter({ hasText: "relación difícil con la comida" })
      .getByRole("radio", { name: "Sí" })
      .click();
  await siguiente(page);
  await expect(page.getByText("Esto entendí de ti")).toBeVisible();
  await page.getByRole("button", { name: "Confirmar" }).click();
  await expect(page).toHaveURL(/\/onboarding\/bienvenida/, {
    timeout: 20_000,
  });
  await page.getByRole("button", { name: /Ahora no/ }).click();
  await expect(page).toHaveURL("/", { timeout: 20_000 });
}

/** El cuestionario de dieta (§3.0) hasta «Seguir»: crea las metas. */
async function dietQuestionnaire(page: Page) {
  await page.goto("/nutricion/generar");
  await page
    .getByRole("radiogroup", { name: /objetivo principal/ })
    .getByRole("radio", { name: "Perder grasa" })
    .click();
  await page.getByRole("radio", { name: /Sostenible/ }).click();
  await siguiente(page);
  await page
    .getByRole("radiogroup", { name: /En qué estás ahora/ })
    .getByRole("radio", { name: "Ninguna en especial" })
    .click();
  await page
    .getByRole("radiogroup", { name: /Acabas de terminar/ })
    .getByRole("radio", { name: "No" })
    .click();
  await page
    .getByRole("radiogroup", { name: /meta de pasos/ })
    .getByRole("radio", { name: "Sí" })
    .click();
  await siguiente(page);
  await page
    .getByRole("radiogroup", { name: /comidas al día/ })
    .getByRole("radio", { name: "4" })
    .click();
  await page.getByLabel("Te levantas").fill("06:00");
  await page.getByLabel("Entrenas").fill("17:00");
  await page.getByLabel("Te acuestas").fill("22:00");
  await siguiente(page);
  // «Para afinar» es opcional.
  await page.getByRole("button", { name: "Saltar" }).click();
  await expect(page.getByText("Esto entendí de ti")).toBeVisible();
}

const reglas = JSON.parse(
  readFileSync("src/features/method/reglas.json", "utf8"),
) as {
  valores: {
    diet_break_diciembre: {
      inicio: string;
      fin: string;
      no_empezar_deficit_si_faltan_dias: number;
    };
  };
};

/**
 * FASE-DIC-01: del 18 de diciembre al 4 de enero hay diet break, y un
 * déficit nuevo no empieza si faltan menos de 14 días para el 18.
 */
function decemberBreakForNewDeficit(today = new Date()): boolean {
  const b = reglas.valores.diet_break_diciembre;
  const md = (s: string) => s.split("-").map(Number) as [number, number];
  const [sm, sd] = md(b.inicio);
  const [em, ed] = md(b.fin);
  const m = today.getMonth() + 1;
  const d = today.getDate();
  if ((m === sm && d >= sd) || (m === em && d <= ed)) return true;
  const start = new Date(today.getFullYear(), sm - 1, sd);
  const day = new Date(today.getFullYear(), today.getMonth(), d);
  const days = Math.round((start.getTime() - day.getTime()) / 86_400_000);
  return days >= 0 && days < b.no_empezar_deficit_si_faltan_dias;
}

async function activeTarget(userId: string) {
  const { data } = await adminClient()
    .from("nutrition_targets")
    .select("calories, calculation_inputs")
    .eq("user_id", userId)
    .eq("status", "active")
    .maybeSingle();
  return data as {
    calories: number;
    calculation_inputs: { phase: string; maintenanceKcal: number };
  } | null;
}

async function userIdOf(email: string): Promise<string> {
  const { data } = await adminClient().auth.admin.listUsers({ perPage: 1000 });
  return data.users.find((u) => u.email === email)!.id;
}

test.afterAll(async () => {
  for (const id of users) await adminClient().auth.admin.deleteUser(id);
});

test("registro: una persona menor de 18 no puede seguir", async ({ page }) => {
  await login(page, await newAccount("menor"));
  await expect(page).toHaveURL(/\/onboarding/, { timeout: 20_000 });
  await page.locator("#qf-displayName").fill("Menor E2E");
  await page.getByRole("radio", { name: "Mujer" }).click();
  await page.locator("#qf-birthDate").fill(bornYearsAgo(16));
  await page.locator("#qf-heightCm").fill("160");
  await siguiente(page);
  await expect(
    page.getByText("Pancis Hub es para personas de 18 años o más."),
  ).toBeVisible();
  // No avanzó: sigue en los datos personales.
  await expect(page.locator("#qf-birthDate")).toBeVisible();
  await expect(page.locator("#qf-weightKg")).toHaveCount(0);
});

test("«Crea tu plan» hasta confirmar el cuestionario de dieta; las metas salen al confirmar", async ({
  page,
}) => {
  const email = await newAccount("plan");
  await login(page, email);
  await register(page, { s6: false });
  const userId = await userIdOf(email);

  // Sin metas todavía: el inicio ofrece crear el plan.
  await expect(page.getByText("Crea tu plan de nutrición")).toBeVisible();
  expect(await activeTarget(userId)).toBeNull();

  await dietQuestionnaire(page);
  await page.getByRole("button", { name: "Seguir", exact: true }).click();
  await expect(page.getByText(/calculamos tus objetivos/)).toBeVisible({
    timeout: 20_000,
  });
  const t = await activeTarget(userId);
  // Cerca o dentro del diet break de diciembre el método no empieza un
  // déficit (FASE-DIC-01); el resto del año, déficit moderado.
  if (decemberBreakForNewDeficit()) {
    expect(t?.calculation_inputs.phase).toBe("diet_break");
    expect(t!.calories).toBe(t!.calculation_inputs.maintenanceKcal);
  } else {
    expect(t?.calculation_inputs.phase).toBe("deficit_moderado");
    expect(t!.calories).toBeLessThan(t!.calculation_inputs.maintenanceKcal);
  }

  // Con metas, la tarjeta ya no está.
  await page.goto("/");
  await expect(page.getByText("Crea tu plan de nutrición")).toHaveCount(0);
});

test("un «sí» de salud (S6) cambia el plan: sin déficit y con el aviso", async ({
  page,
}) => {
  const email = await newAccount("s6");
  await login(page, email);
  await register(page, { s6: true });
  const userId = await userIdOf(email);

  await dietQuestionnaire(page);
  await expect(page.getByText(/el plan no lleva déficit/)).toBeVisible();
  await page.getByRole("button", { name: "Seguir", exact: true }).click();
  await expect(page.getByText(/calculamos tus objetivos/)).toBeVisible({
    timeout: 20_000,
  });
  const t = await activeTarget(userId);
  expect(t?.calculation_inputs.phase).toBe("mantenimiento");
  expect(t!.calories).toBe(t!.calculation_inputs.maintenanceKcal);
});

test("check-in diario: hambre y estrés se guardan", async ({ page }) => {
  const email = await newAccount("checkin");
  await login(page, email);
  await register(page, { s6: false });
  const userId = await userIdOf(email);
  const since = new Date(Date.now() - 2 * 86_400_000)
    .toISOString()
    .slice(0, 10);
  await seedNutritionTarget(userId, since);

  await page.goto("/progreso");
  const card = page.locator("section.wk");
  await expect(card).toBeVisible();
  await card
    .getByRole("radiogroup", { name: /Hambre hoy/ })
    .getByRole("radio", { name: "4" })
    .click();
  await card
    .getByRole("radiogroup", { name: /Estrés hoy/ })
    .getByRole("radio", { name: "5" })
    .click();
  await card.getByRole("button", { name: "Guardar" }).click();

  await expect
    .poll(
      async () => {
        const { data } = await adminClient()
          .from("daily_checkins")
          .select("hunger, stress")
          .eq("user_id", userId)
          .maybeSingle();
        return data;
      },
      { timeout: 15_000 },
    )
    .toEqual({ hunger: 4, stress: 5 });
});

test("Evidencia: cada estudio con su grado y un enlace a la fuente original", async ({
  page,
}) => {
  const email = await newAccount("evidencia");
  await login(page, email);
  await register(page, { s6: false });
  await page.goto("/evidencia");
  const { count } = await adminClient()
    .from("research_sources")
    .select("id", { count: "exact", head: true })
    .eq("in_library", true)
    .eq("is_retracted", false);
  expect(count).toBeGreaterThan(0);
  // La lista de la primera capa: cada estudio enlaza a su fuente (DOI,
  // PubMed o la dirección de la guía) y abre en otra pestaña.
  // Las novedades del método (method-news) también dicen «Nivel X»: no son
  // la lista de estudios.
  const studies = page
    .locator('ul:not([data-testid="method-news"] ul)')
    .filter({ has: page.getByText(/^Nivel [ABCX]/) })
    .first()
    .locator("> li");
  await expect(studies).toHaveCount(count!);
  await expect(
    studies.filter({
      has: page.locator('a[target="_blank"][href^="https://"]'),
    }),
  ).toHaveCount(count!);
  await expect(page.getByText(/^Nivel [ABCX]/).first()).toBeVisible();
});
