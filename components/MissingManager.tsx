"use client";

import { useState } from "react";
import { Variant } from "@/lib/types";
import { variantLabel } from "@/lib/variant";
import { buildMissingText } from "@/lib/missingText";

export interface MissingRow {
  id: string;
  number: number;
  name: string;
  imageUrl: string | null;
  variantCount: number;
  missing: { variant: Variant; wanted: boolean }[];
}

const VARIANTS: Variant[] = ["normal", "holo", "reverse_holo"];

// Skrivskyddad lista över utgåvor som saknas i ett set. Filter: utgåva
// (Vanligt/Holo/Reverse Holo) och "bara det jag önskar". Texten som kopieras
// följer samma filter.
export default function MissingManager({
  setName,
  setSlug,
  totalVariants,
  rows,
}: {
  setName: string;
  setSlug: string;
  totalVariants: number;
  rows: MissingRow[];
}) {
  const [copied, setCopied] = useState<"ok" | "fail" | null>(null);
  // Valda utgåvor (tomt = alla).
  const [variants, setVariants] = useState<Set<Variant>>(new Set());
  const [onlyWanted, setOnlyWanted] = useState(false);

  const present = VARIANTS.filter((v) => rows.some((r) => r.missing.some((m) => m.variant === v)));

  // Tillämpa filtren: behåll bara de utgåvor som passar, och kort som då blir tomma försvinner.
  const shown = rows
    .map((r) => ({
      ...r,
      missing: r.missing.filter(
        (m) => (variants.size === 0 || variants.has(m.variant)) && (!onlyWanted || m.wanted)
      ),
    }))
    .filter((r) => r.missing.length > 0);
  const shownVariants = shown.reduce((s, r) => s + r.missing.length, 0);
  const haveVariants = totalVariants - rows.reduce((s, r) => s + r.missing.length, 0);

  function toggleVariant(v: Variant) {
    setVariants((prev) => {
      const next = new Set(prev);
      if (next.has(v)) next.delete(v);
      else next.add(v);
      return next;
    });
  }

  async function copyText() {
    const text = buildMissingText(
      setName,
      shown.map((r) => ({
        number: r.number,
        name: r.name,
        // Kort med bara en utgåva (Vanligt) behöver ingen parentes.
        variantLabels:
          r.variantCount === 1 && r.missing[0].variant === "normal"
            ? []
            : r.missing.map((m) => variantLabel[m.variant]),
      })),
      window.location.origin
    );
    try {
      await navigator.clipboard.writeText(text);
      setCopied("ok");
    } catch {
      setCopied("fail");
    }
    setTimeout(() => setCopied(null), 3000);
  }

  if (rows.length === 0) {
    return (
      <div className="border border-line rounded-sm bg-panel p-6 text-sm text-mute">
        {totalVariants === 0
          ? "Det här setet har inga kort inlagda än."
          : `Du har alla utgåvor i ${setName}. Grattis!`}
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
        <p className="text-xs text-mute font-mono">
          {setName}: du har {haveVariants} av {totalVariants} utgåvor · visar {shownVariants} på{" "}
          {shown.length} kort
        </p>
        <button
          onClick={copyText}
          disabled={shown.length === 0}
          className="focus-ring text-xs rounded-sm border border-gold text-gold px-3 py-1.5 hover:bg-gold/10 disabled:opacity-40"
        >
          {copied === "ok"
            ? "Kopierad! Klistra in på Facebook"
            : copied === "fail"
              ? "Kunde inte kopiera"
              : "Kopiera som text"}
        </button>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="text-xs text-mute">Visa:</span>
        {present.length > 1 &&
          present.map((v) => (
            <button
              key={v}
              onClick={() => toggleVariant(v)}
              aria-pressed={variants.has(v)}
              className={`focus-ring text-xs rounded-sm px-2.5 py-1 border ${
                variants.has(v)
                  ? "bg-gold text-ink font-semibold border-gold"
                  : "border-line text-mute hover:border-gold"
              }`}
            >
              {variantLabel[v]}
            </button>
          ))}
        <button
          onClick={() => setOnlyWanted((x) => !x)}
          aria-pressed={onlyWanted}
          className={`focus-ring text-xs rounded-sm px-2.5 py-1 border ${
            onlyWanted
              ? "bg-gold text-ink font-semibold border-gold"
              : "border-line text-mute hover:border-gold"
          }`}
        >
          ★ Bara det jag önskar
        </button>
      </div>

      {shown.length === 0 ? (
        <div className="border border-line rounded-sm bg-panel p-6 text-sm text-mute">
          Inget matchar filtret.
        </div>
      ) : (
        <div className="space-y-2">
          {shown.map((r) => (
            <div
              key={r.id}
              className="border border-line rounded-sm bg-panel p-3 flex items-center gap-3"
            >
              {r.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={r.imageUrl}
                  alt={r.name}
                  className="w-10 aspect-[3/4] object-cover rounded-sm shrink-0"
                  loading="lazy"
                />
              ) : (
                <div className="w-10 aspect-[3/4] rounded-sm bg-ink shrink-0" />
              )}
              <div className="min-w-0 flex-1">
                <div className="font-mono text-xs text-mute truncate">
                  #{String(r.number).padStart(3, "0")}
                </div>
                <div className="font-display text-sm font-medium text-paper truncate">
                  {r.name}
                </div>
                <div className="text-xs text-mute">
                  {r.missing.map((m) => (
                    <span key={m.variant} className="mr-2">
                      {variantLabel[m.variant]}
                      {m.wanted ? <span className="text-gold"> ★</span> : null}
                    </span>
                  ))}
                </div>
              </div>
              <a
                href={`/konto/portfolj?set=${setSlug}`}
                className="text-xs text-mute hover:text-gold hover:underline shrink-0"
              >
                Öppna set
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
