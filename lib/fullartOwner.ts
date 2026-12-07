import { NextResponse } from "next/server";
import { getCurrentMember } from "@/lib/currentMember";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

// Ger ägarens profil-id, eller ett färdigt felsvar (401 inte inloggad, 403 inte ägare).
export async function requireOwner(): Promise<
  { profileId: string; memberId: string } | NextResponse
> {
  const member = await getCurrentMember();
  if (!member) return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  const { data } = await supabaseAdmin
    .from("fullart_profiles")
    .select("id")
    .eq("member_id", member.id)
    .eq("rule_code", "fullart")
    .maybeSingle();
  if (!data) return NextResponse.json({ error: "Det här är inte din Pokédex." }, { status: 403 });
  return { profileId: data.id, memberId: member.id };
}
