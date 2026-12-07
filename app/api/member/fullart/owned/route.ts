import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { requireOwner } from "@/lib/fullartOwner";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { validateDexNo, validateImage } from "@/lib/fullartValidate";

export const dynamic = "force-dynamic";

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

// "Jag har fått kortet": laddar upp en bild och markerar arten som ägd.
export async function POST(req: NextRequest) {
  const owner = await requireOwner();
  if (owner instanceof NextResponse) return owner;

  const ok =
    (await checkRateLimit(`fullart-upload:member:${owner.memberId}`, 40, 60 * 60)) &&
    (await checkRateLimit(`fullart-upload:ip:${getClientIp(req)}`, 80, 60 * 60));
  if (!ok) return NextResponse.json({ error: "För många uppladdningar. Försök igen senare." }, { status: 429 });

  const form = await req.formData().catch(() => null);
  const dex = validateDexNo(form?.get("dexNo"));
  if (!dex.ok) return NextResponse.json({ error: dex.error }, { status: 400 });
  const file = form?.get("image");
  if (!(file instanceof File)) return NextResponse.json({ error: "Ingen bild hittades." }, { status: 400 });
  const img = validateImage(file);
  if (!img.ok) return NextResponse.json({ error: img.error }, { status: 400 });

  const { data: pick } = await supabaseAdmin
    .from("fullart_picks")
    .select("owned_image_path")
    .eq("profile_id", owner.profileId)
    .eq("dex_no", dex.value)
    .maybeSingle();
  if (!pick) return NextResponse.json({ error: "Välj ett kort för arten först." }, { status: 404 });

  const path = `${owner.profileId}/${dex.value}-${Date.now()}.${EXT[file.type]}`;
  const { error: upErr } = await supabaseAdmin.storage
    .from("fullart")
    .upload(path, file, { contentType: file.type, upsert: false });
  if (upErr) return NextResponse.json({ error: `Kunde inte ladda upp bilden: ${upErr.message}` }, { status: 500 });

  const { error } = await supabaseAdmin
    .from("fullart_picks")
    .update({ owned: true, owned_image_path: path, owned_at: new Date().toISOString() })
    .eq("profile_id", owner.profileId)
    .eq("dex_no", dex.value);
  if (error) {
    await supabaseAdmin.storage.from("fullart").remove([path]);
    return NextResponse.json({ error: "Kunde inte spara." }, { status: 500 });
  }
  if (pick.owned_image_path) await supabaseAdmin.storage.from("fullart").remove([pick.owned_image_path]);
  return NextResponse.json({ ok: true });
}

// Ångra "Äger": tar bort bilden och sätter tillbaka arten som vald.
export async function DELETE(req: NextRequest) {
  const owner = await requireOwner();
  if (owner instanceof NextResponse) return owner;
  const body = await req.json().catch(() => null);
  const dex = validateDexNo(body?.dexNo);
  if (!dex.ok) return NextResponse.json({ error: dex.error }, { status: 400 });

  const { data: pick } = await supabaseAdmin
    .from("fullart_picks")
    .select("owned_image_path")
    .eq("profile_id", owner.profileId)
    .eq("dex_no", dex.value)
    .maybeSingle();
  if (!pick) return NextResponse.json({ error: "Inget val att ändra." }, { status: 404 });
  await supabaseAdmin
    .from("fullart_picks")
    .update({ owned: false, owned_image_path: null, owned_at: null })
    .eq("profile_id", owner.profileId)
    .eq("dex_no", dex.value);
  if (pick.owned_image_path) await supabaseAdmin.storage.from("fullart").remove([pick.owned_image_path]);
  return NextResponse.json({ ok: true });
}
