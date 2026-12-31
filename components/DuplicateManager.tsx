"use client";

import { useState } from "react";
import { Variant } from "@/lib/types";
import { variantLabel } from "@/lib/variant";

export interface DuplicateRow {
  id: string;
  setName: string;
  number: number;
  name: string;
  imageUrl: string | null;
  variant: Variant;
  parallelName: string | null;
  duplicates: number;
  sellable: boolean;
  tradeable: boolean;
}

type Field = "sellable" | "tradeable";

export default function DuplicateManager({ initialRows }: { initialRows: DuplicateRow[] }) {
  const [rows, setRows] = useState(initialRows);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const total = rows.reduce((sum, r) => sum + r.duplicates, 0);
  const sellCount = rows.filter((r) => r.sellable).length;
  const tradeCount = rows.filter((r) => r.tradeable).length;

  async function bulk(field: Field, value: boolean) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/member/portfolio/duplicates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ field, value }),
      });
      if (!res.ok) throw new Error();
      setRows((rs) => rs.map((r) => ({ ...r, [field]: value })));
    } catch {
      setError("Kunde inte spara ändringen -- försök igen.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleOne(row: DuplicateRow, field: Field) {
    const next = !row[field];
    setError(null);
    setRows((rs) => rs.map((r) => (r.id === row.id ? { ...r, [field]: next } : r)));
    try {
      const res = await fetch("/api/member/portfolio/duplicates/one", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: row.id, field, value: next }),
      });
      if (!res.ok) throw new Error();
    } catch {
      setRows((rs) => rs.map((r) => (r.id === row.id ? { ...r, [field]: !next } : r)));
      setError("Kunde inte spara ändringen -- försök igen.");
    }
  }

  if (rows.length === 0) {
    return (
      <div className="border border-line rounded-sm bg-panel p-6 text-sm text-mute">
        Du har inga dubbletter än. Har du fler exemplar av ett kort? Höj{" "}
        <span className="text-paper">Antal</span> på kortet i{" "}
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
          {total} dubbletter på {rows.length} kort · {sellCount} till salu · {tradeCount} för byte
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => bulk("tradeable", true)}
            disabled={busy}
            className="focus-ring text-xs rounded-sm border border-sky-500/50 text-sky-400 px-3 py-1.5 hover:bg-sky-500/10 disabled:opacity-50"
          >
            Alla för byte
          </button>
          <button
            onClick={() => bulk("sellable", true)}
            disabled={busy}
            className="focus-ring text-xs rounded-sm border border-emerald-500/50 text-emerald-400 px-3 py-1.5 hover:bg-emerald-500/10 disabled:opacity-50"
          >
            Alla till salu
          </button>
          <button
            onClick={async () => {
              await bulk("tradeable", false);
              await bulk("sellable", false);
            }}
            disabled={busy}
            className="focus-ring text-xs rounded-sm border border-line text-mute px-3 py-1.5 hover:text-paper disabled:opacity-50"
          >
            Ta bort alla markeringar
          </button>
        </div>
      </div>

      {error && <p className="text-xs text-red-400 mb-3">{error}</p>}

      <div className="space-y-2">
        {rows.map((r) => (
          <div
            key={r.id}
            className="border border-line rounded-sm bg-panel p-3 flex items-center gap-3 flex-wrap"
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
                {r.parallelName ? ` · ${r.parallelName}` : ""} ·{" "}
                <span className="text-gold">
                  {r.duplicates} {r.duplicates === 1 ? "dubblett" : "dubbletter"}
                </span>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => toggleOne(r, "sellable")}
                className={`focus-ring text-xs rounded-sm px-3 py-1 ${
                  r.sellable
                    ? "bg-emerald-500/20 text-emerald-400 font-semibold border border-emerald-500/50"
                    : "border border-line text-mute hover:border-emerald-500/50"
                }`}
              >
                Sälja
              </button>
              <button
                onClick={() => toggleOne(r, "tradeable")}
                className={`focus-ring text-xs rounded-sm px-3 py-1 ${
                  r.tradeable
                    ? "bg-sky-500/20 text-sky-400 font-semibold border border-sky-500/50"
                    : "border border-line text-mute hover:border-sky-500/50"
                }`}
              >
                Byta
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
