// Bygger en färdig text av korten medlemmen saknar i ett set, att klistra in
// på Facebook/Messenger ("jag letar efter ..."). Sorterat på kortnummer.

export interface MissingTextRow {
  number: number;
  name: string;
  // Etiketter för utgåvorna som saknas, t.ex. ["Vanligt", "Reverse Holo"].
  // Tom lista = skriv inget inom parentes.
  variantLabels: string[];
}

export function buildMissingText(
  setName: string,
  rows: MissingTextRow[],
  siteUrl?: string
): string {
  const sorted = [...rows].sort((a, b) => a.number - b.number);
  const lines: string[] = [`Jag saknar i ${setName} (${sorted.length} kort)`, ""];
  for (const r of sorted) {
    const extra = r.variantLabels.length > 0 ? ` (${r.variantLabels.join(", ")})` : "";
    lines.push(`#${String(r.number).padStart(3, "0")} ${r.name}${extra}`);
  }
  if (siteUrl) {
    lines.push("");
    lines.push(`Har du något av dem? Hör av dig eller se min lista: ${siteUrl}`);
  }
  return lines.join("\n");
}
