import { redirect } from "next/navigation";
import { getCurrentMember } from "@/lib/currentMember";
import { fetchAllRows } from "@/lib/fetchAllRows";
import { createServerSupabase } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { Variant, Rarity, ParallelTier } from "@/lib/types";
import PortfolioChecklist from "@/components/PortfolioChecklist";
import SetPicker from "@/components/SetPicker";
import {
  getMembershipState,
  canUseSet,
  FREE_SET_LIMIT,
  PRICE_MONTH_SEK,
  PRICE_YEAR_SEK,
} from "@/lib/membership";

export const dynamic = "force-dynamic";

interface SetOption {
  id: string;
  slug: string;
  name: string;
  category_name: string;
  product_line?: "pokemon" | "sportkort";
}

interface VariantRow {
  id: string;
  variant: Variant;
}

interface CardRow {
  id: string;
  number: number;
  name: string;
  rarity: Rarity;
  image_url: string | null;
  card_variants: VariantRow[];
}

export default async function PortfolioPage({
  searchParams,
}: {
  searchParams: { set?: string };
}) {
  const member = await getCurrentMember();
  if (!member) {
    redirect("/konto/logga-in?next=/konto/portfolj");
  }

  const supabase = createServerSupabase();

  // Note: no is_visible filter here on purpose — the full historical
  // card catalog is imported with is_visible = false (it's not for sale,
  // just reference data), but members still need to be able to log cards
  // from any of it in their portfolio/wishlist.
  const { data: setsData } = await supabase
    .from("sets")
    .select("id, slug, name, category_name, product_line")
    .order("category_name")
    .order("name");
  const sets = (setsData as SetOption[]) ?? [];

  const selectedSlug = searchParams.set ?? sets[0]?.slug;
  const selectedSet = sets.find((s) => s.slug === selectedSlug) ?? null;

  // Betalnivå (av som standard -- slås på i Admin -> Medlemskap).
  const membership = await getMembershipState(member.id);
  const limited = membership.enabled && !membership.paid;
  const lockedSetIds = limited
    ? sets.filter((s) => !canUseSet(membership, s.id)).map((s) => s.id)
    : [];
  const selectedLocked = !!selectedSet && lockedSetIds.includes(selectedSet.id);
  const swishNumber = process.env.NEXT_PUBLIC_SWISH_NUMBER || "";

  let cards: CardRow[] = [];
  let ownEntries: {
    card_id: string;
    variant: Variant;
    status: "have" | "want";
    sellable: boolean;
    tradeable: boolean;
    parallel_tier_id: string | null;
  }[] = [];
  let parallelTiers: ParallelTier[] = [];

  if (selectedSet) {
    const { data: cardsData } = await supabase
      .from("cards")
      .select("id, number, name, rarity, image_url, card_variants(id, variant)")
      .eq("set_id", selectedSet.id)
      .order("number");
    cards = (cardsData as unknown as CardRow[]) ?? [];

    // Bara satt för Topps-set som faktiskt har definierade parallels (se
    // supabase/parallel_tiers.sql) — tom lista annars, då visar
    // PortfolioChecklist ingen parallel-väljare alls.
    const { data: tiersData } = await supabase
      .from("parallel_tiers")
      .select("id, set_id, name, channel, print_run, sort_order, image_url")
      .eq("set_id", selectedSet.id)
      .order("sort_order");
    parallelTiers = (tiersData as ParallelTier[]) ?? [];

    // member_cards is only readable by the admin login under RLS — a
    // member isn't a Supabase Auth user — so this has to go through the
    // service-role client, same as the /api/member/* routes, not the
    // anon-cookie client used for the public sets/cards above.
    //
    // Bara det valda setets rader hämtas, sida för sida: databasen ger högst
    // 1000 rader per fråga, och en medlem kan ha flera tusen kort totalt.
    // Utan det här kunde ett helt set se tomt ut fast korten finns sparade.
    const { data: entriesData } = await fetchAllRows<any>((from, to) =>
      supabaseAdmin
        .from("member_cards")
        .select(
          "id, card_id, variant, status, quantity, keep_quantity, sellable, tradeable, parallel_tier_id, cards!inner(set_id)"
        )
        .eq("member_id", member.id)
        .eq("cards.set_id", selectedSet.id)
        .order("id")
        .range(from, to)
    );
    ownEntries = entriesData;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-14">
      <h1 className="font-display text-3xl font-bold text-paper mb-1">
        Min portfölj
      </h1>
      <p className="text-mute mb-8 max-w-prose text-sm">
        Markera kort du äger och söker. Din lista är privat — andra ser
        bara aggregat på{" "}
        <a href="/mest-eftertraktade" className="text-gold hover:underline">
          Mest eftertraktade
        </a>{" "}
        och{" "}
        <a href="/konto/matchningar" className="text-gold hover:underline">
          Mina matchningar
        </a>
        .
      </p>

      {limited && (
        <p className="text-xs text-mute font-mono mb-3">
          Gratis: {membership.freeSetIds.length} av {FREE_SET_LIMIT} set använda
        </p>
      )}

      <SetPicker
        sets={sets}
        selectedSlug={selectedSlug}
        baseHref="/konto/portfolj"
        lockedSetIds={lockedSetIds}
      />

      {!selectedSet ? (
        <p className="text-mute">Inga set upplagda ännu.</p>
      ) : selectedLocked ? (
        <div className="border border-gold/40 bg-gold/5 rounded-md p-5 max-w-lg">
          <div className="font-display font-semibold text-paper mb-1">
            🔒 {selectedSet.name} kräver medlemskap
          </div>
          <p className="text-sm text-mute mb-3">
            Du har använt dina {FREE_SET_LIMIT} gratis set. Med medlemskap får du
            fri access till alla set: {PRICE_MONTH_SEK} kr/månad eller{" "}
            {PRICE_YEAR_SEK} kr/år.
          </p>
          <p className="text-sm text-paper">
            Swisha {PRICE_YEAR_SEK} kr till{" "}
            <span className="font-mono text-gold">
              {swishNumber || "[Swish-nummer]"}
            </span>{" "}
            och skriv ditt medlemsnummer (#{member.memberNumber}) i meddelandet.
            Din access aktiveras så snart betalningen har setts.
          </p>
        </div>
      ) : (
        <PortfolioChecklist
          setName={selectedSet.name}
          cards={cards}
          initialEntries={ownEntries}
          parallelTiers={parallelTiers}
        />
      )}
    </div>
  );
}
