import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * D-E2E-08: React (la copia que trae Next 16.2.10) pierde el aviso de una
 * promesa que se resuelve mientras el render está en curso y la transición
 * queda suspendida para siempre. `patches/next+16.2.10.patch` aplica el
 * arreglo de react/react#36134. Si se sube Next y el parche ya no aplica (o ya
 * no hace falta), esta prueba obliga a revisarlo en vez de perderlo en silencio.
 */
describe("parche de React de D-E2E-08", () => {
  for (const build of ["production", "development"] as const) {
    it(`pingSuspendedRoot registra el aviso durante el render (${build})`, () => {
      const src = readFileSync(
        `node_modules/next/dist/compiled/react-dom/cjs/react-dom-client.${build}.js`,
        "utf8",
      );
      const start = src.indexOf("function pingSuspendedRoot(");
      const body = src.slice(
        start,
        src.indexOf("function retryTimedOutBoundary(", start),
      );
      // Con el render en curso ya no se descarta el aviso: queda anotado.
      expect(body).toMatch(
        /\?\s*prepareFreshStack\(root, 0\)\s*:\s*\(workInProgressRootPingedLanes \|= pingedLanes\)/,
      );
    });
  }
});
