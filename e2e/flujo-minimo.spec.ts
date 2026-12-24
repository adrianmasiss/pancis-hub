import { expect, test, type Page } from "@playwright/test";
import { esperarAcceso, esperarHidratado } from "./helpers/auth";
import {
  changeSeededQuantity,
  findUserId,
  seedActiveDiet,
  seedNutritionTarget,
} from "./helpers/seed";

/**
 * Flujo minimo end-to-end del MVP (docs/TESTING.md):
 * registro -> onboarding -> comida -> intercambio -> entrenamiento ->
 * peso -> tema -> logout -> login -> persistencia.
 */

const email = `e2e-${Date.now()}@pancis.local`;
const usuario = `e2e${Date.now()}`.slice(0, 20);
const password = "password-e2e-12345";

test.describe.configure({ mode: "serial" });

/** La dieta sembrada en el registro; la usa «versionar y restaurar». */
let templateId = "";

/**
 * «Agregar comida» registra lo que se comió en un solo paso: alimentos con
 * sus gramos, tipo, hora y nombre opcionales (ya no crea una comida vacía
 * a la que después se le agregan alimentos).
 */
async function registrarComida(
  page: Page,
  c: {
    buscar: string;
    alimento: RegExp;
    /** Texto que debe mostrar el resultado elegido (lo que se registrará). */
    muestra?: string;
    gramos?: number;
    tipo: string;
    hora?: string;
    nombre?: string;
  },
) {
  // Tras registrar otra comida la lista se refresca y el botón se vuelve a
  // montar: un clic en ese instante se pierde. Se reintenta hasta que abre.
  const dialogo = page.getByRole("dialog", { name: "Agregar comida" });
  await expect(async () => {
    await page.getByRole("button", { name: "Agregar comida" }).first().click();
    await expect(dialogo).toBeVisible({ timeout: 2_000 });
  }).toPass();
  await dialogo
    .getByRole("textbox", { name: /Buscar alimento/ })
    .fill(c.buscar);
  const resultado = dialogo
    .getByRole("list", { name: "Resultados" })
    .getByRole("button", { name: c.alimento })
    .first();
  if (c.muestra) await expect(resultado).toContainText(c.muestra);
  await resultado.click();
  if (c.gramos)
    await dialogo
      .getByRole("spinbutton", { name: /Gramos de/ })
      .fill(String(c.gramos));
  await dialogo
    .getByRole("group", { name: "Tipo de comida" })
    .getByRole("button", { name: c.tipo, exact: true })
    .click();
  if (c.hora) await dialogo.getByLabel("Hora (opcional)").fill(c.hora);
  if (c.nombre) await dialogo.getByLabel("Nombre (opcional)").fill(c.nombre);
  await dialogo.getByRole("button", { name: "Registrar comida" }).click();
  await expect(
    page.getByText("Comida registrada. Ya suma a tu día.").first(),
  ).toBeVisible();
  await expect(dialogo).toHaveCount(0);
}

test("registro y onboarding completo", async ({ page }) => {
  await page.goto("/registro");
  await page.getByLabel("Nombre").fill("Usuaria E2E");
  await esperarAcceso(page);
  await page.getByLabel("Usuario", { exact: true }).fill(usuario);
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByLabel("Confirmar contraseña").fill(password);
  await page.getByRole("button", { name: "Crear cuenta" }).click();

  await expect(page).toHaveURL(/\/onboarding/, { timeout: 20_000 });

  // Registro del paso 3 (§3.0): datos personales, cuerpo, día, comida y
  // las preguntas de seguridad S1–S6.
  await page.locator("#qf-displayName").fill("Usuaria E2E");
  await page.getByRole("radio", { name: "Mujer" }).click();
  await page.locator("#qf-birthDate").fill("1995-05-10");
  await page.locator("#qf-heightCm").fill("165");
  await page.getByRole("button", { name: "Siguiente" }).click();

  await page.locator("#qf-weightKg").fill("68");
  await page.getByRole("radio", { name: "No sé" }).click();
  await page.getByRole("button", { name: "Siguiente" }).click();

  await page.getByRole("radio", { name: /De pie/ }).click();
  await page.getByRole("button", { name: "Siguiente" }).click();

  await page.getByRole("button", { name: "Como de todo" }).click();
  await page.getByRole("button", { name: "Siguiente" }).click();

  const salud = page.locator(".qf-yesno");
  for (let i = 0; i < (await salud.count()); i++)
    await salud.nth(i).getByRole("radio", { name: "No" }).click();
  await page.getByRole("button", { name: "Siguiente" }).click();

  // «Esto entendí de ti» antes de guardar.
  await expect(page.getByText("Esto entendí de ti")).toBeVisible();
  await page.getByRole("button", { name: "Confirmar" }).click();

  await expect(page).toHaveURL(/\/onboarding\/bienvenida/, {
    timeout: 20_000,
  });
  await page.getByRole("button", { name: /Ahora no/ }).click();

  await expect(page).toHaveURL("/", { timeout: 20_000 });

  // Los objetivos nutricionales se crean con el cuestionario de dieta, no en
  // el registro; el resto del flujo los necesita y se siembran aquí (con
  // fecha de hace dos días para que valgan en cualquier zona horaria).
  const since = new Date(Date.now() - 2 * 86_400_000)
    .toISOString()
    .slice(0, 10);
  const userId = await findUserId(email);
  await seedNutritionTarget(userId, since);
  // Con plan activo: las comidas sueltas y los intercambios viven en la
  // lista del plan (crearlo pasa por la IA, que no es viable en e2e).
  templateId = await seedActiveDiet(userId);
});

