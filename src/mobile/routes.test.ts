import { describe, expect, it } from "vitest";
import { isMobileReady } from "./routes";

describe("rutas con pantalla móvil propia", () => {
  it("la Base científica va dentro del marco móvil (paso 8)", () => {
    expect(isMobileReady("/evidencia")).toBe(true);
    expect(isMobileReady("/evidencia/metodo")).toBe(true);
    expect(isMobileReady("/evidencia/ciencia")).toBe(true);
    expect(isMobileReady("/evidencia/otra")).toBe(false);
  });
});
