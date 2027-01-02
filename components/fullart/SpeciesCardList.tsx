"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { PokedexCard, PokedexPick } from "@/lib/fullart";
import { categoryGroup, GROUP_ORDER, type CategoryGroup } from "@/lib/fullartCategories";
import { callApi } from "./api";
import OwnerControls from "./OwnerControls";

export default function SpeciesCardList({
  dexNo,
  cards,
  pick,
  isOwner,
}: {
  dexNo: number;
  cards: PokedexCard[];
  pick: PokedexPick | null;
  isOwner: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Kort vars bild visas förstorad.
  const [zoom, setZoom] = useState<{ url: string; title: string } | null>(null);

  const grouped = useMemo(() => {
    const g = new Map<CategoryGroup, PokedexCard[]>();
    for (const c of cards) {
      const k = categoryGroup(c.category);
      g.set(k, [...(g.get(k) ?? []), c]);
    }
    return g;
  }, [cards]);

  const pickedCard = cards.find((c) => c.id === pick?.cardId) ?? null;
  const firstWithCards = GROUP_ORDER.find((k) => (grouped.get(k)?.length ?? 0) > 0) ?? "IR";
  const [tab, setTab] = useState<CategoryGroup>(pickedCard ? categoryGroup(pickedCard.category) : firstWithCards);
  const list = grouped.get(tab) ?? [];

  async function choose(cardId: string, confirm = false) {
    setBusy(true);
    setError(null);
    const r = await callApi("pick", "POST", { dexNo, cardId, confirm });
    if (!r.ok && r.needsConfirm && window.confirm(r.error ?? "Byta kort?")) {
      await choose(cardId, true);
      return;
    }
    setBusy(false);
    if (!r.ok && !r.needsConfirm) setError(r.error ?? "Något gick fel.");
    else router.refresh();
  }

  return (
    <div>
      {pickedCard && (
        <section className="border border-gold rounded-sm bg-panel p-4 mb-5">
          <div className="text-xs text-gold font-mono mb-1">{pick?.owned ? "ÄGER" : "VALT KORT"}</div>
          <div className="font-display text-paper">{pickedCard.cardName}</div>
          <div className="text-sm text-mute">{pickedCard.setName} · {pickedCard.cardNumber} · {pickedCard.category}</div>
          {pick?.note && <p className="text-sm text-paper mt-2">”{pick.note}”</p>}
          {(pick?.ownedImageUrl || pickedCard.imageUrl) && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={(pick?.ownedImageUrl || pickedCard.imageUrl) as string}
              alt={pickedCard.cardName}
              className="mt-3 max-h-80 rounded-sm border border-line cursor-zoom-in"
              onClick={() =>
                setZoom({
                  url: (pick?.ownedImageUrl || pickedCard.imageUrl) as string,
                  title: pickedCard.cardName,
                })
              }
            />
          )}
          {isOwner && <OwnerControls dexNo={dexNo} pick={pick} />}
        </section>
      )}

      <div className="flex flex-wrap gap-2 mb-3">
        {GROUP_ORDER.map((k) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`focus-ring px-3 py-1 rounded-sm text-sm border ${
              tab === k ? "border-gold text-gold bg-panelLight" : "border-line text-mute hover:text-paper"
            }`}
          >
            {k} ({grouped.get(k)?.length ?? 0})
          </button>
        ))}
      </div>

      {cards.length === 0 && <p className="text-mute text-sm py-4">Inga kort ännu för den här arten.</p>}
      {cards.length > 0 && list.length === 0 && <p className="text-mute text-sm py-4">Inga kort i den här gruppen.</p>}

      <div className="space-y-2">
        {list.map((c) => {
          const isPicked = c.id === pick?.cardId;
          return (
            <div key={c.id} className={`border ${isPicked ? "border-gold" : "border-line"} rounded-sm bg-panel p-3 flex items-center gap-3`}>
              {c.imageUrl ? (
                <button
                  type="button"
                  onClick={() => setZoom({ url: c.imageUrl as string, title: `${c.cardName} · ${c.setName} ${c.cardNumber}` })}
                  className="focus-ring shrink-0 cursor-zoom-in"
                  aria-label={`Visa ${c.cardName} större`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.imageUrl} alt={c.cardName} loading="lazy" className="w-16 aspect-[3/4] object-cover rounded-sm border border-line" />
                </button>
              ) : (
                <div className="w-16 aspect-[3/4] rounded-sm bg-ink border border-line shrink-0 flex items-center justify-center text-[10px] text-mute text-center px-1">
                  Bild saknas
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="font-display text-sm text-paper truncate">{c.cardName}</div>
                <div className="text-xs text-mute">
                  {c.setName} · {c.cardNumber} · {c.category}{c.year ? ` · ${c.year}` : ""}
                </div>
              </div>
              <div className="font-mono text-sm text-gold shrink-0">{c.priceSek ? `ca ${c.priceSek} kr` : "–"}</div>
              {isOwner && (
                <button
                  disabled={busy || isPicked}
                  onClick={() => choose(c.id)}
                  className="focus-ring text-sm px-3 py-1 rounded-sm border border-line text-paper hover:border-gold disabled:opacity-50"
                >
                  {isPicked ? "Valt" : pick ? "Byt till" : "Välj"}
                </button>
              )}
            </div>
          );
        })}
      </div>
      {error && <p className="text-sm text-red-400 mt-3">{error}</p>}
      {zoom && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex flex-col items-center justify-center p-4"
          onClick={() => setZoom(null)}
          role="dialog"
          aria-label={zoom.title}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={zoom.url} alt={zoom.title} className="max-h-[85vh] max-w-full rounded-md" />
          <div className="text-sm text-paper mt-3">{zoom.title} · klicka för att stänga</div>
        </div>
      )}
      {isOwner && <OwnerControls dexNo={dexNo} pick={null} addCardOnly />}
    </div>
  );
}
