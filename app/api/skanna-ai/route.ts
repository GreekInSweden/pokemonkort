import { NextResponse } from "next/server";
import { SKANNA_ENABLED } from "@/lib/skannaFlag";
import { cookies } from "next/headers";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { MEMBER_SESSION_COOKIE, verifyMemberSession } from "@/lib/memberSession";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

// Läser av ett kort på ett foto med AI och returnerar namn och nummer.
// Gratis: GEMINI_API_KEY (Google AI Studio, gratis nivå, har dagliga gränser).
// Alternativ (kostar pengar): ANTHROPIC_API_KEY. Gemini används först om den finns.
// Nycklarna ligger bara på servern, aldrig som NEXT_PUBLIC_.
// Bara inloggade medlemmar får använda den (varje skanning kostar en
// liten summa), med en gräns per dygn.
const DAILY_LIMIT_MEMBER = 25;

const PROMPT = `Du ser ett foto av ett samlarkort (oftast Pokémon). Läs av det som är TRYCKT på kortet och svara med ENBART ett JSON-objekt, ingen annan text:
{"name": "kortets namn exakt som tryckt, t.ex. Pikachu ex", "number": "kortnumret före snedstrecket, bara siffror, t.ex. 029", "total": "talet efter snedstrecket, bara siffror, t.ex. 191", "code": "särnummer med bokstäver om kortet har ett, t.ex. RC29, TG12, GG30, SV12, H10, annars null", "set": "setets namn om det syns, annars null", "confidence": "high|medium|low"}
Regler: gissa aldrig. Om du inte kan läsa ett fält, sätt det till null. Numret sitter oftast längst ned till vänster eller höger. Skriv aldrig siffror du inte ser.`;

export async function POST(req: Request) {
  if (!SKANNA_ENABLED) return NextResponse.json({ error: "disabled" }, { status: 404 });
  const geminiKey = process.env.GEMINI_API_KEY;
  const anthropicKey = process.env.ANTHROPIC_API_KEY;
  if (!geminiKey && !anthropicKey) {
    return NextResponse.json({ error: "not_configured" }, { status: 503 });
  }

  const token = cookies().get(MEMBER_SESSION_COOKIE)?.value;
  let memberId: string | null = null;
  if (token) {
    try {
      memberId = (await verifyMemberSession(token)) ?? null;
    } catch {
      memberId = null;
    }
  }
  if (!memberId) return NextResponse.json({ error: "login_required" }, { status: 401 });

  const ip = getClientIp(req);
  if (!(await checkRateLimit(`skanna-ai:${memberId}`, DAILY_LIMIT_MEMBER, 86400))) {
    return NextResponse.json({ error: "limit" }, { status: 429 });
  }
  if (!(await checkRateLimit(`skanna-ai-ip:${ip}`, 60, 86400))) {
    return NextResponse.json({ error: "limit" }, { status: 429 });
  }

  let image: string | undefined;
  try {
    const body = await req.json();
    image = typeof body?.image === "string" ? body.image : undefined;
  } catch {
    /* ogiltig body */
  }
  const m = image?.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!m || m[2].length > 4_000_000) {
    return NextResponse.json({ error: "bad_image" }, { status: 400 });
  }

  try {
    let text = "";
    if (geminiKey) {
      const model = process.env.GEMINI_MODEL || "gemini-2.5-flash-lite";
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: "POST",
          headers: { "content-type": "application/json", "x-goog-api-key": geminiKey },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { inline_data: { mime_type: `image/${m[1]}`, data: m[2] } },
                  { text: PROMPT },
                ],
              },
            ],
            generationConfig: { responseMimeType: "application/json", temperature: 0, maxOutputTokens: 300 },
          }),
          signal: AbortSignal.timeout(25000),
        }
      );
      if (!r.ok) return NextResponse.json({ error: "ai_failed" }, { status: 502 });
      const j = await r.json();
      text = j?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    } else {
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": anthropicKey as string,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: process.env.ANTHROPIC_MODEL || "claude-haiku-4-5-20251001",
          max_tokens: 300,
          messages: [
            {
              role: "user",
              content: [
                { type: "image", source: { type: "base64", media_type: `image/${m[1]}`, data: m[2] } },
                { type: "text", text: PROMPT },
              ],
            },
          ],
        }),
        signal: AbortSignal.timeout(25000),
      });
      if (!r.ok) return NextResponse.json({ error: "ai_failed" }, { status: 502 });
      const j = await r.json();
      text = j?.content?.[0]?.text ?? "";
    }
    const json = text.match(/\{[\s\S]*\}/)?.[0];
    if (!json) return NextResponse.json({ error: "unreadable" }, { status: 422 });
    const p = JSON.parse(json);
    const digits = (v: any) => {
      const s = String(v ?? "").replace(/\D/g, "");
      return s ? parseInt(s, 10) : null;
    };
    const code =
      typeof p.code === "string" && /^(RC|TG|GG|SV|SH|H)\d{1,3}$/i.test(p.code.trim())
        ? p.code.trim().toUpperCase()
        : null;
    return NextResponse.json({
      name: typeof p.name === "string" ? p.name.slice(0, 60) : null,
      number: digits(p.number),
      total: digits(p.total),
      code,
      set: typeof p.set === "string" ? p.set.slice(0, 60) : null,
      confidence: ["high", "medium", "low"].includes(p.confidence) ? p.confidence : "low",
    });
  } catch {
    return NextResponse.json({ error: "ai_failed" }, { status: 502 });
  }
}
