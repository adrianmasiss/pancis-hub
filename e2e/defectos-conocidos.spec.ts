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
 * Todos se corrigieron el 2026-12-12 (rama arreglo-defectos). Cada prueba
 * afirma el comportamiento correcto y queda como prueba de regresión. Las de
 * los defectos intermitentes ahora corren: 04 es determinista (mediciones
 * insertadas en orden contrario a su hora de registro) y 06 casi (repite
 * cuatro veces el Escape justo al abrir; falló 3 de 3 antes del arreglo).
 * 02 sigue dependiendo de cómo se parta el payload de React: con la receta
 * falló en la mayoría de las corridas antes del arreglo (2 de las 3
 * primeras) y pasó 6 de 6 después. D-E2E-07 se corrigió el 2026-12-14
 * (rama arreglo-e2e-07).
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

test("D-E2E-02 · /nutricion se renderiza con varias comidas sueltas", async ({
  page,
}) => {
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

test("D-E2E-04 · el cambio compara con la medición anterior del mismo día", async ({
  page,
}) => {
  // Tres mediciones el mismo día. Se INSERTAN en un orden que contradice su
  // hora de registro (created_at), para que la prueba no dependa de cómo
  // devuelva Postgres los empates: el orden correcto lo da created_at.
  // Visto en el recorrido: el cambio mostró «Peso 67.8 kg -> 80 kg» en vez
  // de grasa 24 % -> 20 %.
  const { correo, id } = await nuevaUsuaria("mediciones");
  const fila = (
    hora: string,
    datos: { weight_kg: number; body_fat_percentage?: number },
    source: "inbody" | "manual",
  ) => ({
    user_id: id,
    measured_at: hoy,
    source,
    created_at: `${hoy}T${hora}:00Z`,
    ...datos,
  });
  const { error } = await adminClient()
    .from("body_measurements")
    .insert([
      fila("12:00", { weight_kg: 79, body_fat_percentage: 20 }, "inbody"),
      fila("08:00", { weight_kg: 67.8 }, "manual"),
      fila("10:00", { weight_kg: 80, body_fat_percentage: 24 }, "inbody"),
    ]);
  expect(error).toBeNull();

  await entrar(page, correo);
  await page.goto("/progreso");
  const cambio = page.getByRole("region", {
    name: "Cambio desde tu medición anterior",
  });
  await expect(cambio).toBeVisible();
  // Actual = InBody de las 12:00 (20 %); anterior = InBody de las 10:00.
  const grasa = cambio
    .getByRole("listitem")
    .filter({ hasText: "Grasa corporal" });
  await expect(grasa).toContainText("24");
  await expect(grasa).toContainText("20");
  await expect(
    cambio.getByRole("listitem").filter({ hasText: "Peso" }),
  ).toContainText("80");
});

test("D-E2E-05 · la sustitución «solo hoy» queda en el historial", async ({
  page,
}) => {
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
  await expect(
    page.getByText("Alimento sustituido solo por un día").first(),
  ).toBeVisible();
});

test("D-E2E-06 · Escape en «Agregar alimento» cierra solo ese diálogo", async ({
  page,
}) => {
  const { correo, id } = await nuevaUsuaria("escape");
  await seedNutritionTarget(id, hoy);
  await seedActiveDiet(id);
  await entrar(page, correo);
  await page.goto("/nutricion");
  await page
    .getByRole("button", { name: "Intercambiar — Avena en hojuelas" })
    .click();
  const comparar = page.getByRole("dialog", { name: "Comparar alimentos" });
  await expect(comparar).toBeVisible();
  const agregar = page.getByRole("dialog", { name: "Agregar alimento" });
  // Varias veces: el fallo era intermitente (2 de 4 al reproducirlo).
  for (let vez = 0; vez < 4; vez++) {
    await comparar
      .getByRole("button", { name: "Agregar alimento", exact: true })
      .click();
    await expect(agregar).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(agregar).toHaveCount(0);
    await expect(comparar).toBeVisible();
  }
});

/*
  D-E2E-07: al entrar y abrir otra página, la sección de la página perdía su
  hidratación y React la volvía a renderizar en el cliente; si el fragmento
  del servidor llegaba después, por un instante había dos copias (la oculta,
  `div#S:0`, y la del cliente). Lo disparaba el proveedor del tema al montar:
  con el sistema en modo claro (el de Playwright), su contexto cambiaba aunque
  nada visible cambiara.

  La prueba vigila el DOM desde antes del primer byte (MutationObserver) y en
  cada una de 20 entradas afirma dos cosas: nunca hubo más de un campo
  «Objetivo», y el campo que pintó el servidor es el que queda (hidratado, no
  reemplazado). Antes del arreglo la segunda fallaba en ~la mitad de las
  cargas y la primera en 2–5 de 20; con 20 vueltas no pasa por suerte.
*/
test("D-E2E-07 · tras entrar, la página se hidrata una sola vez", async ({
  browser,
}) => {
  test.setTimeout(240_000);
  const { correo } = await nuevaUsuaria("hidratacion");
  for (let vez = 1; vez <= 20; vez++) {
    const contexto = await browser.newContext({ locale: "es-419" });
    const page = await contexto.newPage();
    await page.addInitScript(() => {
      const w = window as unknown as {
        __maximo: number;
        __primero: Element | null;
      };
      w.__maximo = 0;
      w.__primero = null;
      const campos = () =>
        [...document.querySelectorAll("label")]
          .filter((label) => label.textContent?.trim() === "Objetivo")
          .map((label) => label.control)
          .filter((campo): campo is HTMLElement => campo !== null);
      new MutationObserver(() => {
        const hallados = campos();
        w.__maximo = Math.max(w.__maximo, hallados.length);
        if (!w.__primero && hallados[0]) w.__primero = hallados[0];
      }).observe(document, { subtree: true, childList: true });
    });
    await entrar(page, correo);
    await page.goto("/configuracion");
    const objetivo = page.getByLabel("Objetivo");
    await expect(objetivo).not.toHaveValue("");
    // La hidratación termina cuando el router de Next queda montado y el
    // documento ya no recibe trozos: se espera a la carga completa.
    await page.waitForLoadState("load");
    const estado = await page.evaluate(() => {
      const w = window as unknown as {
        __maximo: number;
        __primero: Element | null;
      };
      return {
        maximo: w.__maximo,
        conservado: w.__primero !== null && w.__primero.isConnected,
      };
    });
    expect(estado, `entrada ${vez} de 20`).toEqual({
      maximo: 1,
      conservado: true,
    });
    await contexto.close();
  }
});
