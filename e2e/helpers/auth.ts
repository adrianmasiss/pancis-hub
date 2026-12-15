import type { Page } from "@playwright/test";

/**
 * Espera a que la pantalla de acceso quede SOLA en el DOM.
 *
 * Con las transiciones de vista activas (`experimental.viewTransition` en
 * `next.config.ts`), mientras la animacion corre el arbol que sale y el que
 * entra conviven. En ese instante hay DOS campos con el nombre accesible
 * "Correo electrónico" y Playwright falla por modo estricto:
 *
 *   strict mode violation: getByLabel('Correo electrónico') resolved to 2 elements
 *
 * No es un defecto del producto —el HTML servido trae uno, y una carga limpia
 * tambien—: es que el test escribia a mitad de la transicion. El fallo estaba
 * latente y solo aparecio cuando la suite llego a ejecutar ese caso.
 */
export async function esperarAcceso(page: Page): Promise<void> {
  // El registro trae `email`; el login, `identifier` (correo o usuario).
  await page.waitForFunction(
    () =>
      document.querySelectorAll('input[name="email"], input[name="identifier"]')
        .length === 1,
  );
}

/**
 * Espera a que React tome un campo (hidratado: tiene sus props). Elegir en
 * un `select` controlado antes de eso deja el valor viejo: la hidratación lo
 * pisa. `waitForLoadState("load")` no alcanza; esto sí.
 */
export async function esperarHidratado(
  page: import("@playwright/test").Page,
  selector: string,
): Promise<void> {
  await page.waitForFunction((sel) => {
    const el = document.querySelector(sel);
    return !!el && Object.keys(el).some((k) => k.startsWith("__reactProps"));
  }, selector);
}
