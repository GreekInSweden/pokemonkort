// Supabase/PostgREST returnerar högst 1000 rader per fråga, även om man ber
// om fler. Den här hjälparen hämtar sida för sida tills alla rader är lästa.
// Frågan MÅSTE ha en stabil sortering (t.ex. .order("id")) -- annars kan rader
// hoppas över eller dubbleras mellan sidorna.
export async function fetchAllRows<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
  pageSize = 1000
): Promise<{ data: T[]; error: unknown }> {
  const all: T[] = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await page(from, from + pageSize - 1);
    if (error) return { data: all, error };
    const rows = data ?? [];
    all.push(...rows);
    if (rows.length < pageSize) break;
  }
  return { data: all, error: null };
}
