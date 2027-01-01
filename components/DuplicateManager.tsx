"use client";

import { useState } from "react";
import { Variant } from "@/lib/types";
import { variantLabel } from "@/lib/variant";
import { buildDuplicatesText } from "@/lib/duplicatesText";

export interface DuplicateRow {
  id: string;
  setName: string;
  setSlug: string;
  number: number;
  name: string;
  imageUrl: string | null;
  variant: Variant;
  parallelName: string | null;
  duplicates: number;
  sellable: boolean;
  tradeable: boolean;
}

// Skrivskyddad översikt över medlemmens dubbletter. Antalet ändras under
// kortet i Min portfölj -- där anger man dubbletter och de erbjuds då
// automatiskt för byte och försäljning.
export default function DuplicateManager({ initialRows }: { initialRows: DuplicateRow[] }) {
  const [copied, setCopied] = useState<"ok" | "fail" | null>(null);
  // Valda set (tomt = alla). Styr både listan och den kopierade texten.
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const setCounts = new Map<string, number>();
  for (const r of initialRows) {
    setCounts.set(r.setName, (setCounts.get(r.setName) ?? 0) + r.duplicates);
  }
  const setNames = Array.from(setCounts.keys()).sort((a, b) => a.localeCompare(b, "sv"));
  const rows =
    selected.size === 0 ? initialRows : initialRows.filter((r) => selected.has(r.setName));
  const total = rows.reduce((sum, r) => sum + r.duplicates, 0);

  function toggleSet(name: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  }

  async function copyText() {
    const text = buildDuplicatesText(
      rows.map((r) => ({
        setName: r.setName,
        number: r.number,
        name: r.name,
        variantLabel: variantLabel[r.variant],
        parallelName: r.parallelName,
        duplicates: r.duplicates,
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

  if (initialRows.length === 0) {
    return (
      <div className="border border-line rounded-sm bg-panel p-6 text-sm text-mute">
        Du har inga dubbletter än. Har du fler exemplar av ett kort? Ange antalet under{" "}
        <span className="text-paper">Dubbletter</span> på kortet i{" "}
        <a href="/konto/portfolj" className="text-gold hover:underline">
          Min portfölj
        </a>
        , så dyker det upp här.
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
        <p className="text-xs text-mute font-mono">
          {total} dubbletter på {rows.length} kort
        </p>
        <button
          onClick={copyText}
          className="focus-ring text-xs rounded-sm border border-gold text-gold px-3 py-1.5 hover:bg-gold/10"
        >
          {copied === "ok"
            ? "Kopierad! Klistra in på Facebook"
            : copied === "fail"
              ? "Kunde inte kopiera"
              : selected.size === 0
                ? "Kopiera som text"
                : `Kopiera ${selected.size} ${selected.size === 1 ? "set" : "set"} som text`}
        </button>
      </div>

      {setNames.length > 1 && (
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs text-mute">Välj set att kopiera/visa:</span>
            {selected.size > 0 && (
              <button
                onClick={() => setSelected(new Set())}
                className="focus-ring text-xs text-gold hover:underline"
              >
                Visa alla
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {setNames.map((name) => (
              <button
                key={name}
                onClick={() => toggleSet(name)}
                aria-pressed={selected.has(name)}
                className={`focus-ring text-xs rounded-sm px-2.5 py-1 border ${
                  selected.has(name)
                    ? "bg-gold text-ink font-semibold border-gold"
                    : "border-line text-mute hover:border-gold"
                }`}
              >
                {name} ({setCounts.get(name)})
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-2">
        {rows.map((r) => (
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
                {r.setName} · #{String(r.number).padStart(3, "0")}
              </div>
              <div className="font-display text-sm font-medium text-paper truncate">{r.name}</div>
              <div className="text-xs text-mute">
                {variantLabel[r.variant]}
                {r.parallelName ? ` · ${r.parallelName}` : ""}
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-sm text-gold">
                {r.duplicates} {r.duplicates === 1 ? "dubblett" : "dubbletter"}
              </div>
              {r.setSlug && (
                <a
                  href={`/konto/portfolj?set=${r.setSlug}`}
                  className="text-xs text-mute hover:text-gold hover:underline"
                >
                  Ändra
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
