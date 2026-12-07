import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { requireOwner } from "@/lib/pokedexOwner";
import { validateDexNo, validateNote } from "@/lib/pokedexValidate";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const owner = await requireOwner();
  if (owner instanceof NextResponse) return owner;
  const body = await req.json().catch(() => null);
  const dex = validateDexNo(body?.dexNo);
  if (!dex.ok) return NextResponse.json({ error: dex.error }, { status: 400 });
  const note = validateNote(body?.note);
  if (!note.ok) return NextResponse.json({ error: note.error }, { status: 400 });

  const { data, error } = await supabaseAdmin
    .from("pokedex_picks")
    .update({ note: note.value })
    .eq("profile_id", owner.profileId)
    .eq("dex_no", dex.value)
    .select("dex_no");
  if (error) return NextResponse.json({ error: "Kunde inte spara anteckningen." }, { status: 500 });
  if (!data || data.length === 0) {
    return NextResponse.json({ error: "Välj ett kort för arten först." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
