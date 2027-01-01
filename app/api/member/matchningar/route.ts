import { SPORTKORT_ENABLED } from "@/lib/siteConfig";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getCurrentMember } from "@/lib/currentMember";
import { hasDuplicates } from "@/lib/duplicates";
import { fetchAllRows } from "@/lib/fetchAllRows";
import { cardmarketLink, CardRef } from "@/lib/cardmarket";
import { hasGradedPrice, pricechartingLink } from "@/lib/pricecharting";
import { getSwedishPrices } from "@/lib/swedishPrices";
import { swedishPriceText } from "@/lib/swedishPricesFormat";

export const dynamic = "force-dynamic";

// Lists the logged-in member's own "vill ha" cards that at least one
// other member currently has. Deliberately anonymous at this stage —
// just the card and how many other members have it — nobody's identity
// or contact details are returned here. Use
// POST /api/member/matchningar/reveal to actually see who, one card at
// a time, once the member decides they want to reach out.
export async function GET() {
  const member = await getCurrentMember();
  if (!member) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }

  // Sida för sida: databasen ger högst 1000 rader per fråga, och en stor
  // önskelista skulle annars bara kollas till hälften.
  const { data: wants } = await fetchAllRows<any>((from, to) =>
    supabaseAdmin
      .from("member_cards")
      .select(
        "id, card_id, variant, parallel_tier_id, cards(number, name, set_id, image_url, rarity, sets(name, product_line)), parallel_tiers(name)"
      )
      .eq("member_id", member.id)
      .eq("status", "want")
      .order("id")
      .range(from, to)
  );

  if (!wants || wants.length === 0) {
    return NextResponse.json({ matches: [] });
  }

  // Syskonkort per set (för Cardmarkets V1/V2-numrering), hämtas en gång per set.
  const siblingsBySet = new Map<string, CardRef[]>();
  async function siblingsFor(setId: string | undefined): Promise<CardRef[]> {
    if (!setId) return [];
    const cached = siblingsBySet.get(setId);
    if (cached) return cached;
    const { data } = await supabaseAdmin
      .from("cards")
      .select("name, number, image_url, rarity")
      .eq("set_id", setId);
    const list = ((data as CardRef[]) ?? []).map((c) => ({
      name: c.name,
      number: c.number,
      image_url: c.image_url,
      rarity: (c as any).rarity,
    }));
    siblingsBySet.set(setId, list);
    return list;
  }

  const matches = [];
  for (const w of wants as any[]) {
    if (!SPORTKORT_ENABLED && w.cards?.sets?.product_line === "sportkort") continue;
    // Only count "have" rows the other member actually opted in to
    // selling or trading — someone just cataloguing their own collection
    // shouldn't show up as a match. A want for a specific Topps-parallel
    // (t.ex. "Gold Rainbow Foil /50") only matches a have of EXACTLY that
    // parallel — not the plain card, and not a different parallel.
    let havesQuery = supabaseAdmin
      .from("member_cards")
      .select("sellable, tradeable, quantity, keep_quantity")
      .eq("card_id", w.card_id)
      .eq("variant", w.variant)
      .eq("status", "have")
      .or("sellable.eq.true,tradeable.eq.true")
      .neq("member_id", member.id);
    havesQuery = w.parallel_tier_id
      ? havesQuery.eq("parallel_tier_id", w.parallel_tier_id)
      : havesQuery.is("parallel_tier_id", null);
    const { data: havesRaw } = await havesQuery;
    // Bara dubbletter (fler än de man behåller) räknas som utbjudna.
    const haves = (havesRaw ?? []).filter((h: any) => hasDuplicates(h));

    const matchCount = haves.length;
    if (matchCount > 0) {
      const cardName = w.cards?.name ?? "Okänt kort";
      const cardNumber = w.cards?.number ?? 0;
      const setName = w.cards?.sets?.name ?? "";
      const cm = w.cards
        ? cardmarketLink(
            setName,
            { name: cardName, number: cardNumber, image_url: w.cards.image_url, rarity: w.cards.rarity },
            await siblingsFor(w.cards.set_id),
            { reverseHolo: w.variant === "reverse_holo" }
          )
        : null;
      matches.push({
        cardmarketUrl: cm?.url ?? null,
        cardmarketListUrl: cm?.listUrl ?? null,
        pricechartingUrl:
          w.cards && hasGradedPrice(w.cards.rarity, w.cards.sets?.name)
            ? pricechartingLink(setName, { name: cardName, number: cardNumber }).url
            : null,
        cardId: w.card_id,
        cardNumber: w.cards?.number ?? 0,
        cardName: w.cards?.name ?? "Okänt kort",
        setName: w.cards?.sets?.name ?? "",
        variant: w.variant,
        parallelTierId: w.parallel_tier_id ?? null,
        parallelTierName: w.parallel_tiers?.name ?? null,
        matchCount,
        sellCount: haves.filter((h: any) => h.sellable).length,
        tradeCount: haves.filter((h: any) => h.tradeable).length,
      });
    }
  }

  // Svenskt pris (butik / senast sålt hos oss) per matchat kort.
  const prices = await getSwedishPrices({
    cardIds: Array.from(new Set(matches.map((m) => m.cardId as string))),
  });
  return NextResponse.json({
    matches: matches.map((m) => ({
      ...m,
      swedishPrice: swedishPriceText(prices[m.cardId as string]),
    })),
  });
}
