import { getPokedexProfile, getSpeciesOverview, OWNER_USERNAME } from "@/lib/pokedex";
import SpeciesGrid from "@/components/pokedex/SpeciesGrid";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pokédex – Full Art" };

export default async function PokedexPage() {
  const profile = await getPokedexProfile(OWNER_USERNAME);
  if (!profile) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-12">
        <h1 className="font-display text-2xl text-paper">Pokédex</h1>
        <p className="text-mute mt-2">Pokédexen är inte uppsatt än.</p>
      </main>
    );
  }
  const species = await getSpeciesOverview(profile.id);
  const picked = species.filter((s) => s.pickedCardId).length;
  const owned = species.filter((s) => s.owned).length;
  const empty = species.filter((s) => s.cardCount === 0).length;

  return (
    <main className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="font-display text-3xl font-bold text-paper">{profile.title}</h1>
      <p className="text-mute mt-1 max-w-2xl">
        {profile.ownerUsername} bygger en Pokédex med Full Art och bättre, helst IR och SIR – ett kort per art.
        Klicka på en art för att se vilka kort som finns.
      </p>
      <div className="grid grid-cols-3 gap-2 max-w-xl my-5">
        {[
          ["Äger", `${owned} / ${species.length}`],
          ["Valda", String(picked)],
          ["Inga kort ännu", String(empty)],
        ].map(([label, val]) => (
          <div key={label} className="border border-line rounded-sm bg-panel p-3">
            <div className="font-mono text-gold text-lg">{val}</div>
            <div className="text-xs text-mute">{label}</div>
          </div>
        ))}
      </div>
      <SpeciesGrid species={species} />
    </main>
  );
}
