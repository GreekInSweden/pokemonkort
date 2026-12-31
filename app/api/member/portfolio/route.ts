import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getCurrentMember } from "@/lib/currentMember";
import { Variant } from "@/lib/types";
import { getMembershipState, canUseSet } from "@/lib/membership";
import { resolveCounts } from "@/lib/duplicates";

export const dynamic = "force-dynamic";

// Returns this member's whole have/want list — used to pre-check boxes
// when they browse a set. A specific set can be requested with
// ?setId=... to keep the response small; otherwise every entry comes
// back (handy for a "my portfolio" overview).
export async function GET(req: NextRequest) {
  const member = await getCurrentMember();
  if (!member) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }

  const setId = req.nextUrl.searchParams.get("setId");

  const { data, error } = await supabaseAdmin
    .from("member_cards")
    .select(
      "card_id, variant, status, quantity, keep_quantity, sellable, tradeable, parallel_tier_id, cards(id, number, name, set_id)"
    )
    .eq("member_id", member.id);
  if (error) {
    return NextResponse.json({ error: "Kunde inte hämta din portfölj." }, { status: 500 });
  }

  const filtered = setId
    ? (data ?? []).filter((r: any) => r.cards?.set_id === setId)
    : data ?? [];

  return NextResponse.json({ entries: filtered });
}

export async function POST(req: NextRequest) {
  const member = await getCurrentMember();
  if (!member) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }

  const body = await req.json();
  const { cardId, variant, status, quantity, keepQuantity, sellable, tradeable, parallelTierId } = body as {
    cardId: string;
    variant: Variant;
    status: "have" | "want";
    quantity?: number;
    // Hur många exemplar man behåller; resten är dubbletter.
    keepQuantity?: number;
    sellable?: boolean;
    tradeable?: boolean;
    // Optional — vilken Topps-parallel (t.ex. "Gold Rainbow Foil /50")
    // det gäller. null/saknas = det vanliga/standardkortet, utan parallel.
    // Pokémon-kort har aldrig detta.
    parallelTierId?: string | null;
  };

  if (!cardId || !variant || !status) {
    return NextResponse.json({ error: "Något saknas." }, { status: 400 });
  }

  const normalizedParallelTierId = parallelTierId ?? null;

  // Betalnivå (om påslagen i admin): gratis medlemmar får bara fylla i
  // sina första 3 set. Se lib/membership.ts.
  const membership = await getMembershipState(member.id);
  if (membership.enabled && !membership.paid) {
    const { data: cardRow } = await supabaseAdmin
      .from("cards")
      .select("set_id")
      .eq("id", cardId)
      .maybeSingle();
    if (cardRow && !canUseSet(membership, cardRow.set_id)) {
      return NextResponse.json(
        {
          error:
            "Du har använt dina 3 gratis set. Bli medlem för att fylla i fler.",
          code: "paywall",
        },
        { status: 402 }
      );
    }
  }

  // Har och Vill ha utesluter varandra för samma kort+variant+parallel:
  // - "Vill ha" nekas om man redan har kortet (klicka bort Har först).
  // - "Har" tar automatiskt bort ett ev. "Vill ha" på samma kort.
  {
    const other = status === "have" ? "want" : "have";
    let q = supabaseAdmin
      .from("member_cards")
      .select("id")
      .eq("member_id", member.id)
      .eq("card_id", cardId)
      .eq("variant", variant)
      .eq("status", other);
    q = normalizedParallelTierId
      ? q.eq("parallel_tier_id", normalizedParallelTierId)
      : q.is("parallel_tier_id", null);
    const { data: otherRows } = await q;
    if (otherRows && otherRows.length > 0) {
      if (status === "want") {
        return NextResponse.json(
          { error: "Du har redan det här kortet -- klicka bort Har först." },
          { status: 409 }
        );
      }
      await supabaseAdmin
        .from("member_cards")
        .delete()
        .in(
          "id",
          otherRows.map((r: any) => r.id)
        );
    }
  }

  // Leta alltid upp en ev. befintlig rad för hand. Fält som klienten inte
  // skickar (antal, behåller, Sälja/Byta) behålls som de är -- ett klick på
  // Sälja/Byta får aldrig nollställa antalet. Postgres ser NULL som skilt
  // från NULL i en unik nyckel, så upsert räcker inte när parallel saknas.
  let existingQuery = supabaseAdmin
    .from("member_cards")
    .select("id, quantity, keep_quantity, sellable, tradeable")
    .eq("member_id", member.id)
    .eq("card_id", cardId)
    .eq("variant", variant)
    .eq("status", status);
  existingQuery = normalizedParallelTierId
    ? existingQuery.eq("parallel_tier_id", normalizedParallelTierId)
    : existingQuery.is("parallel_tier_id", null);
  const { data: existing } = await existingQuery.maybeSingle();

  const counts = resolveCounts(
    { quantity, keepQuantity },
    existing ? { quantity: existing.quantity ?? 1, keep_quantity: existing.keep_quantity ?? 1 } : null
  );

  const row = {
    member_id: member.id,
    card_id: cardId,
    variant,
    status,
    quantity: counts.quantity,
    keep_quantity: status === "have" ? counts.keepQuantity : 0,
    // Only meaningful for "have" rows — whether the member is actually
    // open to selling/trading this specific card, not just tracking it.
    // Saknas fältet i anropet behålls det sparade värdet.
    sellable: status === "have" ? (sellable ?? existing?.sellable ?? false) : false,
    tradeable: status === "have" ? (tradeable ?? existing?.tradeable ?? false) : false,
    parallel_tier_id: normalizedParallelTierId,
  };

  const { error } = existing
    ? await supabaseAdmin.from("member_cards").update(row).eq("id", existing.id)
    : await supabaseAdmin.from("member_cards").insert(row);

  if (error) {
    return NextResponse.json({ error: "Kunde inte spara." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const member = await getCurrentMember();
  if (!member) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }

  const body = await req.json();
  const { cardId, variant, status, parallelTierId } = body as {
    cardId: string;
    variant: Variant;
    status: "have" | "want";
    parallelTierId?: string | null;
  };

  if (!cardId || !variant || !status) {
    return NextResponse.json({ error: "Något saknas." }, { status: 400 });
  }

  let query = supabaseAdmin
    .from("member_cards")
    .delete()
    .eq("member_id", member.id)
    .eq("card_id", cardId)
    .eq("variant", variant)
    .eq("status", status);

  query = parallelTierId ? query.eq("parallel_tier_id", parallelTierId) : query.is("parallel_tier_id", null);

  const { error } = await query;

  if (error) {
    return NextResponse.json({ error: "Kunde inte ta bort." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
