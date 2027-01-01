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
  const total = initialRows.reduce((sum, r) => sum + r.duplicates, 0);
  const [copied, setCopied] = useState<"ok" | "fail" | null>(null);

  async function copyText() {
    const text = buildDuplicatesText(
      initialRows.map((r) => ({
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
          {total} dubbletter på {initialRows.length} kort
        </p>
        <button
          onClick={copyText}
          className="focus-ring text-xs rounded-sm border border-gold text-gold px-3 py-1.5 hover:bg-gold/10"
        >
          {copied === "ok"
            ? "Kopierad! Klistra in på Facebook"
            : copied === "fail"
              ? "Kunde inte kopiera"
              : "Kopiera som text"}
        </button>
      </div>

      <div className="space-y-2">
        {initialRows.map((r) => (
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
