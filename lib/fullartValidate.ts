export const NOTE_MAX = 500;
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const DEX_MAX = 1025;

// Samma kategorinamn som i arket, så att egna kort hamnar i rätt flik.
export const CATEGORIES = [
  "IR", "SIR", "IR-promo", "SIR-promo", "Illustrerad promo", "Full Art", "UR / Full Art",
  "Full Art-promo", "Shiny Full Art", "Rainbow", "Alternate Art", "GX", "Gold", "Gold / Secret",
  "Trainer Gallery", "Galarian Gallery", "Character Rare", "Mega Hyper Rare", "Mega Attack Rare",
  "Black White Rare", "RGB Rare", "Futuristic Rare", "Illustrerad Secret Rare",
];

type Result<T> = { ok: true; value: T } | { ok: false; error: string };

export function buildPhysicalKey(setName: string, cardNumber: string): string {
  return `${setName}|${cardNumber}`;
}

export function validateNote(v: unknown): Result<string | null> {
  if (v === undefined || v === null) return { ok: true, value: null };
  if (typeof v !== "string") return { ok: false, error: "Anteckningen måste vara text." };
  const t = v.trim();
  if (t.length > NOTE_MAX) return { ok: false, error: `Anteckningen är för lång (max ${NOTE_MAX} tecken).` };
  return { ok: true, value: t === "" ? null : t };
}

export function validateDexNo(v: unknown): Result<number> {
  const n = typeof v === "string" ? Number(v) : v;
  if (typeof n !== "number" || !Number.isInteger(n) || n < 1 || n > DEX_MAX) {
    return { ok: false, error: "Ogiltigt Pokédex-nummer." };
  }
  return { ok: true, value: n };
}

export interface NewCardInput {
  dexNo: number;
  cardName: string;
  setName: string;
  cardNumber: string;
  category: string;
  year: number | null;
  physicalKey: string;
}

export function validateNewCard(body: unknown): Result<NewCardInput> {
  if (!body || typeof body !== "object") return { ok: false, error: "Ogiltig förfrågan." };
  const b = body as Record<string, unknown>;
  const dex = validateDexNo(b.dexNo);
  if (!dex.ok) return dex;
  const text = (x: unknown) => (typeof x === "string" ? x.trim() : "");
  const cardName = text(b.cardName);
  const setName = text(b.setName);
  const cardNumber = text(b.cardNumber);
  const category = text(b.category);
  if (!cardName || !setName || !cardNumber) return { ok: false, error: "Namn, set och kortnummer krävs." };
  if (cardName.length > 120 || setName.length > 120 || cardNumber.length > 30) {
    return { ok: false, error: "Något fält är för långt." };
  }
  if (!CATEGORIES.includes(category)) return { ok: false, error: "Välj en kategori ur listan." };
  let year: number | null = null;
  if (b.year !== undefined && b.year !== null && b.year !== "") {
    const y = Number(b.year);
    if (!Number.isInteger(y) || y < 1996 || y > 2100) return { ok: false, error: "Ogiltigt år." };
    year = y;
  }
  return {
    ok: true,
    value: { dexNo: dex.value, cardName, setName, cardNumber, category, year, physicalKey: buildPhysicalKey(setName, cardNumber) },
  };
}

export function validateImage(f: { type: string; size: number }): Result<true> {
  if (!IMAGE_TYPES.includes(f.type)) return { ok: false, error: "Bara JPG, PNG eller WebP stöds." };
  if (f.size > IMAGE_MAX_BYTES) return { ok: false, error: "Bilden är för stor (max 5 MB)." };
  return { ok: true, value: true };
}

// ilike behandlar _ och % som jokertecken; användarnamn får innehålla _.
export function escapeLike(s: string): string {
  return s.replace(/[\\%_]/g, (m) => `\\${m}`);
}
