import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentMember } from "@/lib/currentMember";
import { getPokedexProfile, getSpeciesDetail, OWNER_USERNAME } from "@/lib/fullart";
import SpeciesCardList from "@/components/fullart/SpeciesCardList";

export const dynamic = "force-dynamic";

export default async function SpeciesPage({ params }: { params: { dexnr: string } }) {
  const dexNo = Number(params.dexnr);
  if (!Number.isInteger(dexNo) || dexNo < 1 || dexNo > 1025) notFound();

  const profile = await getPokedexProfile(OWNER_USERNAME);
  if (!profile) notFound();
  const { species, cards, pick } = await getSpeciesDetail(profile.id, dexNo);
  if (!species) notFound();

  const member = await getCurrentMember();
  const isOwner = !!member && member.id === profile.memberId;

  return (
    <main className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between text-sm mb-4">
        <Link href="/fullart-pokedex" className="focus-ring text-mute hover:text-gold">← Hela Pokédexen</Link>
        <div className="flex gap-4">
          {dexNo > 1 && <Link href={`/fullart-pokedex/${dexNo - 1}`} className="focus-ring text-mute hover:text-gold">← #{dexNo - 1}</Link>}
          {dexNo < 1025 && <Link href={`/fullart-pokedex/${dexNo + 1}`} className="focus-ring text-mute hover:text-gold">#{dexNo + 1} →</Link>}
        </div>
      </div>
      <div className="font-mono text-xs text-mute">#{String(dexNo).padStart(4, "0")} · Gen {species.gen ?? "?"}</div>
      <h1 className="font-display text-3xl font-bold text-paper mb-4">{species.name}</h1>
      <SpeciesCardList dexNo={dexNo} cards={cards} pick={pick} isOwner={isOwner} />
    </main>
  );
}
