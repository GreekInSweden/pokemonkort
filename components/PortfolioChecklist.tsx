"use client";

import { useMemo, useState } from "react";
import { ParallelTier, Rarity, Variant } from "@/lib/types";
import { rarityAccent, rarityLabel } from "@/lib/rarity";
import { variantLabel } from "@/lib/variant";
import CardZoomImage from "@/components/CardZoomImage";
import { duplicateCount, MAX_QUANTITY } from "@/lib/duplicates";

interface VariantRow {
  id: string;
  variant: Variant;
}

interface CardRow {
  id: string;
  number: number;
  name: string;
  rarity: Rarity;
  image_url: string | null;
  card_variants: VariantRow[];
}

type Status = "have" | "want";
// "" i parallel-delen = standardkortet, ingen parallel — precis som innan
// den här funktionen fanns. En riktig parallel (Topps-sportkort) har sitt
// parallel_tiers.id där istället.
type EntryKey = string; // `${cardId}:${variant}:${parallelTierId}:${status}`
type IntentKey = string; // `${cardId}:${variant}:${parallelTierId}`

function key(cardId: string, variant: Variant, parallelTierId: string, status: Status): EntryKey {
  return `${cardId}:${variant}:${parallelTierId}:${status}`;
}

function intentKey(cardId: string, variant: Variant, parallelTierId: string): IntentKey {
  return `${cardId}:${variant}:${parallelTierId}`;
}

interface Intent {
  sellable: boolean;
  tradeable: boolean;
  // Antal exemplar man har, och hur många av dem man behåller. Det som
  // överstiger "behåller" är dubbletter -- bara de kan säljas/bytas.
  quantity: number;
  keep: number;
}

const NEW_HAVE: Intent = { sellable: false, tradeable: false, quantity: 1, keep: 1 };

