// Dubbletter: ett kort man har kan finnas i flera exemplar (quantity) och
// man kan välja hur många man behåller (keep_quantity). Det som överstiger
// det man behåller är dubbletter -- det är bara dem som kan säljas/bytas
// och räknas i matchningar.

export const MAX_QUANTITY = 99;

export function duplicateCount(quantity: number, keepQuantity: number): number {
  const q = Number.isFinite(quantity) ? Math.floor(quantity) : 1;
  const k = Number.isFinite(keepQuantity) ? Math.floor(keepQuantity) : 1;
  return Math.max(0, q - Math.max(0, k));
}

export function hasDuplicates(row: { quantity?: number | null; keep_quantity?: number | null }): boolean {
  return duplicateCount(row.quantity ?? 1, row.keep_quantity ?? 1) > 0;
}

function toInt(v: unknown): number | null {
  if (typeof v !== "number" || !Number.isFinite(v)) return null;
  return Math.floor(v);
}

// Slår ihop det klienten skickar med det som redan finns sparat. Saknas ett
// fält behålls det gamla -- så att ett klick på Sälja/Byta aldrig nollställer
// antalet. Antal hålls mellan 1 och 99, "behåller" mellan 0 och antalet.
export function resolveCounts(
  input: { quantity?: unknown; keepQuantity?: unknown },
  existing?: { quantity: number; keep_quantity: number } | null
): { quantity: number; keepQuantity: number } {
  const baseQuantity = existing?.quantity ?? 1;
  const baseKeep = existing?.keep_quantity ?? 1;

  const qIn = toInt(input.quantity);
  const kIn = toInt(input.keepQuantity);

  let quantity = qIn ?? baseQuantity;
  quantity = Math.min(MAX_QUANTITY, Math.max(1, quantity));

  let keep = kIn ?? baseKeep;
  keep = Math.min(quantity, Math.max(0, keep));

  return { quantity, keepQuantity: keep };
}