test("registrar comida e intercambiar un alimento", async ({ page }) => {
  await page.goto("/login");
  await esperarAcceso(page);
  await page.getByLabel("Correo o usuario").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page).toHaveURL("/", { timeout: 20_000 });

  await page.goto("/nutricion");
  await registrarComida(page, {
    buscar: "arroz blanco cocido",
    alimento: /^Arroz blanco cocido/,
    gramos: 200,
    tipo: "Almuerzo",
  });
  // La comida suelta cierra la lista del plan, marcada «Fuera del plan».
  const almuerzo = page.getByRole("listitem", { name: "Almuerzo" });
  await expect(almuerzo.getByText("Arroz blanco cocido")).toBeVisible();
  await expect(almuerzo.getByText(/Fuera del plan/)).toBeVisible();

  // Intercambiar un alimento del plan solo por hoy. Son dos gestos: elegir la
  // alternativa abre la comparación y sustituir es el segundo (proponer, no
  // ejecutar).
  await page
    .getByRole("button", { name: "Intercambiar — Avena en hojuelas" })
    .click();
  const hoja = page.getByRole("dialog", { name: "Comparar alimentos" });
  const elegir = hoja.getByRole("region", { name: "Elegir alternativa" });
  // Requisito 5.2: priorizar según lo que hace falta.
  await hoja
    .getByLabel("Priorizar alternativas")
    .selectOption({ label: "Más proteína" });
  await expect(elegir.getByRole("listitem").first()).toBeVisible();
  await hoja
    .getByLabel("Priorizar alternativas")
    .selectOption({ label: "Lo más parecido" });
  // La primera suele ser la misma avena con otro nombre: se toma la segunda.
  await elegir.getByRole("listitem").nth(1).getByRole("button").click();
  await expect(
    hoja.getByRole("region", { name: "Qué cambia con esta alternativa" }),
  ).toBeVisible();
  await expect(
    hoja.getByRole("region", { name: "Así quedaría tu día" }),
  ).toBeVisible();
  await hoja.getByRole("button", { name: "Sustituir solo este día" }).click();
  await expect(page.getByText("Alimento intercambiado.")).toBeVisible();
  await expect(
    page
      .getByRole("listitem", { name: "Desayuno" })
      .getByText(/En lugar de Avena en hojuelas/),
  ).toBeVisible();

  // Hoy recoge lo registrado: ingesta, lo que falta y el acceso a registrar.
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Ingesta" })).toBeVisible();
  await expect(page.getByText("Restantes")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Registrar comida" }),
  ).toBeVisible();
});

test("horarios ordenan el día", async ({ page }) => {
  await page.goto("/login");
  await esperarAcceso(page);
  await page.getByLabel("Correo o usuario").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page).toHaveURL("/", { timeout: 20_000 });

  // Hoy, junto al almuerzo y la sustitución «solo hoy»: es la combinación
  // que tumbaba /nutricion con «Slot failed» (D-E2E-02, ya corregido).
  const errores: string[] = [];
  page.on("pageerror", (e) => errores.push(e.message));
  await page.goto("/nutricion");

  // Se registra la cena ANTES que la comida de la mañana: si el orden fuera
  // por creación, la cena quedaría primero.
  await registrarComida(page, {
    buscar: "arroz blanco cocido",
    alimento: /^Arroz blanco cocido/,
    tipo: "Cena",
    hora: "20:30",
    nombre: "Cena tardía",
  });
  await registrarComida(page, {
    buscar: "arroz blanco cocido",
    alimento: /^Arroz blanco cocido/,
    tipo: "Desayuno",
    hora: "07:15",
    nombre: "Desayuno temprano",
  });

  // Se espera a que las dos existan ANTES de leer la lista: `allTextContents`
  // no reintenta.
  await expect(
    page.getByRole("heading", { level: 3, name: "Desayuno temprano" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 3, name: "Cena tardía" }),
  ).toBeVisible();
  const titulos = await page
    .getByRole("heading", { level: 3 })
    .allTextContents();
  const temprano = titulos.findIndex((t) => t.includes("Desayuno temprano"));
  const cena = titulos.findIndex((t) => t.includes("Cena tardía"));
  expect(temprano).toBeGreaterThanOrEqual(0);
  expect(temprano).toBeLessThan(cena);

  await page.reload();
  await expect(
    page.getByRole("heading", { level: 3, name: "Cena tardía" }),
  ).toBeVisible();
  expect(errores.filter((m) => /Slot failed/.test(m))).toEqual([]);
});

