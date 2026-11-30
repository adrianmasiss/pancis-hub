import { describe, expect, it } from "vitest";
import {
  condicionDeBusqueda,
  filtrarPorTexto,
  palabrasDeBusqueda,
} from "./exercise-search";

describe("palabrasDeBusqueda", () => {
  it("quita tildes, mayúsculas y palabras vacías", () => {
    expect(palabrasDeBusqueda("Curl de Bíceps con mancuernas")).toEqual([
      "curl",
      "biceps",
      "mancuernas",
    ]);
  });

  it("quita signos que romperían el filtro", () => {
    expect(palabrasDeBusqueda('press (inclinado), "smith" 50%')).toEqual([
      "press",
      "inclinado",
      "smith",
      "50",
    ]);
  });

  it("si sólo hay palabras vacías, las conserva", () => {
    expect(palabrasDeBusqueda("de")).toEqual(["de"]);
  });

  it("vacío no busca nada", () => {
    expect(palabrasDeBusqueda("  ")).toEqual([]);
    expect(condicionDeBusqueda("  ")).toBeNull();
  });
});

describe("condicionDeBusqueda", () => {
  it("una palabra va sola; varias, todas a la vez", () => {
    expect(condicionDeBusqueda("sentadilla")).toBe(
      "search_text.ilike.%sentadilla%",
    );
    expect(condicionDeBusqueda("dumbbell curl")).toBe(
      "and(search_text.ilike.%dumbbell%,search_text.ilike.%curl%)",
    );
  });
});

describe("filtrarPorTexto", () => {
  it("encadena una ilike por palabra", () => {
    const llamadas: string[] = [];
    const q = {
      ilike(columna: "search_text", patron: string) {
        llamadas.push(`${columna}:${patron}`);
        return q;
      },
    };
    filtrarPorTexto(q, "Bíceps curl");
    expect(llamadas).toEqual(["search_text:%biceps%", "search_text:%curl%"]);
  });
});
