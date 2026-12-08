// Next.js sparar annars fetch-svar i Data Cache, så nya kort i databasen syns inte direkt.
export function noStoreFetch(base: typeof fetch): typeof fetch {
  return ((input: RequestInfo | URL, init?: RequestInit) =>
    base(input, { ...init, cache: "no-store" })) as typeof fetch;
}