test("corregir un alimento del catálogo", async ({ page }) => {
  await page.goto("/login");
  await esperarAcceso(page);
  await page.getByLabel("Correo o usuario").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page).toHaveURL("/", { timeout: 20_000 });

  await page.goto("/nutricion/alimentos?q=avena&vista=todos");
  const abrirFicha = async () => {
    await page
      .getByRole("button", { name: "Ver información — Avena en hojuelas" })
      .first()
      .click();
    const ficha = page.getByRole("dialog", { name: "Avena en hojuelas" });
    // Corregir vive en la ficha, plegado en «Favoritos y ajustes».
    await ficha.getByText("Favoritos y ajustes del alimento").click();
    return ficha;
  };
  let ficha = await abrirFicha();
  await ficha
    .getByRole("button", { name: /Corregir datos/ })
    .first()
    .click();

  // Solo se corrigen las calorias; el resto debe seguir heredando el catalogo.
  await page.getByLabel(/Calorías por 100 g/).fill("377");
  await page.getByLabel(/Motivo/).fill("La etiqueta dice 377");
  await page.getByRole("button", { name: "Guardar corrección" }).click();
  await expect(page.getByText("Corrección guardada.")).toBeVisible();

  await page.reload();
  ficha = await abrirFicha();
  await expect(ficha.getByText("Corregido por ti").first()).toBeVisible();
  await expect(ficha.getByText(/377/).first()).toBeVisible();
  await page.keyboard.press("Escape");

  // El valor corregido es el que se muestra al buscarlo y el que se
  // registra al agregarlo a una comida: 100 g de avena a 377 kcal.
  await page.goto("/nutricion");
  await registrarComida(page, {
    buscar: "avena en hojuelas",
    alimento: /^Avena en hojuelas \d/,
    muestra: "377 kcal",
    gramos: 100,
    tipo: "Snack",
    nombre: "Avena corregida",
  });
  await expect(
    page
      .getByRole("listitem", { name: "Avena corregida" })
      .getByText(/377\s*kcal/)
      .first(),
  ).toBeVisible();

  // El historial guarda la correccion con su motivo.
  await page.goto("/historial");
  await expect(page.getByText("Alimento corregido").first()).toBeVisible();
  await expect(page.getByText(/La etiqueta dice 377/).first()).toBeVisible();
});

test("escanear código de barras", async ({ page }) => {
  await page.goto("/login");
  await esperarAcceso(page);
  await page.getByLabel("Correo o usuario").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page).toHaveURL("/", { timeout: 20_000 });

  await page.goto("/nutricion/alimentos");
  // El escáner vive plegado bajo «Buscar en otras fuentes».
  await page.getByText("Buscar en otras fuentes o escanear un código").click();
  await page.getByRole("button", { name: "Escanear código" }).click();

  // Un codigo con un digito mal leido se rechaza ANTES de consultar.
  await page
    .getByRole("textbox", { name: "Código de barras" })
    .fill("3017620422013");
  await page.getByRole("button", { name: "Buscar", exact: true }).click();
  await expect(page.getByText(/no parece válido/)).toBeVisible();

  // El codigo real de Nutella si resuelve contra Open Food Facts.
  await page
    .getByRole("textbox", { name: "Código de barras" })
    .fill("3017620422003");
  await page.getByRole("button", { name: "Buscar", exact: true }).click();
  await expect(page.getByText(/Nutella/i).first()).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.getByText("Open Food Facts").first()).toBeVisible();
});

test("sustituir una comida por una receta", async ({ page }) => {
  await page.goto("/login");
  await esperarAcceso(page);
  await page.getByLabel("Correo o usuario").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page).toHaveURL("/", { timeout: 20_000 });

  // Receta con un ingrediente, para tener con que comparar.
  await page.goto("/recetas");
  await page.getByRole("button", { name: "Crear receta" }).click();
  await page.getByLabel("Nombre").fill("Bowl de prueba");
  await page.getByLabel("Porciones").fill("2");
  await page.getByRole("button", { name: "Guardar" }).click();
  // Al crearla se navega a su ficha, asi que el toast no llega a verse.
  await expect(
    page.getByRole("heading", { name: "Bowl de prueba" }),
  ).toBeVisible({ timeout: 20_000 });

  await page.getByRole("button", { name: "Agregar ingrediente" }).click();
  await page.getByLabel("Buscar alimento…").fill("pechuga");
  await page
    .getByRole("button", { name: /Pechuga de pollo/ })
    .first()
    .click();
  await page.getByRole("button", { name: "Confirmar" }).click();
  await expect(page.getByText(/Pechuga de pollo/).first()).toBeVisible();

  // Requisito 8: pasos numerados, reordenables y marcables al cocinar.
  // Agregar el ingrediente refresca la ficha: escribir antes de que termine
  // perdía el texto. Se escribe y se confirma el valor antes de enviar.
  const agregarPaso = async (texto: string) => {
    const campo = page.getByLabel("Agregar paso");
    await expect(async () => {
      await campo.fill(texto);
      await expect(campo).toHaveValue(texto, { timeout: 1_000 });
    }).toPass();
    await page.getByRole("button", { name: "Agregar paso" }).click();
    await expect(
      page.getByRole("checkbox", { name: `Hecho — ${texto}` }),
    ).toBeVisible();
  };
  await agregarPaso("Picar la cebolla");
  await expect(page.getByText("Paso agregado.").first()).toBeVisible();
  await agregarPaso("Sofreir 5 minutos");
  await expect(page.getByText(/1 de 2 pasos|0 de 2 pasos/)).toBeVisible();

  // El orden se puede corregir: el paso 2 pasa a ser el 1.
  await page.getByRole("button", { name: "Subir paso 2" }).click();
  await expect(page.getByText("Paso actualizado.")).toBeVisible();
  await page.reload();
  // Se comprueba con una asercion que espera al render, no leyendo el DOM
  // de inmediato tras recargar.
  await expect(page.getByRole("checkbox").first()).toHaveAccessibleName(
    /Sofreir/,
  );

  // Marcar un paso avanza el progreso, sin guardarlo en el historial.
  await page.getByRole("checkbox").first().check();
  await expect(page.getByText("1 de 2 pasos")).toBeVisible();

  // Conservacion y meal prep.
  await page.getByLabel("Conservación").fill("3 días en refrigeración");
  await page.getByRole("button", { name: "Guardar notas" }).click();
  await expect(page.getByText("Notas guardadas.")).toBeVisible();

  // Comida del dia con la que comparar la receta.
  await page.goto("/nutricion");
  // Se le da nombre propio: el dia ya acumula varias comidas de pruebas
  // anteriores y ".last()" dejaria de apuntar a la correcta.
  await registrarComida(page, {
    buscar: "arroz blanco cocido",
    alimento: /^Arroz blanco cocido/,
    tipo: "Otro",
    nombre: "Comida receta",
  });

  // Sustituir esa comida por la receta, con la comparacion a la vista. Las
  // acciones de una comida registrada se abren con «Editar los alimentos».
  await page
    .getByRole("button", { name: "Editar los alimentos — Comida receta" })
    .click();
  await page
    .getByRole("button", { name: /Cambiar por receta — Comida receta/ })
    .click();
  await expect(page.getByText("Porciones sugeridas").first()).toBeVisible();
  await expect(page.getByText(/Compatibilidad:/).first()).toBeVisible();
  await page
    .getByRole("button", { name: "Sustituir la comida" })
    .first()
    .click();
  await expect(
    page.getByText("Comida sustituida por la receta."),
  ).toBeVisible();
  await expect(page.getByText(/Bowl de prueba/).first()).toBeVisible();
});

