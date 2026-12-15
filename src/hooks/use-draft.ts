import { useState } from "react";

type Draft<V> = { value: V; base: V };

/**
 * Un campo editable que parte de un dato del servidor y lo SIGUE.
 *
 * Copiar el dato a `useState` al montar lo congela: si cambia por otro camino
 * —el plan refrescado que llega después de guardar, un intercambio que
 * reescribe la misma fila, otra pestaña—, el campo seguía mostrando la cifra
 * vieja, aparecía «Guardar» y guardar la volvía a escribir (D-E2E-07).
 *
 * Aquí lo escrito vale mientras el dato del que partió siga siendo el mismo.
 * Si el dato cambia, gana el dato. Sin efectos: se deriva en el render.
 *
 * Devuelve el valor a mostrar, el setter (acepta función, como `useState`) y
 * `reset`, que descarta lo escrito.
 */
export function useDraft<V>(source: V) {
  const [draft, setDraft] = useState<Draft<V> | null>(null);
  const live = draft !== null && Object.is(draft.base, source);
  const value = live ? draft.value : source;

  const set = (next: V | ((current: V) => V)) =>
    setDraft((current) => {
      const base =
        current !== null && Object.is(current.base, source) ? current : null;
      const from = base ? base.value : source;
      return {
        value: typeof next === "function" ? (next as (c: V) => V)(from) : next,
        base: source,
      };
    });

  const reset = () => setDraft(null);

  return [value, set, reset] as const;
}
