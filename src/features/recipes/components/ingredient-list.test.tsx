import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { IngredientList } from "@/features/recipes/components/ingredient-list";
import type { RecipeIngredientView } from "@/features/recipes/queries";

vi.mock("@/features/recipes/actions", () => ({
  addRecipeIngredient: vi.fn(),
  removeRecipeIngredient: vi.fn(),
  updateRecipeIngredient: vi.fn(),
}));
vi.mock("@/features/nutrition/actions", () => ({ searchFoods: vi.fn() }));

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

const lista = (quantityG: number) => (
  <IngredientList
    recipeId="receta-1"
    ingredients={[ingrediente(quantityG)]}
    editable
  />
);
const campo = () => screen.getByRole("spinbutton", { name: /Arroz/ });
const guardar = () => screen.queryByRole("button", { name: /Guardar — Arroz/ });

describe("IngredientList — la cantidad sigue al dato", () => {
  it("si el ingrediente cambia por otro camino, el campo lo muestra sin «Guardar»", () => {
    const { rerender } = render(lista(150));
    rerender(lista(200));
    expect(campo()).toHaveValue(200);
    expect(guardar()).toBeNull();
  });

  it("lo escrito se conserva si el dato no cambia", async () => {
    const { rerender } = render(lista(150));
    await userEvent.clear(campo());
    await userEvent.type(campo(), "175");
    expect(guardar()).not.toBeNull();
    rerender(lista(150));
    expect(campo()).toHaveValue(175);
  });
});
