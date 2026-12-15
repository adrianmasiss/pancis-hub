import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MealItemRow } from "@/features/nutrition/components/meal-item-row";
import type { MealItemView } from "@/features/nutrition/queries";

vi.mock("@/features/nutrition/actions", () => ({
  updateMealItemQuantity: vi.fn(),
  deleteMealItem: vi.fn(),
}));
vi.mock("@/features/nutrition/components/food-swap-sheet", () => ({
  FoodSwapSheet: () => null,
}));

const item = (quantityG: number): MealItemView => ({
  id: "item-1",
  foodId: "food-1",
  foodName: "Avena",
  foodBrand: null,
  cookedState: null,
  quantityG,
  servingEquivalence: null,
  foodPortions: [],
  macros: {
    calories: 300,
    proteinG: 10,
    carbohydrateG: 50,
    fatG: 5,
    fiberG: 4,
  },
  sodiumMg: null,
  sugarG: null,
  defaultServingAmount: 40,
  defaultServingUnit: "g",
});

const campo = () => screen.getByRole("spinbutton", { name: /Avena/ });
const guardar = () => screen.queryByRole("button", { name: /Guardar — Avena/ });

describe("MealItemRow — la cantidad sigue al dato", () => {
  it("si la cantidad cambia por otro camino, el campo la muestra sin «Guardar»", () => {
    const { rerender } = render(<MealItemRow item={item(80)} />);
    expect(campo()).toHaveValue(80);
    // Un intercambio o el refresco tras guardar reescriben la misma fila.
    rerender(<MealItemRow item={item(120)} />);
    expect(campo()).toHaveValue(120);
    expect(guardar()).toBeNull();
  });

  it("lo escrito se conserva si el dato no cambia", async () => {
    const { rerender } = render(<MealItemRow item={item(80)} />);
    await userEvent.clear(campo());
    await userEvent.type(campo(), "95");
    expect(guardar()).not.toBeNull();
    rerender(<MealItemRow item={item(80)} />);
    expect(campo()).toHaveValue(95);
  });
});
