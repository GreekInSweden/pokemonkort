import { createClient } from "@supabase/supabase-js";
import { noStoreFetch } from "@/lib/fullartFetch";

// Egen service-role-klient för Pokédex-läsningar, utan Next.js fetch-cache.
// Bara för server-kod (Server Components och route handlers).
export const fullartDb = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  {
    auth: { persistSession: false },
    global: { fetch: noStoreFetch((...args) => fetch(...args)) },
  }
);
