import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { esperarAcceso } from "./helpers/auth";
import {
  adminClient,
  createRegisteredUser,
  readSeededDietIds,
  seedActiveDiet,
  seedNutritionTarget,
} from "./helpers/seed";

/**
 * Defectos reales de la app encontrados al poner al día el e2e (diciembre
 * 2026), documentados en docs/DEFECTOS_CONOCIDOS.md (D-E2E-01…06).
 *
 * Cada prueba afirma el comportamiento CORRECTO y va marcada con
 * `test.fail()`: hoy falla, y Playwright lo cuenta como esperado. Cuando
 * alguien arregle el defecto, la prueba empezará a pasar, Playwright la
 * marcará como «pasó inesperadamente» y habrá que quitar el `test.fail()`.
 * Así el arreglo queda comprobado y no se olvida.
 */

const env = readFileSync(".env.local", "utf8");
const url = env.match(/^NEXT_PUBLIC_SUPABASE_URL=(.*)$/m)?.[1]?.trim();
if (!url || !["localhost", "127.0.0.1"].includes(new URL(url).hostname))
  throw new Error("Esta prueba requiere Supabase local.");

const password = "defectos-e2e-2026";
const hoy = new Date().toISOString().slice(0, 10);
const creados: string[] = [];

test.afterAll(async () => {
  for (const id of creados) await adminClient().auth.admin.deleteUser(id);
});

async function nuevaUsuaria(etiqueta: string) {
  const correo = `e2e-defecto-${etiqueta}-${Date.now()}@pancis.local`;
  const id = await createRegisteredUser(correo, password);
  creados.push(id);
  return { correo, id };
}

async function entrar(page: Page, correo: string) {
  await page.goto("/login");
  await esperarAcceso(page);
  await page.getByLabel("Correo o usuario").fill(correo);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page).toHaveURL("/", { timeout: 20_000 });
}

async function idDe(nombre: string) {
  const { data } = await adminClient()
    .from("foods")
    .select("id, calories, protein_g, carbohydrate_g, fat_g, fiber_g")
    .eq("name", nombre)
    .is("owner_user_id", null)
    .is("deleted_at", null)
    .limit(1)
    .single();
  return data!;
}

test("D-E2E-01 · la búsqueda de la biblioteca encuentra alimentos", async ({
  page,
}) => {
  test.fail(
    true,
    "D-E2E-01: Open Food Facts trae `categories` que no es texto",
  );
  const { correo } = await nuevaUsuaria("busqueda");
  await entrar(page, correo);
  await page.goto("/nutricion/alimentos?q=avena&vista=todos");
  await expect(page.getByText("Algo salio mal")).toHaveCount(0);
  await expect(
    page
      .getByRole("heading", { name: "Avena en hojuelas", exact: true })
      .first(),
  ).toBeVisible();
});

test.fixme("D-E2E-02 · /nutricion se renderiza con varias comidas sueltas", async ({
  page,
}) => {
  // Intermitente: falló en 3 corridas sueltas y pasó en el recorrido completo,
  // así que `test.fail()` daría falsos avisos. Queda la receta escrita; para
  // probarla a mano, cambia `test.fixme` por `test` y corre solo este archivo.
  const { correo, id } = await nuevaUsuaria("comidas");
  await seedNutritionTarget(id, hoy);
  const plantilla = await seedActiveDiet(id);
  const { templateItemId } = await readSeededDietIds(plantilla);
  const arroz = await idDe("Arroz blanco cocido");
  const pan = await idDe("Pan, salvado de avena, tostado");
  const admin = adminClient();
  // Sustitución «solo hoy» del desayuno del plan.
  await admin.from("diet_item_day_swaps").insert({
    user_id: id,
    template_item_id: templateItemId,
    date: hoy,
    quantity_g: 120,
    food_id: pan.id,
    source: "biblioteca",
  });
  for (const [tipo, nombre, hora] of [
    ["almuerzo", null, null],
    ["cena", "Cena tardía", "20:30"],
    ["desayuno", "Desayuno temprano", "07:15"],
  ] as const) {
    const { data: comida } = await admin
      .from("meals")
      .insert({
        user_id: id,
        date: hoy,
        meal_type: tipo,
        name: nombre,
        scheduled_time: hora,
        status: "completada",
      })
      .select("id")
      .single();
    await admin.from("meal_items").insert({
      meal_id: comida!.id,
      food_id: arroz.id,
      quantity_g: 200,
      calories_snapshot: 260,
      protein_snapshot: 5.4,
      carbohydrate_snapshot: 56,
      fat_snapshot: 0.6,
      fiber_snapshot: 0.8,
    });
  }

  const errores: string[] = [];
  page.on("pageerror", (e) => errores.push(e.message));
  await entrar(page, correo);
  await page.goto("/nutricion");
  await expect(
    page.getByRole("heading", { name: "Mi plan de comidas" }),
  ).toBeVisible();
  await page.waitForTimeout(1_500);
  expect(errores.filter((m) => /Slot failed/.test(m))).toEqual([]);
});

