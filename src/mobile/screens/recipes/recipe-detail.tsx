"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import {
  CalendarPlus,
  Check,
  Clock,
  Copy,
  ListChecks,
  PenLine,
  Plus,
  Search,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";
import { searchDayFoods } from "@/features/foods/day-search-actions";
import type { LibraryFood } from "@/features/foods/queries";
import { MEAL_TYPES } from "@/features/nutrition/schemas";
import {
  addRecipeIngredient,
  addRecipeToPlan,
  deleteRecipe,
  duplicateRecipe,
  removeRecipeIngredient,
  updateRecipeIngredient,
} from "@/features/recipes/actions";
import {
  addRecipeStep,
  removeRecipeStep,
  updateRecipeNotes,
} from "@/features/recipes/step-actions";
import { scaleIngredientsToServings } from "@/features/recipes/lib/recipe-macros";
import type {
  RecipeDetail,
  RecipeIngredientView,
} from "@/features/recipes/queries";
import { messages } from "@/i18n/es-419";
import { todayLocalISO } from "@/lib/dates";
import { useDraft } from "@/hooks/use-draft";
import { triggerHaptic } from "@/lib/haptics";
import { BackButton } from "@/mobile/ui/back-button";
import { Stepper } from "@/mobile/ui/controls";
import { FoodThumb } from "@/mobile/ui/food-thumb";
import { Sheet } from "@/mobile/ui/sheet";
import { gramos, kcal } from "@/mobile/screens/nutrition/format";
import { RecipePhoto } from "./recipes-list";

const t = messages.recipes;
const n = messages.nutrition;
const COOKED = { crudo: "crudo", cocido: "cocido" } as const;

type Result = { error: string } | { success: true } | undefined | void;

/** Una fila de ingrediente; el dueño edita la cantidad o la quita. */
function Ingredient({
  ingredient,
  editable,
}: {
  ingredient: RecipeIngredientView;
  editable: boolean;
}) {
  // Sigue la cantidad guardada (ver useDraft): una copia fija se quedaba con
  // la cifra vieja si el ingrediente cambiaba por otro camino.
  const [qty, setQty] = useDraft(String(ingredient.quantityG));
  const [pending, startTransition] = useTransition();
  const changed = Number(qty) !== ingredient.quantityG;
  const save = () => {
    const value = Number(qty);
    if (!value || value <= 0) return;
    startTransition(async () => {
      const r = await updateRecipeIngredient({
        ingredientId: ingredient.id,
        quantityG: value,
      });
      if ("error" in r) toast.error(r.error);
      else toast.success(t.ingredientUpdated);
    });
  };
  return (
    <li className="m-rec-ing">
      <span className="m-rec-ing-name">
        {ingredient.foodName}
        {ingredient.cookedState && (
          <small>{COOKED[ingredient.cookedState as "crudo" | "cocido"]}</small>
        )}
      </span>
      {editable ? (
        <>
          <span className="m-rec-ing-qty m-num">
            <input
              type="number"
              inputMode="decimal"
              min="1"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              onBlur={() => changed && save()}
              aria-label={`${n.quantity} (${n.grams}) — ${ingredient.foodName}`}
            />{" "}
            g
          </span>
          {changed ? (
            <button
              type="button"
              className="m-icon-btn m-press"
              aria-label={`${messages.common.save} — ${ingredient.foodName}`}
              disabled={pending}
              onClick={save}
            >
              <Check size={18} aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              className="m-icon-btn m-press"
              aria-label={`Quitar ${ingredient.foodName}`}
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  const r = await removeRecipeIngredient({
                    ingredientId: ingredient.id,
                  });
                  if ("error" in r) toast.error(r.error);
                  else toast.success(t.ingredientRemoved);
                })
              }
            >
              <Trash2 size={18} aria-hidden="true" />
            </button>
          )}
        </>
      ) : (
        <span className="m-rec-ing-qty m-num">
          {gramos(ingredient.quantityG)} g
        </span>
      )}
    </li>
  );
}

