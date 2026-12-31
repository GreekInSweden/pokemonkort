import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getCurrentMember } from "@/lib/currentMember";
import { hasDuplicates } from "@/lib/duplicates";

export const dynamic = "force-dynamic";

// Sälja/Byta för en enskild dubblett på sidan Mina dubbletter. Raden måste
// tillhöra medlemmen, vara ett "Har" och faktiskt ha en dubblett.
export async function POST(req: NextRequest) {
  const member = await getCurrentMember();
  if (!member) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const { id, field, value } = body as { id?: string; field?: string; value?: boolean };
  if (!id || (field !== "sellable" && field !== "tradeable") || typeof value !== "boolean") {
    return NextResponse.json({ error: "Ogiltig förfrågan." }, { status: 400 });
  }

  const { data: row } = await supabaseAdmin
    .from("member_cards")
    .select("id, quantity, keep_quantity")
    .eq("id", id)
    .eq("member_id", member.id)
    .eq("status", "have")
    .maybeSingle();
  if (!row || !hasDuplicates(row as any)) {
    return NextResponse.json({ error: "Kortet har ingen dubblett." }, { status: 404 });
  }

  const { error } = await supabaseAdmin
    .from("member_cards")
    .update({ [field]: value })
    .eq("id", id)
    .eq("member_id", member.id);
  if (error) {
    return NextResponse.json({ error: "Kunde inte spara." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
