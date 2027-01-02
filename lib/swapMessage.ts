// Bygger den förifyllda texten i byte-/köpmeddelanden. Korten står i en
// kolumn, grupperade per set och utgåva:
//   Vanligt  (Holo-kort hamnar här med "(HOLO)" efter namnet)
//   Reverse Holo
// Meddelanden får vara högst 2000 tecken (app/api/member/messages), så
// långa listor kortas med "+ N till".

export interface MsgItem {
  cardNumber: number;
  cardName: string;
  setName: string;
  variant: "normal" | "holo" | "reverse_holo";
  parallelTierName: string | null;
}

function section(i: MsgItem): string {
  if (i.parallelTierName) return i.parallelTierName;
  return i.variant === "reverse_holo" ? "Reverse Holo" : "Vanligt";
}

function line(i: MsgItem): string {
  const num = `#${String(i.cardNumber).padStart(3, "0")}`;
  const holo = !i.parallelTierName && i.variant === "holo" ? " (HOLO)" : "";
  return `• ${num} ${i.cardName}${holo}`;
}

export function formatCardColumn(items: MsgItem[], maxChars = 1200): string {
  // set -> sektion -> rader
  const bySet = new Map<string, Map<string, MsgItem[]>>();
  for (const i of [...items].sort((a, b) => a.cardNumber - b.cardNumber)) {
    let secs = bySet.get(i.setName);
    if (!secs) bySet.set(i.setName, (secs = new Map()));
    const key = section(i);
    const list = secs.get(key);
    if (list) list.push(i);
    else secs.set(key, [i]);
  }
  const multiSet = bySet.size > 1;
  const sectionRank = (k: string) => (k === "Vanligt" ? 0 : k === "Reverse Holo" ? 1 : 2);

  const out: string[] = [];
  let used = 0;
  let shown = 0;
  outer: for (const [setName, secs] of Array.from(bySet.entries()).sort((a, b) =>
    a[0].localeCompare(b[0], "sv")
  )) {
    if (multiSet) out.push(setName);
    const keys = Array.from(secs.keys()).sort(
      (a, b) => sectionRank(a) - sectionRank(b) || a.localeCompare(b, "sv")
    );
    for (const k of keys) {
      out.push(k.toUpperCase());
      for (const i of secs.get(k)!) {
        const l = line(i);
        if (used + l.length + 1 > maxChars) break outer;
        out.push(l);
        used += l.length + 1;
        shown++;
      }
      out.push("");
    }
  }
  while (out.length && out[out.length - 1] === "") out.pop();
  if (shown < items.length) out.push("", `… + ${items.length - shown} till`);
  return out.join("\n");
}

export function buildBundleMessage(youGet: MsgItem[]): string {
  return (
    "Hej! Jag ser att du har dessa kort i Kortmarknad – jag söker flera av dem:\n\n" +
    formatCardColumn(youGet, 1500) +
    "\n\nKan vi göra en affär på alla?"
  );
}

export function buildSwapMessage(youGet: MsgItem[], youGive: MsgItem[]): string {
  return (
    "Hej! Vi har en perfekt matchning i Kortmarknad.\n\nJag är intresserad av:\n" +
    formatCardColumn(youGet, 800) +
    "\n\nDu söker dessa som jag har:\n" +
    formatCardColumn(youGive, 800) +
    "\n\nVill du byta?"
  );
}
