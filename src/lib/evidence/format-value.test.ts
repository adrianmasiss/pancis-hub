import { describe, expect, it } from "vitest";
import { formatValue } from "./format-value";

describe("formatValue", () => {
  it("el corte de la cafeína se lee por dosis", () => {
    expect(
      formatValue({ cafe_h: 9, dosis_alta_mg: 200, dosis_alta_h: 13 }),
    ).toBe(
      "café de ~100 mg, horas antes de dormir: 9, dosis alta desde (mg): 200, pre-entreno o dosis alta, horas antes: 13",
    );
  });

  it("rangos y números", () => {
    expect(formatValue({ min: 2, max: 2.4 })).toBe("2 a 2.4");
    expect(formatValue(2.2)).toBe("2.2");
  });
});
