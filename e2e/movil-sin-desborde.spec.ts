import { expect, test, type Page } from "@playwright/test";
import { esperarAcceso } from "./helpers/auth";
import {
  adminClient,
  completeOnboarding,
  seedActiveDiet,
  seedActiveWorkoutPlan,
  seedNutritionTarget,
} from "./helpers/seed";

/**
 * Ninguna pantalla principal del teléfono se desborda de lado en 360 px
 * (ux-arreglos, dic 2026).
 *
 * Un solo elemento más ancho que la pantalla ensancha la ventana de diseño
 * del navegador: la página se arrastra de lado y lo fijo (la barra inferior,
 * el «+») se coloca contra esa ventana más ancha y queda corrido. Pasó con la
 * cabecera del plan de comidas (título + Chat + PDF + Copiar día).
 *
 * Con `isMobile` Chromium manda `sec-ch-ua-mobile: ?1` y la app sirve la capa
 * de teléfono (`.m-app`), que es la que se revisa aquí.
 */
const ANCHO = 360;
const password = "password-e2e-desborde";
const users: string[] = [];

test.use({
  viewport: { width: ANCHO, height: 780 },
  isMobile: true,
  hasTouch: true,
  userAgent:
    "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
});

test.describe.configure({ mode: "serial" });

const PANTALLAS = [
  "/",
  "/entrenamiento",
  "/entrenamiento?vista=rutinas",
  "/entrenamiento?vista=historial",
  "/entrenamiento?vista=biblioteca",
  "/asistente",
  "/nutricion",
  "/nutricion?vista=comparar",
  "/nutricion?vista=biblioteca",
  "/nutricion?vista=fuera",
  "/nutricion?vista=historial",
  "/nutricion/dieta",
  "/nutricion/alimentos",
  "/nutricion/generar",
  "/progreso",
  "/progreso?vista=escaneos",
  "/progreso?vista=fotos",
  "/configuracion",
  "/configuracion/metodo",
  "/evidencia",
  "/recetas",
  "/despensa",
  "/academia",
  "/historial",
];

async function nuevaCuenta(
  tag: string,
): Promise<{ email: string; id: string }> {
  const email = `e2e-desborde-${tag}-${Date.now()}@pancis.local`;
  const { data, error } = await adminClient().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error || !data.user) throw new Error(`createUser: ${error?.message}`);
  users.push(data.user.id);
  return { email, id: data.user.id };
}

async function login(page: Page, email: string) {
  await page.goto("/login");
  await esperarAcceso(page);
  await page.getByLabel("Correo o usuario").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page
    .getByRole("button", { name: "Iniciar sesión", exact: true })
    .click();
  await expect(page).not.toHaveURL(/\/login/, { timeout: 20_000 });
}

/** Lo que se sale por los lados: el documento y, si los hay, los culpables. */
async function desborde(page: Page) {
  return page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const fuera: string[] = [];
    for (const el of document.querySelectorAll<HTMLElement>(
      ".m-app *, .qf-flow *",
    )) {
      const r = el.getBoundingClientRect();
      if (!r.width || r.right <= vw + 1) continue;
      // Dentro de un carrusel o un recorte propio no cuenta. El recorte del
      // armazón (`.m-app`, `.qf-flow`) sí: es la red de seguridad, y lo que
      // cae ahí se ve cortado.
      let recortado = false;
      for (let p = el.parentElement; p; p = p.parentElement) {
        if (p.matches(".m-app, .qf-flow")) break;
        if (getComputedStyle(p).overflowX !== "visible") {
          const pr = p.getBoundingClientRect();
          if (pr.right <= vw + 1) recortado = true;
          break;
        }
      }
      if (!recortado)
        fuera.push(
          `${el.tagName.toLowerCase()}.${String(el.className).split(" ")[0]}`,
        );
    }
    const barra = document.querySelector(".m-tabbar")?.getBoundingClientRect();
    return {
      vw,
      scrollWidth: document.documentElement.scrollWidth,
      barra: barra ? { left: barra.left, right: barra.right } : null,
      fuera: fuera.slice(0, 5),
    };
  });
}

test.afterAll(async () => {
  for (const id of users) await adminClient().auth.admin.deleteUser(id);
});

test("pantallas principales: sin desplazamiento horizontal en 360 px", async ({
  page,
}) => {
  test.setTimeout(240_000);
  const { email, id } = await nuevaCuenta("app");
  await completeOnboarding(id);
  await seedNutritionTarget(id, new Date().toISOString().slice(0, 10));
  // Con dieta: la cabecera del plan muestra Chat, PDF y Copiar día, la fila
  // que se desbordaba.
  await seedActiveDiet(id);
  await seedActiveWorkoutPlan(id);
  await login(page, email);

  const fallos: string[] = [];
  for (const ruta of PANTALLAS) {
    await page.goto(ruta);
    await page.waitForLoadState("networkidle");
    await expect(page.locator(".m-app")).toBeVisible();
    const m = await desborde(page);
    if (m.scrollWidth > m.vw || m.fuera.length)
      fallos.push(
        `${ruta}: documento ${m.scrollWidth}px en ${m.vw}px · ${m.fuera.join(", ")}`,
      );
    // La barra fija, a 16 px de cada borde de la pantalla real.
    if (m.barra && (m.barra.left < 0 || m.barra.right > m.vw))
      fallos.push(
        `${ruta}: barra inferior en ${m.barra.left}→${m.barra.right}`,
      );
  }
  expect(fallos, fallos.join("\n")).toEqual([]);
});

test("registro: la fecha de nacimiento no se sale del margen", async ({
  page,
}) => {
  const { email } = await nuevaCuenta("registro");
  await login(page, email);
  await expect(page).toHaveURL(/\/onboarding/, { timeout: 20_000 });
  const fecha = page.locator("#qf-birthDate");
  await expect(fecha).toBeVisible();
  await fecha.fill("1995-05-10");

  const caja = await fecha.boundingBox();
  const nombre = await page.locator("#qf-displayName").boundingBox();
  expect(caja).not.toBeNull();
  // Mismo margen que el campo de nombre, dentro de la pantalla.
  expect(caja!.x).toBeCloseTo(nombre!.x, 0);
  expect(caja!.x + caja!.width).toBeLessThanOrEqual(
    nombre!.x + nombre!.width + 1,
  );
  const m = await desborde(page);
  expect(m.scrollWidth).toBeLessThanOrEqual(m.vw);
  expect(m.fuera).toEqual([]);
});
