import { fullartDb as supabaseAdmin } from "@/lib/fullartDb";
import { escapeLike } from "@/lib/fullartValidate";

export interface PokedexProfile {
  id: string;
  memberId: string;
  title: string;
  ownerUsername: string;
}

export interface PokedexCard {
  id: string;
  dexNo: number;
  cardName: string;
  setName: string;
  cardNumber: string;
  category: string;
  year: number | null;
  priceSek: number | null;
  source: "import" | "manual";
  physicalKey: string;
  imageUrl: string | null;
}

export interface PokedexPick {
  cardId: string;
  note: string | null;
  owned: boolean;
  ownedImageUrl: string | null;
}

export interface SpeciesOverview {
  dexNo: number;
  name: string;
  gen: number | null;
  cardCount: number;
  pickedCardId: string | null;
  owned: boolean;
}

export const OWNER_USERNAME = "Greek_In_Sweden";
const PAGE = 1000; // PostgREST-taket

async function fetchAllRows<T>(
  build: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>
): Promise<T[]> {
  const all: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await build(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    all.push(...(data ?? []));
    if (!data || data.length < PAGE) break;
  }
  return all;
}

export function imageUrlFor(path: string | null): string | null {
  if (!path) return null;
  return supabaseAdmin.storage.from("fullart").getPublicUrl(path).data.publicUrl;
}

export async function getPokedexProfile(username: string): Promise<PokedexProfile | null> {
  const { data: member } = await supabaseAdmin
    .from("members")
    .select("id, username")
    .ilike("username", escapeLike(username))
    .maybeSingle();
  if (!member) return null;
  const { data: profile } = await supabaseAdmin
    .from("fullart_profiles")
    .select("id, member_id, title, is_public")
    .eq("member_id", member.id)
    .eq("rule_code", "fullart")
    .maybeSingle();
  if (!profile || !profile.is_public) return null;
  return {
    id: profile.id,
    memberId: profile.member_id,
    title: profile.title,
    ownerUsername: member.username as string,
  };
}

export async function getSpeciesOverview(profileId: string): Promise<SpeciesOverview[]> {
  const species = await fetchAllRows<{ dex_no: number; name: string; gen: number | null }>((a, b) =>
    supabaseAdmin.from("fullart_species").select("dex_no, name, gen").order("dex_no").range(a, b)
  );
  const cardRows = await fetchAllRows<{ dex_no: number }>((a, b) =>
    supabaseAdmin.from("fullart_cards").select("dex_no").order("id").range(a, b)
  );
  const counts = new Map<number, number>();
  for (const c of cardRows) counts.set(c.dex_no, (counts.get(c.dex_no) ?? 0) + 1);

  const picks = await fetchAllRows<{ dex_no: number; card_id: string; owned: boolean }>((a, b) =>
    supabaseAdmin
      .from("fullart_picks")
      .select("dex_no, card_id, owned")
      .eq("profile_id", profileId)
      .order("dex_no")
      .range(a, b)
  );
  const pickByDex = new Map(picks.map((p) => [p.dex_no, p]));

  return species.map((s) => ({
    dexNo: s.dex_no,
    name: s.name,
    gen: s.gen,
    cardCount: counts.get(s.dex_no) ?? 0,
    pickedCardId: pickByDex.get(s.dex_no)?.card_id ?? null,
    owned: pickByDex.get(s.dex_no)?.owned ?? false,
  }));
}

export async function getSpeciesDetail(
  profileId: string,
  dexNo: number
): Promise<{
  species: { dexNo: number; name: string; gen: number | null } | null;
  cards: PokedexCard[];
  pick: PokedexPick | null;
}> {
  const { data: sp } = await supabaseAdmin
    .from("fullart_species")
    .select("dex_no, name, gen")
    .eq("dex_no", dexNo)
    .maybeSingle();
  if (!sp) return { species: null, cards: [], pick: null };

  const { data: cardRows } = await supabaseAdmin
    .from("fullart_cards")
    .select("id, dex_no, card_name, set_name, card_number, category, year, price_sek, source, physical_key, image_url")
    .eq("dex_no", dexNo)
    .order("price_sek", { ascending: true, nullsFirst: false });

  const { data: pickRow } = await supabaseAdmin
    .from("fullart_picks")
    .select("card_id, note, owned, owned_image_path")
    .eq("profile_id", profileId)
    .eq("dex_no", dexNo)
    .maybeSingle();

  return {
    species: { dexNo: sp.dex_no, name: sp.name, gen: sp.gen },
    cards: (cardRows ?? []).map((c) => ({
      id: c.id,
      dexNo: c.dex_no,
      cardName: c.card_name,
      setName: c.set_name,
      cardNumber: c.card_number,
      category: c.category,
      year: c.year,
      priceSek: c.price_sek,
      source: c.source,
      physicalKey: c.physical_key,
      imageUrl: c.image_url ?? null,
    })),
    pick: pickRow
      ? {
          cardId: pickRow.card_id,
          note: pickRow.note,
          owned: pickRow.owned,
          ownedImageUrl: imageUrlFor(pickRow.owned_image_path),
        }
      : null,
  };
}