/** Buscar un alimento de la biblioteca y sumarlo con sus gramos. */
function AddIngredientSheet({
  recipeId,
  open,
  onOpenChange,
}: {
  recipeId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [q, setQ] = useState("");
  /* El resultado guarda la búsqueda que lo produjo: lo que se muestra se
     deriva de eso, sin borrar estado dentro del efecto. */
  const [result, setResult] = useState<{
    query: string;
    foods: LibraryFood[];
  } | null>(null);
  const [picked, setPicked] = useState<LibraryFood | null>(null);
  const [grams, setGrams] = useState(100);
  const [pending, startTransition] = useTransition();
  const query = q.trim();
  const foods =
    query.length >= 2 && result?.query === query ? result.foods : null;

  useEffect(() => {
    if (query.length < 2) return;
    let active = true;
    const timer = setTimeout(async () => {
      let found: LibraryFood[] = [];
      try {
        found = await searchDayFoods(query);
      } catch {
        // Sin resultados: el mensaje de «no se encontró» lo cubre.
      }
      if (active) setResult({ query, foods: found });
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  const close = () => {
    onOpenChange(false);
    setPicked(null);
    setQ("");
    setGrams(100);
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(o) => (o ? onOpenChange(true) : close())}
      title={t.addIngredient}
      layout="screen"
    >
      {picked ? (
        <div className="m-stack" style={{ gap: 14 }}>
          <div className="m-list-row">
            <FoodThumb
              imageUrl={picked.imageUrl}
              foodGroup={picked.foodGroup}
            />
            <span className="m-list-row-main">
              <span className="m-list-row-title">{picked.name}</span>
              <span className="m-list-row-sub m-num">
                {kcal(picked.calories)} kcal / 100 g
              </span>
            </span>
          </div>
          <Stepper
            label={n.quantity}
            value={grams}
            onChange={setGrams}
            step={10}
            min={10}
            max={5000}
            unit="g"
          />
          <button
            type="button"
            className="m-btn m-press"
            data-variant="primary"
            data-block=""
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const r = await addRecipeIngredient({
                  recipeId,
                  foodId: picked.id,
                  quantityG: grams,
                });
                if ("error" in r) toast.error(r.error);
                else {
                  triggerHaptic("success");
                  toast.success(t.ingredientAdded);
                  close();
                }
              })
            }
          >
            {pending ? "Agregando…" : t.addIngredient}
          </button>
          <button
            type="button"
            className="m-btn"
            data-variant="ghost"
            data-block=""
            onClick={() => setPicked(null)}
          >
            Elegir otro
          </button>
        </div>
      ) : (
        <div className="m-stack" style={{ gap: 12 }}>
          <label className="m-search">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              autoFocus
              placeholder={messages.foods.searchPlaceholder}
              aria-label={messages.foods.searchPlaceholder}
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </label>
          {foods && foods.length === 0 && (
            <p className="m-sheet-text">{messages.foods.external.noResults}</p>
          )}
          {foods && foods.length > 0 && (
            <ul className="m-stack" style={{ gap: 8 }}>
              {foods.map((f) => (
                <li key={f.id}>
                  <button
                    type="button"
                    className="m-list-row m-press"
                    onClick={() => setPicked(f)}
                  >
                    <FoodThumb imageUrl={f.imageUrl} foodGroup={f.foodGroup} />
                    <span className="m-list-row-main">
                      <span className="m-list-row-title">{f.name}</span>
                      <span className="m-list-row-sub m-num">
                        {[f.brand, `${kcal(f.calories)} kcal / 100 g`]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </span>
                    <Plus size={18} className="m-chevron" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Sheet>
  );
}

/**
 * La ficha de una receta en telefono: foto, nombre, macros por porcion,
 * ingredientes, pasos (se marcan mientras cocinas, sin guardarse) y notas.
 * Las acciones son las de escritorio: al plan, lista de compras, duplicar y,
 * si es tuya, editar, agregar ingredientes y pasos, o eliminar.
 */
export function RecipeDetailMobile({ recipe }: { recipe: RecipeDetail }) {
  const [planOpen, setPlanOpen] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [ingOpen, setIngOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [done, setDone] = useState<Set<string>>(new Set());
  const [draftStep, setDraftStep] = useState("");
  const [storage, setStorage] = useState(recipe.storageNotes ?? "");
  const [mealPrep, setMealPrep] = useState(recipe.mealPrepNotes ?? "");
  const [pending, startTransition] = useTransition();

  // Al plan
  const [date, setDate] = useState(todayLocalISO());
  const [mealType, setMealType] = useState<(typeof MEAL_TYPES)[number]>(
    MEAL_TYPES[0],
  );
  const [planServings, setPlanServings] = useState(1);
  // Lista de compras
  const [listServings, setListServings] = useState(recipe.servings);
  const lines = useMemo(() => {
    const qty = scaleIngredientsToServings(
      recipe.ingredients,
      recipe.servings,
      listServings,
    );
    return recipe.ingredients.map(
      (i, idx) => `${i.foodName}: ${gramos(qty[idx] ?? 0)} g`,
    );
  }, [recipe, listServings]);

  const run = (fn: () => Promise<Result>, ok?: string) =>
    startTransition(async () => {
      const r = await fn();
      if (r && "error" in r) toast.error(r.error);
      else if (ok) toast.success(ok);
    });

  const notesDirty =
    storage !== (recipe.storageNotes ?? "") ||
    mealPrep !== (recipe.mealPrepNotes ?? "");
  const steps = recipe.steps;
  const legacy = (recipe.instructions ?? "")
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="m-screen" data-m-fullscreen="">
      <header className="m-step-head">
        <BackButton fallback="/recetas" label="Volver a Recetas" />
        <span style={{ fontSize: 15, fontWeight: 700 }}>{t.title}</span>
        {recipe.isOwn && (
          <Link
            href={`/recetas/${recipe.id}?editar=1`}
            className="m-icon-btn m-press"
            style={{ marginLeft: "auto" }}
            aria-label={t.editRecipe}
          >
            <PenLine size={18} aria-hidden="true" />
          </Link>
        )}
      </header>

      {recipe.imageUrl ? (
        <div className="m-rec-hero">
          {/* eslint-disable-next-line @next/next/no-img-element -- URL de Supabase Storage */}
          <img src={recipe.imageUrl} alt="" fetchPriority="high" />
        </div>
      ) : null}

      <div className="m-body m-stagger">
        <div className="m-stack" style={{ gap: 8 }}>
          <h1 className="m-rec-title">{recipe.name}</h1>
          {recipe.description && (
            <p className="m-sub" style={{ fontSize: 15, lineHeight: 1.5 }}>
              {recipe.description}
            </p>
          )}
          <div className="m-rec-meta">
            <span>
              <span className="m-num">{recipe.servings}</span> {t.servingsWord}
            </span>
            {recipe.preparationMinutes ? (
              <span>
                <Clock size={12} aria-hidden="true" />
                <span className="m-num">{recipe.preparationMinutes}</span> min
              </span>
            ) : null}
            {recipe.difficulty && (
              <span>
                {
                  t.difficulties[
                    recipe.difficulty as keyof typeof t.difficulties
                  ]
                }
              </span>
            )}
            {recipe.tags.map((tag) => (
              <span key={tag} className="m-tag" data-tone="neutral">
                {tag}
              </span>
            ))}
            {recipe.allergens.length > 0 && (
              <span className="m-tag" data-tone="warn">
                <TriangleAlert size={11} aria-hidden="true" />
                {recipe.allergens.join(", ")}
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          className="m-btn m-press"
          data-variant="primary"
          data-block=""
          disabled={recipe.ingredients.length === 0}
          onClick={() => setPlanOpen(true)}
        >
          <CalendarPlus size={18} aria-hidden="true" />
          {t.addToPlan}
        </button>
        <div className="m-rec-actions">
          <button
            type="button"
            className="m-btn m-press"
            data-variant="soft"
            disabled={recipe.ingredients.length === 0}
            onClick={() => setListOpen(true)}
          >
            <ListChecks size={16} aria-hidden="true" />
            {t.shoppingList}
          </button>
          <button
            type="button"
            className="m-btn m-press"
            data-variant="soft"
            disabled={pending}
            onClick={() => run(() => duplicateRecipe({ recipeId: recipe.id }))}
          >
            <Copy size={16} aria-hidden="true" />
            Duplicar
          </button>
        </div>

        <section className="m-card" aria-labelledby="m-rec-macros">
          <h2 id="m-rec-macros" className="m-eyebrow">
            {t.macrosTitle}
          </h2>
          <div className="m-rec-kcal m-num">
            {kcal(recipe.perServing.calories)}
            <small>kcal {t.perServing}</small>
          </div>
          <dl className="m-rec-macro-row m-num">
            {[
              ["Proteína", recipe.perServing.proteinG],
              ["Carbos", recipe.perServing.carbohydrateG],
              ["Grasas", recipe.perServing.fatG],
              ["Fibra", recipe.perServing.fiberG],
            ].map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{gramos(Number(value))} g</dd>
              </div>
            ))}
          </dl>
          <p className="m-sub" style={{ fontSize: 12 }}>
            {t.totalRecipe}:{" "}
            <span className="m-num">{kcal(recipe.totals.calories)} kcal</span> ·
            P {gramos(recipe.totals.proteinG)} · C{" "}
            {gramos(recipe.totals.carbohydrateG)} · G{" "}
            {gramos(recipe.totals.fatG)}
          </p>
        </section>

        <section className="m-card" aria-labelledby="m-rec-ing">
          <h2 id="m-rec-ing" className="m-section">
            {t.ingredientsTitle}
          </h2>
          {recipe.ingredients.length === 0 ? (
            <p className="m-sheet-text">{t.noIngredients}</p>
          ) : (
            <ul className="m-stack" style={{ gap: 0 }}>
              {recipe.ingredients.map((i) => (
                <Ingredient key={i.id} ingredient={i} editable={recipe.isOwn} />
              ))}
            </ul>
          )}
          {recipe.isOwn && (
            <button
              type="button"
              className="m-btn m-press"
              data-variant="soft"
              data-block=""
              onClick={() => setIngOpen(true)}
            >
              <Plus size={16} aria-hidden="true" />
              {t.addIngredient}
            </button>
          )}
        </section>

        {(steps.length > 0 || legacy.length > 0 || recipe.isOwn) && (
          <section className="m-card" aria-labelledby="m-rec-steps">
            <h2 id="m-rec-steps" className="m-section">
              {t.stepsTitle}
            </h2>
            {steps.length > 0 ? (
              <>
                <p className="m-sub">{t.steps.description}</p>
                <ol className="m-stack" style={{ gap: 0 }}>
                  {steps.map((s, idx) => (
                    <li key={s.id} className="m-rec-step-row">
                      <button
                        type="button"
                        className="m-rec-step m-press"
                        data-done={done.has(s.id) ? "" : undefined}
                        aria-pressed={done.has(s.id)}
                        onClick={() => {
                          triggerHaptic("selection");
                          setDone((prev) => {
                            const next = new Set(prev);
                            if (next.has(s.id)) next.delete(s.id);
                            else next.add(s.id);
                            return next;
                          });
                        }}
                      >
                        <span className="m-rec-step-n m-num">
                          {done.has(s.id) ? (
                            <Check size={14} aria-hidden="true" />
                          ) : (
                            idx + 1
                          )}
                        </span>
                        <span>{s.instruction}</span>
                      </button>
                      {recipe.isOwn && (
                        <button
                          type="button"
                          className="m-icon-btn m-press"
                          aria-label={`Quitar el paso ${idx + 1}`}
                          disabled={pending}
                          onClick={() =>
                            run(() => removeRecipeStep({ stepId: s.id }))
                          }
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      )}
                    </li>
                  ))}
                </ol>
              </>
            ) : legacy.length > 0 ? (
              <div className="m-reader-body" style={{ fontSize: 15 }}>
                {legacy.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            ) : (
              <p className="m-sheet-text">
                Aún no hay pasos. Escribe el primero abajo.
              </p>
            )}
            {recipe.isOwn && (
              <form
                className="m-row"
                style={{ gap: 8 }}
                onSubmit={(e) => {
                  e.preventDefault();
                  const instruction = draftStep.trim();
                  if (!instruction) return;
                  run(async () => {
                    const r = await addRecipeStep({
                      recipeId: recipe.id,
                      instruction,
                    });
                    if (!("error" in r)) setDraftStep("");
                    return r;
                  });
                }}
              >
                <input
                  className="m-input"
                  style={{ flex: 1, minWidth: 0 }}
                  placeholder="Nuevo paso…"
                  aria-label="Nuevo paso"
                  value={draftStep}
                  onChange={(e) => setDraftStep(e.target.value)}
                  maxLength={500}
                />
                <button
                  type="submit"
                  className="m-icon-btn m-press"
                  aria-label="Agregar paso"
                  disabled={pending || !draftStep.trim()}
                >
                  <Plus size={18} aria-hidden="true" />
                </button>
              </form>
            )}
          </section>
        )}

        {(recipe.isOwn || recipe.storageNotes || recipe.mealPrepNotes) && (
          <section className="m-card" aria-labelledby="m-rec-notes">
            <h2 id="m-rec-notes" className="m-section">
              Notas
            </h2>
            {recipe.isOwn ? (
              <>
                <label className="m-field">
                  <span>{t.notes.storageTitle}</span>
                  <textarea
                    className="m-textarea"
                    rows={2}
                    maxLength={500}
                    value={storage}
                    onChange={(e) => setStorage(e.target.value)}
                    placeholder={t.notes.storagePlaceholder}
                  />
                </label>
                <label className="m-field">
                  <span>{t.notes.mealPrepTitle}</span>
                  <textarea
                    className="m-textarea"
                    rows={2}
                    maxLength={500}
                    value={mealPrep}
                    onChange={(e) => setMealPrep(e.target.value)}
                    placeholder={t.notes.mealPrepPlaceholder}
                  />
                </label>
                {notesDirty && (
                  <button
                    type="button"
                    className="m-btn m-press"
                    data-variant="soft"
                    data-block=""
                    disabled={pending}
                    onClick={() =>
                      run(
                        () =>
                          updateRecipeNotes({
                            recipeId: recipe.id,
                            storageNotes: storage || undefined,
                            mealPrepNotes: mealPrep || undefined,
                          }),
                        t.notes.saved,
                      )
                    }
                  >
                    {messages.common.save}
                  </button>
                )}
              </>
            ) : (
              <dl
                className="m-reader-facts"
                style={{
                  padding: 0,
                  boxShadow: "none",
                  background: "transparent",
                }}
              >
                {recipe.storageNotes && (
                  <div>
                    <dt>{t.notes.storageTitle}</dt>
                    <dd>{recipe.storageNotes}</dd>
                  </div>
                )}
                {recipe.mealPrepNotes && (
                  <div>
                    <dt>{t.notes.mealPrepTitle}</dt>
                    <dd>{recipe.mealPrepNotes}</dd>
                  </div>
                )}
              </dl>
            )}
          </section>
        )}

        {recipe.isOwn && (
          <button
            type="button"
            className="m-btn m-press"
            data-variant="danger"
            data-block=""
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 size={16} aria-hidden="true" />
            {t.deleteRecipe}
          </button>
        )}
      </div>

      <Sheet
        open={planOpen}
        onOpenChange={setPlanOpen}
        title={t.addToPlanTitle}
      >
        <label className="m-field">
          <span>{t.planDate}</span>
          <input
            type="date"
            className="m-input"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <div className="m-field">
          <span>{t.planMealType}</span>
          <div className="m-chips" role="group" aria-label={t.planMealType}>
            {MEAL_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                className="m-chip-toggle m-press"
                aria-pressed={mealType === type}
                onClick={() => setMealType(type)}
              >
                {n.mealTypes[type]}
              </button>
            ))}
          </div>
        </div>
        <div className="m-field">
          <span>{t.planServings}</span>
          <Stepper
            label={t.planServings}
            value={planServings}
            onChange={setPlanServings}
            step={0.5}
            min={0.5}
            max={20}
          />
        </div>
        <button
          type="button"
          className="m-btn m-press"
          data-variant="primary"
          data-block=""
          disabled={pending || !/^\d{4}-\d{2}-\d{2}$/.test(date)}
          onClick={() =>
            run(async () => {
              const r = await addRecipeToPlan({
                recipeId: recipe.id,
                date,
                mealType,
                servings: planServings,
              });
              if (!("error" in r)) {
                triggerHaptic("success");
                setPlanOpen(false);
              }
              return r;
            }, t.addedToPlan)
          }
        >
          {pending ? "Agregando…" : t.addToPlan}
        </button>
      </Sheet>

      <Sheet
        open={listOpen}
        onOpenChange={setListOpen}
        title={t.shoppingListTitle}
        description={`${t.shoppingListFor} ${listServings} ${t.servingsWord}`}
      >
        <Stepper
          label={t.planServings}
          value={listServings}
          onChange={setListServings}
          step={0.5}
          min={0.5}
          max={50}
        />
        <ul className="m-rec-list">
          {lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <button
          type="button"
          className="m-btn m-press"
          data-variant="primary"
          data-block=""
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(lines.join("\n"));
              toast.success(t.listCopied);
            } catch {
              toast.error("No pudimos copiar la lista.");
            }
          }}
        >
          <Copy size={16} aria-hidden="true" />
          {t.copyList}
        </button>
      </Sheet>

      <Sheet
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={t.deleteRecipe}
        description={t.deleteRecipeConfirm}
        icon={
          <span className="m-sheet-icon" data-tone="danger" aria-hidden="true">
            <Trash2 size={22} />
          </span>
        }
      >
        <button
          type="button"
          className="m-btn m-press"
          data-variant="destructive"
          data-block=""
          disabled={pending}
          onClick={() => run(() => deleteRecipe({ recipeId: recipe.id }))}
        >
          {messages.common.delete}
        </button>
        <button
          type="button"
          className="m-btn"
          data-variant="ghost"
          data-block=""
          onClick={() => setConfirmDelete(false)}
        >
          {messages.common.cancel}
        </button>
      </Sheet>

      {recipe.isOwn && (
        <AddIngredientSheet
          recipeId={recipe.id}
          open={ingOpen}
          onOpenChange={setIngOpen}
        />
      )}
    </div>
  );
}

/* La foto chica se reutiliza en la lista; aqui solo para que el import no
   quede sin uso cuando la receta no tiene imagen. */
export { RecipePhoto };
/** Exportada para su prueba: la cantidad sigue al dato (useDraft). */
export { Ingredient as IngredientRowMobile };