export default function PortfolioChecklist({
  setName,
  cards,
  initialEntries,
  parallelTiers = [],
}: {
  setName: string;
  cards: CardRow[];
  initialEntries: {
    card_id: string;
    variant: Variant;
    status: Status;
    quantity?: number | null;
    keep_quantity?: number | null;
    sellable?: boolean;
    tradeable?: boolean;
    parallel_tier_id?: string | null;
  }[];
  // Bara satt för Topps-set som har egna definierade parallels (se
  // supabase/parallel_tiers.sql) — tom lista för Pokémon och alla andra
  // set, då visas ingen parallel-väljare alls.
  parallelTiers?: ParallelTier[];
}) {
  const [entries, setEntries] = useState<Set<EntryKey>>(
    () =>
      new Set(
        initialEntries.map((e) => key(e.card_id, e.variant, e.parallel_tier_id ?? "", e.status))
      )
  );
  const [intents, setIntents] = useState<Map<IntentKey, Intent>>(
    () =>
      new Map(
        initialEntries
          .filter((e) => e.status === "have")
          .map((e) => [
            intentKey(e.card_id, e.variant, e.parallel_tier_id ?? ""),
            {
              sellable: !!e.sellable,
              tradeable: !!e.tradeable,
              quantity: e.quantity ?? 1,
              keep: e.keep_quantity ?? 1,
            },
          ])
      )
  );
  const [pending, setPending] = useState<Set<EntryKey>>(new Set());
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  // Vilken parallel som just nu är vald per kort+variant, innan man
  // klickar Har/Vill ha — "" = standardkortet, ingen parallel.
  //
  // VIKTIGT: måste initieras från initialEntries, inte bara tom Map().
  // Annars visar rullgardinen "Standard" igen efter en omladdning även
  // för ett kort som faktiskt sparats med en specifik parallel — då
  // pekar Har/Vill ha-knapparna på fel rad (parallelTierId=""), och ett
  // klick för att "ta bort" en sådan post skapar av misstag en NY,
  // separat standard-rad istället för att ta bort den riktiga (som blir
  // osynlig och kvarstår i databasen, t.ex. fortsätter synas på Mest
  // eftertraktade trots att kortet ser avbockat ut här).
  const [selectedParallel, setSelectedParallel] = useState<Map<string, string>>(() => {
    const map = new Map<string, string>();
    for (const e of initialEntries) {
      if (!e.parallel_tier_id) continue;
      const pk = `${e.card_id}:${e.variant}`;
      // "want" vinner över "have" om kortet av någon anledning har olika
      // parallel på de två (ovanligt, men dropdownen kan bara visa en
      // åt gången) -- det är oftast "vill ha"-sidan man aktivt jobbar med.
      if (e.status === "want" || !map.has(pk)) {
        map.set(pk, e.parallel_tier_id);
      }
    }
    return map;
  });

  const filteredCards = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return cards;
    return cards.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        String(c.number).padStart(3, "0").includes(q)
    );
  }, [cards, query]);

  // Räkna bara poster på kort+variant som faktiskt finns kvar i listan.
  // Gamla rader på borttagna varianter (t.ex. Vanligt/Reverse Holo på
  // 30th Celebration) ligger kvar i member_cards tills de städas, men
  // ska inte blåsa upp siffran.
  const validPrefixes = useMemo(() => {
    const s = new Set<string>();
    for (const c of cards) for (const v of c.card_variants) s.add(`${c.id}:${v.variant}:`);
    return s;
  }, [cards]);
  const countStatus = (status: Status) =>
    Array.from(entries).filter((k) => {
      if (!k.endsWith(`:${status}`)) return false;
      const parts = k.split(":");
      return validPrefixes.has(`${parts[0]}:${parts[1]}:`);
    }).length;
  const haveCount = countStatus("have");
  const wantCount = countStatus("want");

  async function toggle(cardId: string, variant: Variant, parallelTierId: string, status: Status) {
    const k = key(cardId, variant, parallelTierId, status);
    const isActive = entries.has(k);
    setPending((p) => new Set(p).add(k));
    setError(null);

    let ok = false;
    let paywalled = false;
    try {
      const res = isActive
        ? await fetch("/api/member/portfolio", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              cardId,
              variant,
              status,
              parallelTierId: parallelTierId || null,
            }),
          })
        : await fetch("/api/member/portfolio", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              cardId,
              variant,
              status,
              parallelTierId: parallelTierId || null,
            }),
          });
      ok = res.ok;
      if (res.status === 402) paywalled = true;
    } catch {
      ok = false;
    }

    // Uppdatera bara den lokala vyn om servern faktiskt lyckades --
    // annars ser det ut som att det gick bra fast raden ligger kvar
    // (eller aldrig skapades) i databasen.
    if (ok) {
      if (isActive) {
        setEntries((e) => {
          const next = new Set(e);
          next.delete(k);
          return next;
        });
        if (status === "have") {
          setIntents((m) => {
            const next = new Map(m);
            next.delete(intentKey(cardId, variant, parallelTierId));
            return next;
          });
        }
      } else {
        setEntries((e) => {
          const next = new Set(e).add(k);
          // Server tar bort ev. "Vill ha" när man markerar Har.
          if (status === "have") next.delete(key(cardId, variant, parallelTierId, "want"));
          return next;
        });
        if (status === "have") {
          setIntents((m) =>
            new Map(m).set(intentKey(cardId, variant, parallelTierId), { ...NEW_HAVE })
          );
        }
      }
    } else if (paywalled) {
      setError("Du har använt dina 3 gratis set. Bli medlem för att fylla i fler.");
    } else {
      setError(
        isActive
          ? "Kunde inte ta bort kortet -- försök igen."
          : "Kunde inte spara kortet -- försök igen."
      );
    }

    setPending((p) => {
      const next = new Set(p);
      next.delete(k);
      return next;
    });
  }

  async function bulk(action: "have_all" | "clear_have") {
    const msg =
      action === "have_all"
        ? `Markera alla kort i ${setName} som Har? Eventuella "Vill ha" på korten tas bort. Du kan sedan klicka bort de du saknar.`
        : `Ta bort alla "Har" i ${setName}? "Vill ha" påverkas inte.`;
    if (!window.confirm(msg)) return;
    setBulkBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/member/portfolio/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cardIds: cards.map((c) => c.id), action }),
      });
      if (res.status === 402) {
        setError("Du har använt dina 3 gratis set. Bli medlem för att fylla i fler.");
        return;
      }
      if (!res.ok) throw new Error();
      if (action === "have_all") {
        setEntries((e) => {
          const next = new Set(e);
          for (const c of cards)
            for (const v of c.card_variants) {
              next.add(key(c.id, v.variant, "", "have"));
              next.delete(key(c.id, v.variant, "", "want"));
            }
          return next;
        });
        setIntents((m) => {
          const next = new Map(m);
          for (const c of cards)
            for (const v of c.card_variants) {
              const ik = intentKey(c.id, v.variant, "");
              if (!next.has(ik)) next.set(ik, { ...NEW_HAVE });
            }
          return next;
        });
      } else {
        setEntries((e) => new Set(Array.from(e).filter((k) => !(k.endsWith(":have") && k.split(":")[2] === ""))));
        setIntents((m) => {
          const next = new Map(m);
          for (const k of Array.from(next.keys())) if (k.split(":")[2] === "") next.delete(k);
          return next;
        });
      }
    } catch {
      setError("Kunde inte genomföra ändringen -- försök igen.");
    } finally {
      setBulkBusy(false);
    }
  }

  async function toggleIntent(
    cardId: string,
    variant: Variant,
    parallelTierId: string,
    field: "sellable" | "tradeable"
  ) {
    const ik = intentKey(cardId, variant, parallelTierId);
    const current = intents.get(ik) ?? { ...NEW_HAVE };
    const next = { ...current, [field]: !current[field] };
    setError(null);
    setIntents((m) => new Map(m).set(ik, next));
    try {
      const res = await fetch("/api/member/portfolio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cardId,
          variant,
          status: "have",
          parallelTierId: parallelTierId || null,
          sellable: next.sellable,
          tradeable: next.tradeable,
        }),
      });
      if (!res.ok) throw new Error();
    } catch {
      // Servern misslyckades -- backa den optimistiska ändringen så
      // knappen inte visar ett läge som aldrig sparades.
      setIntents((m) => new Map(m).set(ik, current));
      setError("Kunde inte spara ändringen -- försök igen.");
    }
  }

  // Ändrar antal / behåller. Antal hålls 1..99 och behåller 0..antal -- samma
  // regler som servern (lib/duplicates.ts). Sänks antalet under "behåller"
  // följer "behåller" med ner.
  async function setCounts(
    cardId: string,
    variant: Variant,
    parallelTierId: string,
    change: { quantity?: number; keep?: number }
  ) {
    const ik = intentKey(cardId, variant, parallelTierId);
    const current = intents.get(ik) ?? { ...NEW_HAVE };
    const quantity = Math.min(MAX_QUANTITY, Math.max(1, change.quantity ?? current.quantity));
    const keep = Math.min(quantity, Math.max(0, change.keep ?? current.keep));
    if (quantity === current.quantity && keep === current.keep) return;
    setError(null);
    setIntents((m) => new Map(m).set(ik, { ...current, quantity, keep }));
    try {
      const res = await fetch("/api/member/portfolio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cardId,
          variant,
          status: "have",
          parallelTierId: parallelTierId || null,
          quantity,
          keepQuantity: keep,
        }),
      });
      if (!res.ok) throw new Error();
    } catch {
      setIntents((m) => new Map(m).set(ik, current));
      setError("Kunde inte spara antalet -- försök igen.");
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <h2 className="font-display text-lg font-semibold text-paper">
          {setName}
        </h2>
        <p className="text-xs text-mute font-mono">
          {haveCount} har · {wantCount} vill ha
        </p>
      </div>

      <p className="text-xs text-mute mb-3">
        Har du fler än du vill behålla? Höj Antal. Det som överstiger
        Behåller är dubbletter, och bara dem kan du sälja eller byta.
        Alla dina dubbletter hittar du under{" "}
        <a href="/konto/dubbletter" className="text-gold hover:underline">
          Mina dubbletter
        </a>
        .
      </p>

      {error && <p className="text-xs text-red-400 mb-3">{error}</p>}

      {parallelTiers.length === 0 && (
        <div className="flex gap-2 mb-3 flex-wrap">
          <button
            onClick={() => bulk("have_all")}
            disabled={bulkBusy}
            className="focus-ring text-xs rounded-sm border border-gold text-gold px-3 py-1.5 hover:bg-gold/10 disabled:opacity-50"
          >
            Markera hela setet som Har
          </button>
          <button
            onClick={() => bulk("clear_have")}
            disabled={bulkBusy}
            className="focus-ring text-xs rounded-sm border border-line text-mute px-3 py-1.5 hover:text-paper disabled:opacity-50"
          >
            Rensa alla Har
          </button>
        </div>
      )}

      <input
        type="text"
        placeholder="Sök kort efter namn eller nummer…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="focus-ring w-full bg-panel border border-line rounded-sm px-3 py-2 text-paper text-sm mb-4"
      />

      <div className="space-y-2">
        {filteredCards.map((card) => (
          <div
            key={card.id}
            className={`border-l-4 ${rarityAccent[card.rarity]} border-y border-r border-line rounded-sm bg-panel p-3 flex items-center gap-3`}
          >
            <CardZoomImage
              src={card.image_url}
              alt={card.name}
              number={card.number}
              rarity={card.rarity}
              className="w-12 aspect-[3/4] rounded-sm shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="font-mono text-xs text-mute">
                #{String(card.number).padStart(3, "0")} · {rarityLabel[card.rarity]}
              </div>
              <div className="font-display text-sm font-medium text-paper truncate">
                {card.name}
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {card.card_variants.map((v) => {
                  const pk = `${card.id}:${v.variant}`;
                  const parallelTierId = selectedParallel.get(pk) ?? "";
                  const hasIt = entries.has(key(card.id, v.variant, parallelTierId, "have"));
                  const intent = intents.get(intentKey(card.id, v.variant, parallelTierId));
                  return (
                    <div
                      key={v.id}
                      className="flex items-center gap-1 border border-line rounded-sm px-2 py-1 flex-wrap"
                    >
                      <span className="text-xs text-mute mr-1">
                        {variantLabel[v.variant]}
                      </span>
                      {parallelTiers.length > 0 && (
                        <select
                          value={parallelTierId}
                          onChange={(e) =>
                            setSelectedParallel((m) => new Map(m).set(pk, e.target.value))
                          }
                          className="focus-ring text-xs bg-ink border border-line rounded-sm px-1.5 py-0.5 text-paper max-w-[10rem]"
                          title="Vilken parallel/färg gäller det här?"
                        >
                          <option value="">Standard (ingen parallel)</option>
                          {parallelTiers.map((pt) => (
                            <option key={pt.id} value={pt.id}>
                              {pt.name}
                              {pt.print_run ? ` /${pt.print_run}` : ""}
                            </option>
                          ))}
                        </select>
                      )}
                      <button
                        onClick={() => toggle(card.id, v.variant, parallelTierId, "have")}
                        disabled={pending.has(key(card.id, v.variant, parallelTierId, "have"))}
                        className={`focus-ring text-xs rounded-sm px-2 py-0.5 disabled:opacity-50 ${
                          hasIt
                            ? "bg-gold text-ink font-semibold"
                            : "border border-line text-mute hover:border-gold"
                        }`}
                      >
                        Har
                      </button>
                      {hasIt && (() => {
                        const it = intent ?? NEW_HAVE;
                        const dupes = duplicateCount(it.quantity, it.keep);
                        const noDupeHint =
                          "Du har inga dubbletter -- höj Antal eller sänk Behåller först";
                        return (
                          <>
                            <Stepper
                              label="Antal"
                              value={it.quantity}
                              min={1}
                              max={MAX_QUANTITY}
                              onChange={(n) =>
                                setCounts(card.id, v.variant, parallelTierId, { quantity: n })
                              }
                            />
                            <Stepper
                              label="Behåller"
                              value={it.keep}
                              min={0}
                              max={it.quantity}
                              onChange={(n) =>
                                setCounts(card.id, v.variant, parallelTierId, { keep: n })
                              }
                            />
                            <span
                              className={`text-xs font-mono ${dupes > 0 ? "text-gold" : "text-mute"}`}
                            >
                              {dupes} {dupes === 1 ? "dubblett" : "dubbletter"}
                            </span>
                            <button
                              onClick={() =>
                                toggleIntent(card.id, v.variant, parallelTierId, "sellable")
                              }
                              disabled={dupes === 0}
                              className={`focus-ring text-xs rounded-sm px-2 py-0.5 disabled:opacity-40 disabled:cursor-not-allowed ${
                                it.sellable && dupes > 0
                                  ? "bg-emerald-500/20 text-emerald-400 font-semibold border border-emerald-500/50"
                                  : "border border-line text-mute hover:border-emerald-500/50"
                              }`}
                              title={dupes === 0 ? noDupeHint : "Öppen för att sälja dina dubbletter"}
                            >
                              Sälja
                            </button>
                            <button
                              onClick={() =>
                                toggleIntent(card.id, v.variant, parallelTierId, "tradeable")
                              }
                              disabled={dupes === 0}
                              className={`focus-ring text-xs rounded-sm px-2 py-0.5 disabled:opacity-40 disabled:cursor-not-allowed ${
                                it.tradeable && dupes > 0
                                  ? "bg-sky-500/20 text-sky-400 font-semibold border border-sky-500/50"
                                  : "border border-line text-mute hover:border-sky-500/50"
                              }`}
                              title={dupes === 0 ? noDupeHint : "Öppen för att byta bort dina dubbletter"}
                            >
                              Byta
                            </button>
                          </>
                        );
                      })()}
                      <button
                        onClick={() => toggle(card.id, v.variant, parallelTierId, "want")}
                        disabled={
                          pending.has(key(card.id, v.variant, parallelTierId, "want")) ||
                          (hasIt && !entries.has(key(card.id, v.variant, parallelTierId, "want")))
                        }
                        title={
                          hasIt && !entries.has(key(card.id, v.variant, parallelTierId, "want"))
                            ? "Du har redan kortet -- klicka bort Har först om du vill ha det igen"
                            : undefined
                        }
                        className={`focus-ring text-xs rounded-sm px-2 py-0.5 disabled:opacity-40 disabled:cursor-not-allowed ${
                          entries.has(key(card.id, v.variant, parallelTierId, "want"))
                            ? "bg-gold/20 text-gold font-semibold border border-gold"
                            : "border border-line text-mute hover:border-gold"
                        }`}
                      >
                        ★ Vill ha
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Stepper({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (n: number) => void;
}) {
  return (
    <span className="inline-flex items-center gap-1 text-xs text-mute">
      {label}
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        disabled={value <= min}
        aria-label={`Minska ${label.toLowerCase()}`}
        className="focus-ring w-5 h-5 leading-none rounded-sm border border-line hover:border-gold disabled:opacity-30"
      >
        −
      </button>
      <span className="w-5 text-center font-mono text-paper">{value}</span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label={`Öka ${label.toLowerCase()}`}
        className="focus-ring w-5 h-5 leading-none rounded-sm border border-line hover:border-gold disabled:opacity-30"
      >
        +
      </button>
    </span>
  );
}
