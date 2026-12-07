"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { SpeciesOverview } from "@/lib/fullart";

type Filter = "alla" | "valda" | "agda" | "saknas";

const GENS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export default function SpeciesGrid({ species }: { species: SpeciesOverview[] }) {
  const [gen, setGen] = useState<number | null>(null);
  const [filter, setFilter] = useState<Filter>("alla");
  const [q, setQ] = useState("");

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return species.filter((s) => {
      if (gen !== null && s.gen !== gen) return false;
      if (needle && !s.name.toLowerCase().includes(needle) && String(s.dexNo) !== needle) return false;
      if (filter === "valda") return s.pickedCardId !== null && !s.owned;
      if (filter === "agda") return s.owned;
      if (filter === "saknas") return s.pickedCardId === null;
      return true;
    });
  }, [species, gen, filter, q]);

  const chip = (active: boolean) =>
    `focus-ring px-3 py-1 rounded-sm text-sm border ${
      active ? "border-gold text-gold bg-panelLight" : "border-line text-mute hover:text-paper"
    }`;

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-3">
        <button className={chip(gen === null)} onClick={() => setGen(null)}>Alla gen</button>
        {GENS.map((g) => (
          <button key={g} className={chip(gen === g)} onClick={() => setGen(g)}>Gen {g}</button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 mb-4 items-center">
        {(["alla", "valda", "agda", "saknas"] as Filter[]).map((f) => (
          <button key={f} className={chip(filter === f)} onClick={() => setFilter(f)}>
            {{ alla: "Alla", valda: "Valda", agda: "Äger", saknas: "Ej valda" }[f]}
          </button>
        ))}
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Sök art eller nummer"
          className="focus-ring ml-auto bg-panel border border-line rounded-sm px-3 py-1 text-sm text-paper w-48"
        />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
        {shown.map((s) => {
          const status = s.owned ? "Äger" : s.pickedCardId ? "Vald" : s.cardCount === 0 ? "Inga kort ännu" : `${s.cardCount} kort`;
          const border = s.owned ? "border-gold" : s.pickedCardId ? "border-goldDim" : "border-line";
          return (
            <Link
              key={s.dexNo}
              href={`/fullart-pokedex/${s.dexNo}`}
              className={`focus-ring border ${border} rounded-sm bg-panel p-3 hover:bg-panelLight ${s.cardCount === 0 && !s.pickedCardId ? "opacity-60" : ""}`}
            >
              <div className="font-mono text-xs text-mute">#{String(s.dexNo).padStart(4, "0")}</div>
              <div className="font-display text-sm text-paper truncate">{s.name}</div>
              <div className={`text-xs mt-1 ${s.owned ? "text-gold" : "text-mute"}`}>{status}</div>
            </Link>
          );
        })}
      </div>
      {shown.length === 0 && <p className="text-mute text-sm mt-4">Inga arter matchar filtret.</p>}
    </div>
  );
}
