"use client";

import { useState, useTransition } from "react";
import { ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { createRecipe, updateRecipe } from "@/features/recipes/actions";
import type { RecipeDetail } from "@/features/recipes/queries";
import { recipeFormSchema } from "@/features/recipes/schemas";
import { messages } from "@/i18n/es-419";
import { toOptionalNumber } from "@/lib/forms";
import { FormField, FormScreen, FormSection } from "@/mobile/ui/form-screen";

const t = messages.recipes;

const DIFICULTADES = [
  { value: "", label: t.form.noDifficulty },
  { value: "facil", label: t.difficulties.facil },
  { value: "media", label: t.difficulties.media },
  { value: "dificil", label: t.difficulties.dificil },
] as const;

type Campos = {
  name: string;
  description: string;
  servings: string;
  preparationMinutes: string;
  difficulty: string;
  instructions: string;
  tags: string;
  allergens: string;
};

/**
 * Crear o editar una receta en telefono, con las mismas reglas que el dialogo
 * de escritorio (`recipeFormSchema`). Lo obligatorio arriba (nombre y
 * porciones); el resto, plegado. Los ingredientes y los pasos se agregan
 * despues, en la ficha.
 */
export function RecipeFormMobile({ recipe }: { recipe?: RecipeDetail }) {
  const back = recipe ? `/recetas/${recipe.id}` : "/recetas";
  const [v, setV] = useState<Campos>({
    name: recipe?.name ?? "",
    description: recipe?.description ?? "",
    servings: recipe ? String(recipe.servings) : "2",
    preparationMinutes: recipe?.preparationMinutes
      ? String(recipe.preparationMinutes)
      : "",
    difficulty: recipe?.difficulty ?? "",
    instructions: recipe?.instructions ?? "",
    tags: recipe?.tags.join(", ") ?? "",
    allergens: recipe?.allergens.join(", ") ?? "",
  });
  const [errores, setErrores] = useState<Partial<Record<keyof Campos, string>>>(
    {},
  );
  const [pending, startTransition] = useTransition();
  const [masOpen, setMasOpen] = useState(Boolean(recipe));
  const set = (k: keyof Campos) => (e: { target: { value: string } }) =>
    setV((prev) => ({ ...prev, [k]: e.target.value }));

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const parsed = recipeFormSchema.safeParse({
      name: v.name,
      description: v.description || undefined,
      servings: Number(v.servings),
      preparationMinutes: toOptionalNumber(v.preparationMinutes),
      difficulty: v.difficulty || undefined,
      instructions: v.instructions || undefined,
      tags: v.tags || undefined,
      allergens: v.allergens || undefined,
    });
    if (!parsed.success) {
      const next: typeof errores = {};
      for (const issue of parsed.error.issues) {
        const campo = issue.path[0] as keyof Campos;
        next[campo] ??=
          campo === "name"
            ? "Ponle un nombre (hasta 100 letras)."
            : campo === "servings"
              ? "Entre 0,5 y 50 porciones."
              : "Revisa este campo.";
      }
      setErrores(next);
      return;
    }
    setErrores({});
    startTransition(async () => {
      // Crear redirige a la ficha nueva desde el servidor.
      const r = recipe
        ? await updateRecipe({ ...parsed.data, recipeId: recipe.id })
        : await createRecipe(parsed.data);
      if (r && "error" in r) toast.error(r.error);
      else if (recipe) {
        toast.success(t.updated);
        history.back();
      }
    });
  };

  return (
    <FormScreen
      title={recipe ? t.editRecipe : t.createRecipe}
      back={back}
      onSubmit={submit}
      footer={
        <button
          type="submit"
          className="m-btn m-press"
          data-variant="primary"
          data-block=""
          disabled={pending}
        >
          {pending
            ? "Guardando…"
            : recipe
              ? messages.common.save
              : t.createRecipe}
        </button>
      }
    >
      <p className="m-sub">{t.form.hint}</p>
      <FormSection title={t.form.basics}>
        <FormField label={t.fields.name} error={errores.name}>
          <input
            className="m-input"
            value={v.name}
            onChange={set("name")}
            placeholder={t.form.namePlaceholder}
            autoFocus={!recipe}
            maxLength={100}
          />
        </FormField>
        <div className="m-form-grid">
          <FormField label={t.fields.servings} error={errores.servings}>
            <input
              className="m-input"
              type="number"
              inputMode="decimal"
              step="0.5"
              min="0.5"
              max="50"
              value={v.servings}
              onChange={set("servings")}
            />
          </FormField>
          <FormField label={t.form.time} optional>
            <input
              className="m-input"
              type="number"
              inputMode="numeric"
              min="1"
              max="600"
              placeholder="min"
              value={v.preparationMinutes}
              onChange={set("preparationMinutes")}
            />
          </FormField>
        </div>
      </FormSection>

      <button
        type="button"
        className="m-rec-fold m-press"
        aria-expanded={masOpen}
        aria-controls="m-rec-mas"
        onClick={() => setMasOpen(!masOpen)}
      >
        <span>Descripción, dificultad y etiquetas</span>
        <small>opcional</small>
        <ChevronDown
          size={18}
          className="m-disclosure-chevron"
          aria-hidden="true"
        />
      </button>
      <div className="m-disclosure-body" id="m-rec-mas" inert={!masOpen}>
        <div>
          <FormSection>
            <FormField label={t.form.description} optional>
              <textarea
                className="m-textarea"
                value={v.description}
                onChange={set("description")}
                maxLength={500}
                rows={3}
              />
            </FormField>
            <FormField label={t.fields.difficulty} optional>
              <div className="m-chips" role="group" aria-label={t.fields.difficulty}>
                {DIFICULTADES.map((d) => (
                  <button
                    key={d.value}
                    type="button"
                    className="m-chip-toggle m-press"
                    aria-pressed={v.difficulty === d.value}
                    onClick={() =>
                      setV((prev) => ({ ...prev, difficulty: d.value }))
                    }
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </FormField>
            <FormField label={t.fields.tags} hint={t.fields.tagsHelp} optional>
              <input
                className="m-input"
                value={v.tags}
                onChange={set("tags")}
                maxLength={200}
              />
            </FormField>
            <FormField
              label={t.fields.allergens}
              hint={t.fields.allergensHelp}
              optional
            >
              <input
                className="m-input"
                value={v.allergens}
                onChange={set("allergens")}
                maxLength={200}
              />
            </FormField>
            <FormField label={t.fields.instructions} optional>
              <textarea
                className="m-textarea"
                value={v.instructions}
                onChange={set("instructions")}
                placeholder={t.form.stepsPlaceholder}
                maxLength={4000}
                rows={5}
              />
            </FormField>
          </FormSection>
        </div>
      </div>
    </FormScreen>
  );
}
