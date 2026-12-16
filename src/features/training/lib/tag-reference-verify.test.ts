import { describe, expect, it } from "vitest";
import {
  decidir,
  mismaRevista,
  parseCita,
} from "../../../../scripts/etiquetas-ejercicios-verificar.mjs";

const item = (o: Record<string, unknown>) => ({
  title: [
    "Unique activation of the quadriceps femoris during single- and multi-joint exercises",
  ],
  author: [{ family: "Ema" }],
  issued: { "date-parts": [[2016]] },
  "container-title": ["European Journal of Applied Physiology"],
  ...o,
});

describe("verificación de referencias de etiquetas (paso 8)", () => {
  const ref = parseCita(
    "Ema R et al. (2016). Unique activation of the quadriceps femoris during single- and multi-joint exercises. Eur J Appl Physiol.",
  );

  it("acepta cuando coinciden autor, título, año y revista", () => {
    expect(decidir(ref, item({})).acepta).toBe(true);
  });

  it("rechaza otro primer autor", () => {
    expect(decidir(ref, item({ author: [{ family: "Kubo" }] })).acepta).toBe(
      false,
    );
  });

  it("rechaza un título distinto", () => {
    expect(
      decidir(ref, item({ title: ["Hamstring activation during deadlifts"] }))
        .acepta,
    ).toBe(false);
  });

  it("rechaza el mismo título en otra revista (resumen de congreso)", () => {
    expect(
      mismaRevista("Phys Ther", "Medicine & Science in Sports & Exercise"),
    ).toBe(false);
    expect(
      mismaRevista(
        "J Strength Cond Res 24:1",
        "Journal of Strength and Conditioning Research",
      ),
    ).toBe(true);
  });

  it("la URL pegada a la cita no cuenta como revista", () => {
    const r = parseCita(
      "Kubo K (2019). Effects of squat training. Eur J Appl Physiol 119:1933. https://link.springer.com/x",
    );
    expect(r?.revista).toBe("Eur J Appl Physiol 119:1933");
  });
});