test("versionar y restaurar la dieta", async ({ page }) => {
  // La dieta se siembra directamente: crearla pasa por el flujo de IA
  // (subir un PDF), que no es viable en una prueba automatizada.
  // La dieta se sembró en el registro.
  expect(templateId).not.toBe("");

  await page.goto("/login");
  await esperarAcceso(page);
  await page.getByLabel("Correo o usuario").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page).toHaveURL("/", { timeout: 20_000 });

  await page.goto("/nutricion/dieta");
  // Durante la transición de vista conviven dos árboles: `.first()`.
  await expect(
    page.getByRole("heading", { name: "Versiones de tu dieta" }).first(),
  ).toBeVisible();

  // Version 1: el plan tal como quedo sembrado.
  await page
    .getByLabel(/Motivo/)
    .first()
    .fill("Antes de subir avena");
  await page.getByRole("button", { name: "Guardar versión" }).first().click();
  await expect(page.getByText("Versión 1 guardada.")).toBeVisible();
  await page.reload();
  await expect(page.getByText(/Versión 1/).first()).toBeVisible();

  // Se cambia la dieta por fuera y la pagina debe detectar la diferencia.
  await changeSeededQuantity(templateId, 150);
  await page.reload();
  await expect(
    page
      .getByRole("heading", {
        name: "Cambios sin guardar desde la última versión",
      })
      .first(),
  ).toBeVisible();
  await expect(page.getByText(/80 g -> 150 g/).first()).toBeVisible();

  // Restaurar deja el plan como estaba y no quedan cambios pendientes.
  await page.getByRole("button", { name: "Restaurar" }).first().click();
  await page.getByRole("button", { name: "Restaurar" }).last().click();
  await expect(
    page.getByText("Se restauró la versión 1.").first(),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", {
      name: "Cambios sin guardar desde la última versión",
    }),
  ).toHaveCount(0);
  // Restaurar guarda el estado previo (v2) y el restaurado (v3), asi que
  // la version mas reciente coincide con lo que hay en pantalla.
  await expect(page.getByText(/Versión 3/).first()).toBeVisible();
});

test("registrar entrenamiento y peso", async ({ page }) => {
  await page.goto("/login");
  await esperarAcceso(page);
  await page.getByLabel("Correo o usuario").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page).toHaveURL("/", { timeout: 20_000 });

  // Sesion libre con una serie registrada
  await page.goto("/entrenamiento");
  await page.getByRole("button", { name: "Sesión libre" }).click();
  await expect(page).toHaveURL(/\/entrenamiento\/sesion\//, {
    timeout: 20_000,
  });
  await page.getByRole("button", { name: "Agregar ejercicio" }).click();
  await page.getByLabel("Buscar ejercicio…").fill("sentadilla");
  await page
    .getByRole("button", { name: /^Sentadilla con barra cuadriceps/ })
    .click();
  await page.getByLabel("Peso (kg)").fill("60");
  await page.getByLabel("Reps").fill("8");
  await page.getByRole("button", { name: "Agregar serie" }).click();
  await expect(page.getByText("Serie registrada.")).toBeVisible();
  await page.getByRole("button", { name: "Finalizar sesión" }).click();
  await page.getByRole("button", { name: "Confirmar" }).click();
  await expect(page).toHaveURL("/entrenamiento", { timeout: 20_000 });

  // Peso
  await page.goto("/progreso");
  await page.getByRole("button", { name: "Registrar medición" }).click();
  await page.getByLabel("Peso", { exact: true }).fill("67.8");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByText("Medición guardada.")).toBeVisible();
});

