// Bygger en färdig text av medlemmens dubbletter att klistra in på
// Facebook/Messenger. Grupperat per set, sorterat på kortnummer.

export interface DupTextRow {
  setName: string;
  number: number;
  name: string;
  variantLabel: string;
  parallelName: string | null;
  duplicates: number;
}

export function buildDuplicatesText(rows: DupTextRow[], siteUrl?: string): string {
  const sets = new Map<string, DupTextRow[]>();
  for (const r of [...rows].sort(
    (a, b) => a.setName.localeCompare(b.setName, "sv") || a.number - b.number
  )) {
    const list = sets.get(r.setName);
    if (list) list.push(r);
    else sets.set(r.setName, [r]);
  }

  const total = rows.reduce((s, r) => s + r.duplicates, 0);
  const lines: string[] = [`Mina dubbletter – byte/försäljning (${total} st)`, ""];
  for (const [setName, list] of sets) {
    lines.push(setName);
    for (const r of list) {
      const extra = [r.variantLabel, r.parallelName].filter(Boolean).join(", ");
      lines.push(
        `#${String(r.number).padStart(3, "0")} ${r.name} (${extra}) x${r.duplicates}`
      );
    }
    lines.push("");
  }
  if (siteUrl) lines.push(`Hör av dig eller se hela min lista: ${siteUrl}`);
  return lines.join("\n").trimEnd();
}
