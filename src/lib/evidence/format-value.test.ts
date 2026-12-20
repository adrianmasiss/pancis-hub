import { describe, expect, it } from "vitest";
import { formatValue } from "./format-value";

describe("formatValue", () => {
  it("el corte de la cafeína se lee por dosis", () => {
    expect(
      formatValue({ cafe_h: 9, cafe_max_mg: 110, dosis_alta_h: 13.5 }),
    ).toBe(
      "hasta un café, horas antes de dormir: 9, un café, hasta (mg): 110, más de un café, horas antes: 13.5",
    );
  });

  it("rangos y números", () => {
    expect(formatValue({ min: 2, max: 2.4 })).toBe("2 a 2.4");
    expect(formatValue(2.2)).toBe("2.2");
  });
});