test("composición corporal con dos InBody", async ({ page }) => {
  // La usuaria del recorrido ya registró hoy un peso suelto (67.8 kg). Las
  // dos InBody van también hoy: con varias mediciones el mismo día manda la
  // hora de registro (D-E2E-04, ya corregido), así que «anterior» es la
  // primera InBody y no el peso suelto.
  await page.goto("/login");
  await esperarAcceso(page);
  await page.getByLabel("Correo o usuario").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page).toHaveURL("/", { timeout: 20_000 });

  await page.goto("/progreso");

  // Primera InBody de hoy.
  await page
    .getByRole("button", { name: "Registrar medición" })
    .first()
    .click();
  await page.getByRole("button", { name: "InBody", exact: true }).click();
  await page.getByLabel("Peso", { exact: true }).fill("80");
  await page.getByLabel(/Grasa corporal/).fill("24");
  await page.getByLabel(/Masa muscular/).fill("34");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByText("Medición guardada.")).toBeVisible();

  // Medicion actual: menos grasa y mas musculo.
  await page
    .getByRole("button", { name: "Registrar medición" })
    .first()
    .click();
  await page.getByRole("button", { name: "InBody", exact: true }).click();
  await page.getByLabel("Peso", { exact: true }).fill("80");
  await page.getByLabel(/Grasa corporal/).fill("20");
  await page.getByLabel(/Masa muscular/).fill("36");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByText("Medición guardada.")).toBeVisible();

  // La lectura del último InBody: 80 kg x 20 % = 16 kg de grasa.
  await expect(
    page
      .getByRole("region", { name: "Tu cuerpo hoy" })
      .getByRole("listitem")
      .filter({ hasText: "Masa grasa corporal" }),
  ).toContainText("16 kg");

  // El cambio compara ambas mediciones. Masa grasa derivada: 80 x 24 % =
  // 19.2 kg -> 80 x 20 % = 16 kg, es decir -3.2 kg; masa magra 60.8 -> 64 kg.
  const cambio = page.getByRole("region", {
    name: "Cambio desde tu medición anterior",
  });
  await expect(cambio.getByText("Masa grasa", { exact: true })).toBeVisible();
  await expect(cambio.getByText("-3.2 kg")).toBeVisible();
  await expect(cambio.getByText("+3.2 kg")).toBeVisible();

  // Bajar grasa y subir musculo a la vez se destaca como recomposicion.
  await expect(
    cambio.getByText("Recomposición: menos grasa y más músculo a la vez"),
  ).toBeVisible();
});

test("ficha biomecánica y sustitución explicada", async ({ page }) => {
  await page.goto("/login");
  await esperarAcceso(page);
  await page.getByLabel("Correo o usuario").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page).toHaveURL("/", { timeout: 20_000 });

  // Rutina con un ejercicio para poder inspeccionarlo.
  await page.goto("/entrenamiento?vista=rutinas");
  await page.getByRole("button", { name: "Crear rutina" }).click();
  await page.getByLabel("Nombre").fill("Rutina biomecánica");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByText("Rutina creada.")).toBeVisible();

  await page
    .getByRole("link", { name: /Rutina biomecánica/ })
    .first()
    .click();
  await page.getByRole("button", { name: "Agregar día" }).click();
  await page.getByRole("button", { name: "Agregar ejercicio" }).first().click();
  await page.getByLabel("Buscar ejercicio…").fill("sentadilla");
  await page
    .getByRole("button", { name: /^Sentadilla con barra cuadriceps/ })
    .click();
  await expect(page.getByText("Ejercicio agregado.")).toBeVisible();

  // Ficha del ejercicio: datos biomecanicos y valoraciones con motivo.
  await page
    .getByRole("button", { name: /Ficha del ejercicio — Sentadilla con barra/ })
    .click();
  // Requisito 10/21: imagen del movimiento, inicio y fin.
  const startImage = page.getByRole("img", {
    name: /Sentadilla con barra — Inicio/,
  });
  // La ficha se pide al abrirla («Cargando…»): margen para el servidor.
  await expect(startImage).toBeVisible({ timeout: 30_000 });
  // Que este en el DOM no basta: se comprueba que el archivo cargo. Es
  // `loading="lazy"`: hay que llevarla a la vista para que se pida.
  await startImage.scrollIntoViewIfNeeded();
  await expect
    .poll(
      () =>
        startImage.evaluate(
          (img) => (img as HTMLImageElement).naturalWidth > 0,
        ),
      { timeout: 15_000 },
    )
    .toBe(true);
  await expect(
    page.getByRole("img", { name: /Sentadilla con barra — Fin/ }),
  ).toBeVisible();

  // Lo tecnico va plegado bajo «Detalle técnico».
  await page.getByRole("button", { name: /Detalle técnico/ }).click();
  await expect(page.getByText("Movimiento", { exact: true })).toBeVisible();
  await expect(page.getByText("Curva de resistencia")).toBeVisible();
  await expect(page.getByText("Errores comunes")).toBeVisible();
  // Paso 8: las escalas 1–10 del catálogo no se muestran (BIO-002); en su
  // lugar, los músculos que trabaja y su respaldo.
  await expect(page.getByText("Valoración para tu contexto")).toHaveCount(0);
  await expect(page.getByText(/\/10/)).toHaveCount(0);
  await expect(page.getByTestId("respaldo-musculos")).toBeVisible();
  await page.keyboard.press("Escape");

  // Sustitucion: cada alternativa explica que se gana y que se pierde.
  await page
    .getByRole("button", { name: /Sustituir — Sentadilla con barra/ })
    .click();
  await expect(page.getByText("En que se parecen").first()).toBeVisible();
  await expect(page.getByText("Que ganas").first()).toBeVisible();
  await expect(page.getByText("Que pierdes").first()).toBeVisible();
});

