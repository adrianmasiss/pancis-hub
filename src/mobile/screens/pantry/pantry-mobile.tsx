"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { searchDayFoods } from "@/features/foods/day-search-actions";
import type { LibraryFood } from "@/features/foods/queries";
import { addPantryFood, removePantryFood } from "@/features/pantry/actions";
import type { PantryItemView } from "@/features/pantry/queries";
import { messages } from "@/i18n/es-419";
import { triggerHaptic } from "@/lib/haptics";
import { FoodThumb } from "@/mobile/ui/food-thumb";
import { kcal } from "@/mobile/screens/nutrition/format";

const t = messages.pantry;

/**
 * Despensa en telefono: lo que tienes en casa, para que «Sustituir» prefiera
 * eso. Arriba se busca en la biblioteca y se agrega con un toque; abajo, la
 * lista con su basura. Las acciones son las de escritorio.
 */
export function PantryMobile({ items }: { items: PantryItemView[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  /* El resultado guarda la búsqueda que lo produjo: lo que se muestra se
     deriva de eso, sin borrar estado dentro del efecto. */
  const [result, setResult] = useState<{
    query: string;
    foods: LibraryFood[];
  } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const query = q.trim();
  const enDespensa = new Set(items.map((i) => i.foodId));
  const buscable = query.length >= 2;
  const foods = buscable && result?.query === query ? result.foods : null;
  const buscando = buscable && result?.query !== query;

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

  const add = (food: LibraryFood) => {
    setBusyId(food.id);
    startTransition(async () => {
      const r = await addPantryFood({ foodId: food.id });
      setBusyId(null);
      if ("error" in r) {
        toast.error(r.error);
        return;
      }
      triggerHaptic("success");
      toast.success(r.alreadyInPantry ? t.alreadyInPantry : t.added);
      setQ("");
      router.refresh();
    });
  };

  const remove = (item: PantryItemView) => {
    setBusyId(item.id);
    startTransition(async () => {
      const r = await removePantryFood({ foodId: item.foodId });
      setBusyId(null);
      if ("error" in r) {
        toast.error(r.error);
        return;
      }
      toast.success(t.removed);
      router.refresh();
    });
  };

  return (
    <div className="m-body m-stagger">
      <p className="m-sub">{t.description}</p>
      <label className="m-search">
        <Search size={18} aria-hidden="true" />
        <input
          type="search"
          placeholder={messages.foods.searchPlaceholder}
          aria-label={t.addTitle}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </label>

      {query.length >= 2 && (
        <section aria-live="polite" className="m-stack" style={{ gap: 8 }}>
          <p className="m-eyebrow">
            {buscando
              ? messages.common.loading
              : foods && foods.length === 0
                ? messages.foods.external.noResults
                : t.addTitle}
          </p>
          {foods && foods.length > 0 && (
            <ul className="m-stack" style={{ gap: 8 }}>
              {foods.map((f) => {
                const ya = enDespensa.has(f.id);
                return (
                  <li key={f.id}>
                    <button
                      type="button"
                      className="m-list-row m-press"
                      disabled={pending || ya}
                      aria-label={`${t.addButton} — ${f.name}`}
                      onClick={() => add(f)}
                    >
                      <FoodThumb
                        imageUrl={f.imageUrl}
                        foodGroup={f.foodGroup}
                      />
                      <span className="m-list-row-main">
                        <span className="m-list-row-title">{f.name}</span>
                        <span className="m-list-row-sub m-num">
                          {[f.brand, `${kcal(f.calories)} kcal / 100 g`]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      </span>
                      {ya ? (
                        <span className="m-tag" data-tone="ok">
                          En casa
                        </span>
                      ) : (
                        <span
                          className="m-rec-add"
                          data-busy={busyId === f.id ? "" : undefined}
                          aria-hidden="true"
                        >
                          <Plus size={18} strokeWidth={2.5} />
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      <section
        aria-labelledby="m-pantry-list"
        className="m-stack"
        style={{ gap: 8 }}
      >
        <h2 id="m-pantry-list" className="m-eyebrow">
          {items.length === 1
            ? t.countOne
            : t.count.replace("{count}", String(items.length))}
        </h2>
        {items.length === 0 ? (
          <div className="m-card">
            <p className="m-sheet-text">{t.empty}</p>
          </div>
        ) : (
          <ul className="m-stack" style={{ gap: 8 }}>
            {items.map((item) => (
              <li key={item.id} className="m-list-row">
                <FoodThumb
                  imageUrl={item.imageUrl}
                  foodGroup={item.foodGroup}
                />
                <span className="m-list-row-main">
                  <span className="m-list-row-title">{item.name}</span>
                  <span className="m-list-row-sub m-num">
                    {[item.brand, `${kcal(item.calories)} kcal / 100 g`]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
                <button
                  type="button"
                  className="m-icon-btn m-press"
                  aria-label={`${t.remove} ${item.name}`}
                  disabled={pending && busyId === item.id}
                  onClick={() => remove(item)}
                >
                  <Trash2 size={18} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
