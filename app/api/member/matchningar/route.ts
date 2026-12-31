import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getCurrentMember } from "@/lib/currentMember";
import { hasDuplicates } from "@/lib/duplicates";
import { fetchAllRows } from "@/lib/fetchAllRows";

export const dynamic = "force-dynamic";

// Lists the logged-in member's own "vill ha" cards that at least one
// other member currently has. Deliberately anonymous at this stage —
// just the card and how many other members have it — nobody's identity
// or contact details are returned here. Use
// POST /api/member/matchningar/reveal to actually see who, one card at
// a time, once the member decides they want to reach out.
//
// Både önskelistan och de utbjudna korten hämtas sida för sida (databasen
// ger högst 1000 rader per fråga) och matchas sedan i minnet -- i stället
// för en fråga per önskat kort, vilket blev över tusen frågor för en stor
// önskelista.
export async function GET() {
  const member = await getCurrentMember();
  if (!member) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }

  const { data: wants, error: wantsError } = await fetchAllRows<any>((from, to) =>
    supabaseAdmin
      .from("member_cards")
      .select(
        "id, card_id, variant, parallel_tier_id, cards(number, name, sets(name)), parallel_tiers(name)"
      )
      .eq("member_id", member.id)
      .eq("status", "want")
      .order("id")
      .range(from, to)
  );
  if (wantsError) {
    return NextResponse.json({ error: "Kunde inte hämta dina matchningar." }, { status: 500 });
  }
  if (wants.length === 0) {
    return NextResponse.json({ matches: [] });
  }

  // Alla andras utbjudna dubbletter. Bara rader medlemmen själv valt att
  // sälja/byta och som är dubbletter (fler än de behåller) räknas -- någon
  // som bara katalogiserar sin egen samling ska inte synas som match.
  const { data: offered, error: offeredError } = await fetchAllRows<any>((from, to) =>
    supabaseAdmin
      .from("member_cards")
      .select("id, card_id, variant, parallel_tier_id, sellable, tradeable, quantity, keep_quantity")
      .eq("status", "have")
      .or("sellable.eq.true,tradeable.eq.true")
      .neq("member_id", member.id)
      .order("id")
      .range(from, to)
  );
  if (offeredError) {
    return NextResponse.json({ error: "Kunde inte hämta dina matchningar." }, { status: 500 });
  }

  // Ett önskemål om en specifik Topps-parallel (t.ex. "Gold Rainbow Foil
  // /50") matchar bara en have av EXAKT den parallellen -- inte det vanliga
  // kortet och inte en annan parallel. Därför ingår parallell i nyckeln.
  const offeredByKey = new Map<string, any[]>();
  for (const h of offered) {
    if (!hasDuplicates(h)) continue;
    const k = `${h.card_id}:${h.variant}:${h.parallel_tier_id ?? ""}`;
    const list = offeredByKey.get(k);
    if (list) list.push(h);
    else offeredByKey.set(k, [h]);
  }

  const matches = [];
  for (const w of wants) {
    const haves = offeredByKey.get(`${w.card_id}:${w.variant}:${w.parallel_tier_id ?? ""}`);
    if (!haves || haves.length === 0) continue;
    matches.push({
      cardId: w.card_id,
      cardNumber: w.cards?.number ?? 0,
      cardName: w.cards?.name ?? "Okänt kort",
      setName: w.cards?.sets?.name ?? "",
      variant: w.variant,
      parallelTierId: w.parallel_tier_id ?? null,
      parallelTierName: w.parallel_tiers?.name ?? null,
      matchCount: haves.length,
      sellCount: haves.filter((h: any) => h.sellable).length,
      tradeCount: haves.filter((h: any) => h.tradeable).length,
    });
  }

  return NextResponse.json({ matches });
}