test("esquema sugerido y análisis de la rutina", async ({ page }) => {
  await page.goto("/login");
  await esperarAcceso(page);
  await page.getByLabel("Correo o usuario").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page).toHaveURL("/", { timeout: 20_000 });

  await page.goto("/entrenamiento?vista=rutinas");
  await page
    .getByRole("link", { name: /Rutina biomecánica/ })
    .first()
    .click();

  // Requisito 13: la prescripcion se muestra aparte, con sus motivos.
  await page
    .getByRole("button", { name: /Ficha del ejercicio — Sentadilla con barra/ })
    .click();
  await page.getByRole("button", { name: /Detalle técnico/ }).click();
  await expect(
    page.getByRole("heading", { name: "Esquema sugerido" }),
  ).toBeVisible();
  // No es "4x12 para todo": a un compuesto le toca rango bajo y descanso largo.
  await expect(page.getByText(/RIR \d · \d+s/)).toBeVisible();
  await expect(page.getByText(/Cómo progresar/)).toBeVisible();
  await expect(page.getByText(/no modifica tu rutina/)).toBeVisible();
  await page.keyboard.press("Escape");

  // Versionado de la rutina: guardar, cambiar y restaurar.
  await expect(page.getByText("Versiones de la rutina").first()).toBeVisible();
  await page
    .getByLabel(/Motivo/)
    .first()
    .fill("Antes de subir series");
  await page.getByRole("button", { name: "Guardar versión" }).first().click();
  await expect(page.getByText("Versión 1 guardada.")).toBeVisible();

  // Se cambian las series del ejercicio y debe detectarse la diferencia.
  await page
    .getByRole("button", { name: /Editar — Sentadilla con barra/ })
    .click();
  await page.getByLabel("Series").fill("5");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByText("Ejercicio actualizado.")).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", {
      name: "Cambios sin guardar desde la última versión",
    }),
  ).toBeVisible();
  await expect(page.getByText(/series 3 -> 5/).first()).toBeVisible();

  await page.getByRole("button", { name: "Restaurar" }).first().click();
  await page.getByRole("button", { name: "Restaurar" }).last().click();
  await expect(
    page.getByText("Se restauró la versión 1.").first(),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", {
      name: "Cambios sin guardar desde la última versión",
    }),
  ).toHaveCount(0);

  // Requisito 14: analisis con hallazgos priorizados.
  await expect(page.getByText("Análisis de la rutina").first()).toBeVisible();
  await expect(
    page.getByText("Series semanales por músculo").first(),
  ).toBeVisible();
  // La rutina tiene un solo ejercicio: faltan patrones por cubrir (revisión
  // del Método AMS) y el rango de repeticiones no esta definido.
  await expect(page.getByText("Mejora recomendada").first()).toBeVisible();
  await expect(
    page.getByText(/Cubre todos los patrones de la semana/).first(),
  ).toBeVisible();
  await expect(page.getByText(/empuje horizontal/).first()).toBeVisible();
});

test("bienestar diario e historial de cambios", async ({ page }) => {
  await page.goto("/login");
  await esperarAcceso(page);
  await page.getByLabel("Correo o usuario").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page).toHaveURL("/", { timeout: 20_000 });

  // Sueno, estres y energia vuelven a registrarse, ahora dentro de progreso.
  await page.goto("/progreso?vista=bienestar");
  await page.getByLabel("Horas de sueño").fill("7.5");
  await page.getByLabel("Estrés").selectOption("2");
  await page.getByLabel("Energía").selectOption("4");
  await page.getByRole("button", { name: "Guardar como me senti" }).click();
  await expect(page.getByText("Registro guardado.")).toBeVisible();

  // El historial recoge los cambios reales hechos en las pruebas previas,
  // con sus valores anteriores y nuevos.
  // También la sustitución «solo por hoy» (D-E2E-05, ya corregido).
  await page.goto("/historial");
  await expect(
    page.getByText("Alimento sustituido solo por un día").first(),
  ).toBeVisible();
  await expect(page.getByText("Alimento corregido").first()).toBeVisible();
  await expect(page.getByText(/calorias: 389/).first()).toBeVisible();
  await expect(page.getByText(/calorias: 377/).first()).toBeVisible();
  await expect(page.getByText("Antes:").first()).toBeVisible();
  await expect(page.getByText("Después:").first()).toBeVisible();
  await expect(page.getByText("Lo hiciste tu").first()).toBeVisible();
});

