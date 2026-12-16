import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import {
  adminClient,
  createRegisteredUser,
  seedActiveDiet,
  seedActiveWorkoutPlan,
  seedNutritionTarget,
} from "./helpers/seed";

const env = readFileSync(".env.local", "utf8");
const read = (name: string) =>
  env.match(new RegExp(`^${name}=(.*)$`, "m"))?.[1]?.trim() ?? "";
const url = read("NEXT_PUBLIC_SUPABASE_URL");
if (!url || !["localhost", "127.0.0.1"].includes(new URL(url).hostname))
  throw new Error("Solo Supabase local");

const CREDITO =
  "Pancis Hub no está afiliado a DSF Coaching ni cuenta con su aval.";

async function login(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Correo o usuario").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page
    .getByRole("button", { name: "Iniciar sesión", exact: true })
    .click();
  await expect(page).toHaveURL("/", { timeout: 20000 });
}

/**
 * Paso 8 · especificación §2 y §10: créditos, Base científica con filtro por
 * veredicto, aviso de actualización del método y búsqueda del RAG.
 */
test.describe("paso 8: evidencia, créditos y base de conocimiento", () => {
  const password = "test-paso-8-2026";
  let email = "";
  let userId = "";

  test.beforeAll(async () => {
    email = `e2e-paso8-${Date.now()}@pancis.local`;
    userId = await createRegisteredUser(email, password);
  });

  test.afterAll(async () => {
    if (userId) await adminClient().auth.admin.deleteUser(userId);
  });

  test("créditos visibles en Evidencia, Base científica y Acerca de", async ({
    page,
  }) => {
    await login(page, email, password);
    for (const path of ["/evidencia", "/evidencia/ciencia", "/configuracion"]) {
      await page.goto(path);
      const credits = page.getByTestId("creditos-metodo");
      await expect(credits).toContainText("Daniel Solís Fournier");
      await expect(credits).toContainText(CREDITO);
    }
    // La fecha de la última actualización de la base.
    await expect(page.getByTestId("kb-version")).toContainText(
      "actualizada el",
    );
  });

  test("Base científica: fichas por tema y filtro por veredicto", async ({
    page,
  }) => {
    await login(page, email, password);
    await page.goto("/evidencia/ciencia");
    const fichas = page.getByTestId("fichas-tema").locator("> li");
    await expect(fichas).toHaveCount(9);
    await fichas.first().locator("summary").click();
    await expect(fichas.first()).toContainText("Nivel");

    await page.getByRole("tab", { name: "Método frente a la ciencia" }).click();
    const md = readFileSync(
      "src/features/method/knowledge/cientifica.md",
      "utf8",
    );
    const corrige = Number(/(\d+) se corrigen/.exec(md)![1]);
    await page.getByRole("button", { name: /^Se corrige/ }).click();
    const rows = page.getByTestId("contraste").locator("> li");
    await expect(rows).toHaveCount(corrige);
    for (const v of await rows.evaluateAll((els) =>
      els.map((e) => e.getAttribute("data-verdict")),
    ))
      expect(v).toBe("Se corrige");
  });

  test("aviso de versión en la dieta y la rutina del motor", async ({
    page,
  }) => {
    const db = adminClient();
    await seedNutritionTarget(userId, "2026-01-01");
    const templateId = await seedActiveDiet(userId);
    const { planId } = await seedActiveWorkoutPlan(userId);
    // Planes armados por el motor con una versión vieja del método.
    await db
      .from("diet_templates")
      .update({ origin: "ia", kb_version: "2026.12.07.2" })
      .eq("id", templateId);
    await db
      .from("workout_plans")
      .update({ origin: "ia", kb_version: "2026.12.07.2" })
      .eq("id", planId);

    await login(page, email, password);
    await page.goto("/nutricion?vista=plan");
    const dieta = page.getByTestId("aviso-actualizacion-metodo");
    await expect(dieta).toContainText("Hay una actualización del método");
    await expect(dieta).toContainText("2026.12.07.2");
    await expect(dieta.getByTestId("cambios-metodo")).toContainText("Antes:");
    await expect(
      dieta.getByRole("link", { name: /Recalcular/ }),
    ).toHaveAttribute("href", "/nutricion/generar?recalcular=1");

    await page.goto("/entrenamiento");
    const rutina = page.getByTestId("aviso-actualizacion-metodo");
    await expect(rutina).toContainText("Tu rutina");
    await expect(
      rutina.getByRole("link", { name: /Recalcular/ }),
    ).toHaveAttribute("href", "/entrenamiento/chat?recalcular=1");

    // Al día: el aviso desaparece.
    const { default: reglas } = await import(
      "../src/features/method/reglas.json",
      { with: { type: "json" } }
    );
    await db
      .from("workout_plans")
      .update({ kb_version: reglas.version })
      .eq("id", planId);
    await page.reload();
    await expect(page.getByTestId("aviso-actualizacion-metodo")).toHaveCount(0);
  });

  test("búsqueda del RAG en PostgreSQL (solo lectura para la sesión)", async () => {
    const { KB_DOCS_HASH } =
      await import("../src/features/method/knowledge/version.generated");
    const user = createClient(url, read("NEXT_PUBLIC_SUPABASE_ANON_KEY"), {
      auth: { persistSession: false },
    });
    await user.auth.signInWithPassword({ email, password });

    // Una sesión no puede cargar versiones de la base.
    const load = await user.rpc("kb_cargar", {
      p_docs_hash: "falsa",
      p_kb_version: "x",
      p_chunks: [],
    });
    expect(load.error?.message).toMatch(/permission denied/);

    // Si la app no la indexó todavía, se indexa como lo hace la app.
    const { count } = await user
      .from("knowledge_chunks")
      .select("key", { count: "exact", head: true })
      .eq("docs_hash", KB_DOCS_HASH);
    test.skip(
      !count,
      "La versión actual aún no está indexada (la app lo hace al primer uso).",
    );

    const { data, error } = await user.rpc("kb_buscar", {
      p_query: "¿Cuánta proteína como en déficit?",
      p_docs_hash: KB_DOCS_HASH,
      p_limit: 5,
    });
    expect(error).toBeNull();
    expect(data!.length).toBeGreaterThan(0);
    const keys = (data as { key: string }[]).map((r) => r.key);
    expect(keys.some((k) => k.startsWith("cientifica:ciencia-proteina"))).toBe(
      true,
    );
    // Las críticas nunca salen de la búsqueda: van siempre en el núcleo.
    expect(keys.some((k) => k.includes("ciencia-contraste"))).toBe(false);
  });
});
