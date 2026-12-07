import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { requireOwner } from "@/lib/pokedexOwner";
import { validateDexNo, validateNote } from "@/lib/pokedexValidate";

export const dynamic = "force-dynamic";

async function removeImage(path: string | null) {
  if (path) await supabaseAdmin.storage.from("pokedex").remove([path]);
}

// Välj (eller byt) kort för en art. Byte efter "Äger" kräver confirm: true.
export async function POST(req: NextRequest) {
  const owner = await requireOwner();
  if (owner instanceof NextResponse) return owner;

  const body = await req.json().catch(() => null);
  const dex = validateDexNo(body?.dexNo);
  if (!dex.ok) return NextResponse.json({ error: dex.error }, { status: 400 });
  const note = validateNote(body?.note);
  if (!note.ok) return NextResponse.json({ error: note.error }, { status: 400 });
  if (typeof body?.cardId !== "string") {
    return NextResponse.json({ error: "Kort saknas." }, { status: 400 });
  }

  const { data: card } = await supabaseAdmin
    .from("pokedex_cards")
    .select("id, dex_no, physical_key")
    .eq("id", body.cardId)
    .maybeSingle();
  if (!card || card.dex_no !== dex.value) {
    return NextResponse.json({ error: "Kortet hör inte till den arten." }, { status: 400 });
  }

  const { data: existing } = await supabaseAdmin
    .from("pokedex_picks")
    .select("card_id, owned, owned_image_path")
    .eq("profile_id", owner.profileId)
    .eq("dex_no", dex.value)
    .maybeSingle();

  if (existing && existing.card_id === card.id) {
    return NextResponse.json({ ok: true });
  }
  if (existing?.owned && body.confirm !== true) {
    return NextResponse.json(
      { error: "Du markerade redan ett kort som hemma. Bekräfta för att byta.", needsConfirm: true },
      { status: 409 }
    );
  }

  const { error } = await supabaseAdmin.from("pokedex_picks").upsert(
    {
      profile_id: owner.profileId,
      dex_no: dex.value,
      card_id: card.id,
      physical_key: card.physical_key,
      note: note.value,
      owned: false,
      owned_image_path: null,
      owned_at: null,
    },
    { onConflict: "profile_id,dex_no" }
  );
  if (error) {
    if (error.code === "23505") {
      return NextResponse.json(
        { error: "Det kortet är redan valt för en annan art." },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: "Kunde inte spara valet." }, { status: 500 });
  }
  await removeImage(existing?.owned_image_path ?? null);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const owner = await requireOwner();
  if (owner instanceof NextResponse) return owner;
  const body = await req.json().catch(() => null);
  const dex = validateDexNo(body?.dexNo);
  if (!dex.ok) return NextResponse.json({ error: dex.error }, { status: 400 });

  const { data: existing } = await supabaseAdmin
    .from("pokedex_picks")
    .select("owned, owned_image_path")
    .eq("profile_id", owner.profileId)
    .eq("dex_no", dex.value)
    .maybeSingle();
  if (existing?.owned && body?.confirm !== true) {
    return NextResponse.json(
      { error: "Du markerade redan ett kort som hemma. Bekräfta för att ta bort.", needsConfirm: true },
      { status: 409 }
    );
  }
  await supabaseAdmin.from("pokedex_picks").delete().eq("profile_id", owner.profileId).eq("dex_no", dex.value);
  await removeImage(existing?.owned_image_path ?? null);
  return NextResponse.json({ ok: true });
}
