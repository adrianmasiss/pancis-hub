/**
 * Todas las filas de una consulta, por páginas de 1000: Supabase (PostgREST)
 * corta en 1000 sin avisar, y el catálogo de ejercicios tiene más. Sin esto,
 * lo que viene después en el orden (press, prensa, sentadilla…) se perdía.
 */
export async function allRows<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null }>,
  size = 1000,
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += size) {
    const { data } = await page(from, from + size - 1);
    rows.push(...(data ?? []));
    if (!data || data.length < size) return rows;
  }
}
