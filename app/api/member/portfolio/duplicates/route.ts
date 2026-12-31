import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getCurrentMember } from "@/lib/currentMember";
import { hasDuplicates } from "@/lib/duplicates";
import { fetchAllRows } from "@/lib/fetchAllRows";

export const dynamic = "force-dynamic";

// Sätter Sälja eller Byta på ALLA den inloggade medlemmens dubbletter på en
// gång ("Markera alla dubbletter som Byta"). Rör bara kort man har fler av
// än man behåller -- inget annat. PostgREST kan inte jämföra två kolumner,
// så raderna hämtas och filtreras här.
export async function POST(req: NextRequest) {
  const member = await getCurrentMember();
  if (!member) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const { field, value } = body as { field?: string; value?: boolean };
  if ((field !== "sellable" && field !== "tradeable") || typeof value !== "boolean") {
    return NextResponse.json({ error: "Ogiltig förfrågan." }, { status: 400 });
  }

  // Sida för sida -- databasen ger högst 1000 rader per fråga, och annars
  // skulle bara de första 1000 korten kontrolleras för dubbletter.
  const { data, error } = await fetchAllRows<any>((from, to) =>
    supabaseAdmin
      .from("member_cards")
      .select("id, quantity, keep_quantity")
      .eq("member_id", member.id)
      .eq("status", "have")
      .order("id")
      .range(from, to)
  );
  if (error) {
    return NextResponse.json({ error: "Kunde inte läsa din portfölj." }, { status: 500 });
  }

  const ids = (data ?? []).filter((r: any) => hasDuplicates(r)).map((r: any) => r.id);
  for (let i = 0; i < ids.length; i += 200) {
    const { error: upErr } = await supabaseAdmin
      .from("member_cards")
      .update({ [field]: value })
      .eq("member_id", member.id)
      .in("id", ids.slice(i, i + 200));
    if (upErr) {
      return NextResponse.json({ error: "Kunde inte spara." }, { status: 500 });
    }
  }

  return NextResponse.json({ ok: true, updated: ids.length });
}