test("asistente accesible y conectado a los motores", async ({ page }) => {
  await page.goto("/login");
  await esperarAcceso(page);
  await page.getByLabel("Correo o usuario").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page).toHaveURL("/", { timeout: 20_000 });

  // Requisito 15: acceso al asistente desde cualquier pantalla.
  //
  // El acceso dejo de ser un boton flotante y vive en la barra superior, que
  // esta en todas las pantallas de la app. El flotante desaparecia en Hoy y en
  // el propio asistente, asi que "desde cualquier pantalla" no era cierto; la
  // barra si lo cumple. `AssistantFab` sigue en el repo, sin montar.
  await page.goto("/progreso");
  const acceso = page.getByRole("link", { name: "Asistente", exact: true });
  await expect(acceso.first()).toBeVisible();
  await acceso.first().click();
  await expect(page).toHaveURL(/\/asistente/, { timeout: 20_000 });

  // Requisito 15: acceso desde un ejercicio concreto, con la pregunta ya
  // redactada para que active la comparacion biomecanica.
  await page.goto("/entrenamiento?vista=rutinas");
  await page
    .getByRole("link", { name: /Rutina biomecánica/ })
    .first()
    .click();
  await page
    .getByRole("link", {
      name: /Preguntar al asistente — Sentadilla con barra/,
    })
    .click();
  await expect(page).toHaveURL(/\/asistente\?q=/, { timeout: 20_000 });
  const prefilled = page.getByRole("textbox").first();
  await expect(prefilled).toHaveValue(/Sentadilla con barra/);
  // No se envia sola: gastaria una llamada al modelo sin que el usuario
  // lo pida.
  //
  // La respuesta ya no rotula sus seis secciones: la accion es el titular y el
  // porque —motivo, cuando reevaluar y fuentes— se pliega tras "¿Por que?".
  // Por eso se afirma sobre ese desplegable, que es lo que garantiza que la
  // respuesta llego con su fundamento y no solo con una frase.
  await expect(page.getByRole("button", { name: /¿Por que\?/ })).toHaveCount(0);
  await page
    .getByRole("button", { name: /Enviar/ })
    .first()
    .click();
  const porque = page.getByRole("button", { name: /¿Por que\?/ }).first();
  await expect(porque).toBeVisible({ timeout: 30_000 });
  await porque.click();
  await expect(page.getByText("MOTIVO")).toBeVisible();

  // Pregunta de entrenamiento resuelta con el motor de prescripcion.
  await page.goto("/asistente");
  const input = page.getByRole("textbox").first();
  await input.fill("cuantas series de sentadilla hago");
  await page
    .getByRole("button", { name: /Enviar|Preguntar/ })
    .first()
    .click();
  await expect(page.getByText(/RIR/).first()).toBeVisible({ timeout: 30_000 });
});

test("importar una rutina escrita", async ({ page }) => {
  await page.goto("/login");
  await esperarAcceso(page);
  await page.getByLabel("Correo o usuario").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page).toHaveURL("/", { timeout: 20_000 });

  await page.goto("/entrenamiento?vista=rutinas");
  await page.getByRole("button", { name: "Importar rutina" }).click();

  // Formato tipico de mensaje, con una linea inventada que no existe en
  // el catalogo y otra que no es un ejercicio.
  await page
    .getByLabel("Texto de la rutina")
    .fill(
      [
        "Día 1 - Pierna",
        "Sentadilla con barra 4x8-10 RIR 2 desc 120",
        "Prensa de pierna 3x12",
        "Máquina inventada xyz 3x10",
        "Día 2 - Torso",
        "Press de banca 4x6-8 RIR 1 rest 3min",
      ].join("\n"),
    );
  await page.getByRole("button", { name: "Analizar" }).click();

  // Se revisa antes de guardar: dias, ejercicios y lo que queda fuera.
  await expect(page.getByText("Esto entendimos")).toBeVisible();
  await expect(page.getByText("2 días · 4 ejercicios")).toBeVisible();
  await expect(page.getByText(/no existen en el catálogo/)).toBeVisible();
  // Lo entendido se puede corregir antes de guardar: RIR 2, y 3min se
  // interpreta como 180 segundos.
  await expect(
    page.getByRole("spinbutton", { name: "RIR" }).first(),
  ).toHaveValue("2");
  // El día 2 no tiene nada que corregir y llega plegado.
  await page.getByRole("button", { name: /Torso/ }).click();
  await expect(
    page.getByRole("spinbutton", { name: "Desc. (s)" }).nth(3),
  ).toHaveValue("180");

  await page.getByLabel("Nombre de la rutina").fill("Rutina importada");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Crear rutina" })
    .click();
  await expect(page.getByText("Rutina importada.")).toBeVisible();
  await expect(page).toHaveURL(/\/entrenamiento\/rutinas\//, {
    timeout: 20_000,
  });
  await expect(page.getByText(/Sentadilla con barra/).first()).toBeVisible();
});