test("D-E2E-03 · la búsqueda de «Agregar comida» muestra la corrección propia", async ({
  page,
}) => {
  test.fail(true, "D-E2E-03: los resultados muestran las kcal del catálogo");
  const { correo, id } = await nuevaUsuaria("correccion");
  await seedNutritionTarget(id, hoy);
  const avena = await idDe("Avena en hojuelas");
  // La usuaria corrigió la avena a 377 kcal (el catálogo dice 389).
  await adminClient()
    .from("food_user_corrections")
    .insert({
      user_id: id,
      food_id: (avena as { id: string }).id,
      calories: 377,
      reason: "La etiqueta dice 377",
    });
  await entrar(page, correo);
  await page.goto("/nutricion");
  await page.getByRole("button", { name: "Agregar comida" }).first().click();
  const dialogo = page.getByRole("dialog", { name: "Agregar comida" });
  await dialogo
    .getByRole("textbox", { name: /Buscar alimento/ })
    .fill("avena en hojuelas");
  // Al registrar se usan 377 kcal (lo comprueba flujo-minimo); la lista
  // debería decir lo mismo que se va a registrar.
  await expect(
    dialogo
      .getByRole("list", { name: "Resultados" })
      .getByRole("button", { name: /^Avena en hojuelas \d/ })
      .first(),
  ).toContainText("377 kcal");
});

// No determinista: depende del orden en que Postgres devuelva los empates.
// Se describe y no corre.
test.fixme("D-E2E-04 · el cambio compara con la medición anterior del mismo día", async () => {
  // getProgressData ordena por `measured_at` (fecha sin hora) sin desempate
  // y buildCompositionReport vuelve a ordenar por fecha: con varias
  // mediciones el mismo día, «anterior» y «actual» salen en cualquier orden.
  // Visto en el recorrido: peso suelto 67.8 kg y dos InBody el mismo día;
  // el cambio mostró «Peso 67.8 kg -> 80 kg» en vez de grasa 24 % -> 20 %.
});

test("D-E2E-05 · la sustitución «solo hoy» queda en el historial", async ({
  page,
}) => {
  test.fail(true, "D-E2E-05: swapDietItemForDay no llama a recordChange");
  const { correo, id } = await nuevaUsuaria("historial");
  await seedNutritionTarget(id, hoy);
  await seedActiveDiet(id);
  await entrar(page, correo);
  await page.goto("/nutricion");
  await page
    .getByRole("button", { name: "Intercambiar — Avena en hojuelas" })
    .click();
  const dialogo = page.getByRole("dialog", { name: "Comparar alimentos" });
  await dialogo
    .getByRole("region", { name: "Elegir alternativa" })
    .getByRole("listitem")
    .nth(1)
    .getByRole("button")
    .click();
  await dialogo
    .getByRole("button", { name: "Sustituir solo este día", exact: true })
    .click();
  await expect(page.getByText("Alimento intercambiado.").first()).toBeVisible();
  // «Todo cambio queda registrado con lo que había antes, lo que quedó
  // después y por qué» (encabezado de /historial).
  await page.goto("/historial");
  await expect(page.getByText("Alimento sustituido").first()).toBeVisible();
});

// Intermitente: con `test.fail()` daría falsos avisos. Se describe y no corre.
test.fixme("D-E2E-06 · Escape en «Agregar alimento» cierra solo ese diálogo", async () => {
  // Pasos: Nutrición → Intercambiar (Avena) → Agregar alimento → Escape.
  // Esperado: queda abierto «Comparar alimentos». A veces se cierran los dos.
});
