import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { IngredientRowMobile } from "@/mobile/screens/recipes/recipe-detail";
import type { RecipeIngredientView } from "@/features/recipes/queries";

vi.mock("@/features/recipes/actions", () => ({
  addRecipeIngredient: vi.fn(),
  addRecipeToPlan: vi.fn(),
  deleteRecipe: vi.fn(),
  duplicateRecipe: vi.fn(),
  removeRecipeIngredient: vi.fn(),
  updateRecipeIngredient: vi.fn(),
}));
vi.mock("@/features/recipes/step-actions", () => ({
  addRecipeStep: vi.fn(),
  removeRecipeStep: vi.fn(),
  updateRecipeNotes: vi.fn(),
}));
vi.mock("@/features/foods/day-search-actions", () => ({
  searchDayFoods: vi.fn(),
}));

const ingrediente = (quantityG: number): RecipeIngredientView => ({
  id: "ing-1",
  foodId: "food-1",
  foodName: "Arroz",
  cookedState: null,
  quantityG,
  per100g: {
    calories: 130,
    proteinG: 2.7,
    carbohydrateG: 28,
    fatG: 0.3,
    fiberG: 0.4,
  },
});

const fila = (quantityG: number) => (
  <ul>
    <IngredientRowMobile ingredient={ingrediente(quantityG)} editable />
  </ul>
);
const campo = () => screen.getByRole("spinbutton", { name: /Arroz/ });
const guardar = () => screen.queryByRole("button", { name: /Guardar — Arroz/ });

describe("Ingrediente de receta (teléfono) — la cantidad sigue al dato", () => {
  it("si el ingrediente cambia por otro camino, el campo lo muestra sin «Guardar»", () => {
    const { rerender } = render(fila(150));
    rerender(fila(200));
    expect(campo()).toHaveValue(200);
    expect(guardar()).toBeNull();
    expect(screen.getByRole("button", { name: "Quitar Arroz" })).toBeVisible();
  });

  it("lo escrito se conserva si el dato no cambia", async () => {
    const { rerender } = render(fila(150));
    await userEvent.clear(campo());
    await userEvent.type(campo(), "175");
    expect(guardar()).not.toBeNull();
    rerender(fila(150));
    expect(campo()).toHaveValue(175);
  });
});