test("cambiar de objetivo propone recalcular, y no lo hace solo", async ({
  page,
}) => {
  await page.goto("/login");
  await esperarAcceso(page);
  await page.getByLabel("Correo o usuario").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page).toHaveURL("/", { timeout: 20_000 });

  await page.goto("/configuracion");
  // Antes de tocar nada no hay aviso: el objetivo del onboarding sigue
  // correspondiendo a los datos del perfil.
  await expect(
    page.getByText("Tus objetivos ya no corresponden a tus datos"),
  ).toHaveCount(0);

  /*
    Mismo cuidado que con el margen: es un `select` controlado, y elegir antes
    de que React tome el control deja el valor viejo puesto. Afirmar la
    seleccion antes de guardar convierte un fallo intermitente en un fallo
    inmediato y en el sitio correcto.
  */
  const objetivo = page.getByLabel("Objetivo");
  await expect(objetivo).not.toHaveValue("");
  await esperarHidratado(page, 'select[name="primaryGoal"]');
  await objetivo.selectOption({ label: "Pérdida de grasa" });
  await expect(objetivo).toHaveValue("perdida_grasa");
  await page
    .getByRole("button", { name: "Guardar objetivo y actividad" })
    .click();
  await expect(page.getByText("Cambios guardados.")).toBeVisible();

  // Guardar el perfil NO reescribe los objetivos: aparece la propuesta, con
  // el motivo y las dos cifras, y espera la confirmacion.
  await page.reload();
  await expect(
    page.getByText("Tus objetivos ya no corresponden a tus datos"),
  ).toBeVisible();
  // La meta la sembró la prueba sin los datos con que se calculó, así que la
  // app no puede dar el motivo y lo dice; las cifras sí van, antes y después.
  await expect(
    page.getByText(/Este objetivo se guardo antes de que registraramos/),
  ).toBeVisible();
  await expect(
    page.getByRole("term").filter({ hasText: "Calorías" }),
  ).toBeVisible();
  await expect(page.getByRole("definition").first()).toContainText("2000 kcal");

  await page.getByRole("button", { name: "Actualizar mis objetivos" }).click();
  await expect(page.getByText("Objetivos actualizados.")).toBeVisible();

  // Aceptada la propuesta, el aviso desaparece y el cambio queda registrado.
  await page.reload();
  await expect(
    page.getByText("Tus objetivos ya no corresponden a tus datos"),
  ).toHaveCount(0);

  await page.goto("/historial");
  await expect(
    page.getByText("Objetivos nutricionales actualizados").first(),
  ).toBeVisible();
});

test("el margen por macro se puede cambiar", async ({ page }) => {
  await page.goto("/login");
  await esperarAcceso(page);
  await page.getByLabel("Correo o usuario").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page).toHaveURL("/", { timeout: 20_000 });

  // Las columnas existian desde la fase 3 sin ninguna pantalla que las
  // dejara tocar: todo el mundo vivia con los valores por defecto.
  await page.goto("/configuracion");
  /*
    El campo es un `input[type=number]` controlado. Rellenarlo sin esperar a
    que hidrate mezclaba el valor: con "5" dentro y `fill("12")` quedaba "512",
    y la validacion lo rechazaba con razon ("entre 1 y 50 %"). La prueba fallaba
    por una carrera, no por la funcion.

    Esperar a que el campo traiga SU valor garantiza que React ya tomo el
    control, y afirmar despues del relleno impide volver a perseguir el mismo
    fantasma.
  */
  const margenCalorias = page.getByLabel("Calorías (%)");
  // Durante la transición de vista conviven dos árboles un instante.
  await expect(margenCalorias).toHaveCount(1);
  await expect(margenCalorias).not.toHaveValue("");
  await margenCalorias.fill("12");
  await expect(margenCalorias).toHaveValue("12");
  await page.getByRole("button", { name: "Guardar mi margen" }).click();
  await expect(page.getByText("Margen actualizado.")).toBeVisible();

  await page.reload();
  await expect(margenCalorias).toHaveCount(1);
  await expect(margenCalorias).toHaveValue("12");
});

test("tema, cierre de sesión y persistencia", async ({ page }) => {
  await page.goto("/login");
  await esperarAcceso(page);
  await page.getByLabel("Correo o usuario").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page).toHaveURL("/", { timeout: 20_000 });

  // El modo se elige en Configuración → Apariencia. Se pasa a claro y luego
  // a oscuro para ver que la clase de html sigue a la elección.
  await page.goto("/configuracion");
  await page.getByRole("button", { name: "Claro", exact: true }).click();
  await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
  await page.getByRole("button", { name: "Oscuro", exact: true }).click();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);

  // Cerrar sesion
  await page.getByRole("button", { name: "Abrir menú" }).last().click();
  await page.getByRole("menuitem", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL(/\/login/, { timeout: 20_000 });

  // Volver a entrar: los datos persisten. Y se entra con el USUARIO, no con
  // el correo, que es la segunda forma de acceder: si se rompiera la busqueda
  // de usuario a correo, esta prueba lo dice.
  // Tras cerrar sesión el formulario aparece antes de hidratarse, y la
  // hidratación vaciaba lo escrito («Ingresa tu correo o tu usuario»): se
  // espera a React y se comprueba lo escrito antes de enviar.
  await esperarAcceso(page);
  await esperarHidratado(page, 'input[name="identifier"]');
  await esperarHidratado(page, 'input[name="password"]');
  await page.getByLabel("Correo o usuario").fill(usuario);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await expect(page.getByLabel("Correo o usuario")).toHaveValue(usuario);
  await expect(page.getByLabel("Contraseña", { exact: true })).toHaveValue(
    password,
  );
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page).toHaveURL("/", { timeout: 20_000 });
  // El último peso es el de la última InBody (80 kg), registrada hoy después
  // del peso suelto de 67.8 kg: con mediciones del mismo día manda la hora
  // de registro (D-E2E-04).
  await page.goto("/progreso");
  await expect(page.getByText("80 kg").first()).toBeVisible();
  await page.goto("/nutricion");
  await expect(page.getByText("Almuerzo").first()).toBeVisible();
});
