import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { requireOwner } from "@/lib/fullartOwner";
import { validateNewCard } from "@/lib/fullartValidate";

export const dynamic = "force-dynamic";

// Lägg till ett kort på en art, till exempel ett framtida IR som inte finns i arket.
export async function POST(req: NextRequest) {
  const owner = await requireOwner();
  if (owner instanceof NextResponse) return owner;
  const body = await req.json().catch(() => null);
  const v = validateNewCard(body);
  if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });
  const c = v.value;

  const { data, error } = await supabaseAdmin
    .from("fullart_cards")
    .insert({
      dex_no: c.dexNo,
      card_name: c.cardName,
      set_name: c.setName,
      card_number: c.cardNumber,
      category: c.category,
      year: c.year,
      source: "manual",
      physical_key: c.physicalKey,
    })
    .select("id")
    .single();
  if (error) {
    if (error.code === "23505") return NextResponse.json({ error: "Kortet finns redan för den arten." }, { status: 409 });
    if (error.code === "23503") return NextResponse.json({ error: "Arten finns inte." }, { status: 400 });
    return NextResponse.json({ error: "Kunde inte lägga till kortet." }, { status: 500 });
  }
  return NextResponse.json({ ok: true, id: data.id });
}
