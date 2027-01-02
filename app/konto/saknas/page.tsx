import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentMember } from "@/lib/currentMember";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { fetchAllRows } from "@/lib/fetchAllRows";
import { Variant } from "@/lib/types";
import MissingManager, { MissingRow } from "@/components/MissingManager";

export const dynamic = "force-dynamic";

interface SetOption {
  id: string;
  slug: string;
  name: string;
}

// "Mina saknade kort": för ett valt set, alla utgåvor (Vanligt/Holo/Reverse
// Holo) som medlemmen inte har i sin portfölj. Bara Pokémon-set -- sportkort
// har parallels och räknas inte som "saknas" på samma sätt.
export default async function MissingPage({
  searchParams,
}: {
  searchParams: { set?: string };
}) {
  const member = await getCurrentMember();
  if (!member) {
    redirect("/konto/logga-in?next=/konto/saknas");
  }

  const { data: setsData } = await supabaseAdmin
    .from("sets")
    .select("id, slug, name")
    .eq("product_line", "pokemon")
    .order("name");
  const sets = (setsData as SetOption[]) ?? [];

  // Vilka set har medlemmen börjat på (minst ett kort de har)? De visas som
  // snabbval; övriga set väljs i listan.
  const { data: owned } = await fetchAllRows<any>((from, to) =>
    supabaseAdmin
      .from("member_cards")
      .select("id, cards(set_id)")
      .eq("member_id", member.id)
      .eq("status", "have")
      .order("id")
      .range(from, to)
  );
  const haveCount = new Map<string, number>();
  for (const r of owned) {
    const setId = r.cards?.set_id as string | undefined;
    if (setId) haveCount.set(setId, (haveCount.get(setId) ?? 0) + 1);
  }
  const started = sets.filter((s) => haveCount.has(s.id));

  const selected = sets.find((s) => s.slug === searchParams.set) ?? null;

  let rows: MissingRow[] = [];
  let totalVariants = 0;
  if (selected) {
    const { data: cards } = await fetchAllRows<any>((from, to) =>
      supabaseAdmin
        .from("cards")
        .select("id, number, name, image_url, card_variants(variant)")
        .eq("set_id", selected.id)
        .order("id")
        .range(from, to)
    );

    const { data: entries } = await fetchAllRows<any>((from, to) =>
      supabaseAdmin
        .from("member_cards")
        .select("id, card_id, variant, status, quantity, cards!inner(set_id)")
        .eq("member_id", member.id)
        .eq("cards.set_id", selected.id)
        .order("id")
        .range(from, to)
    );
    const have = new Set<string>();
    const want = new Set<string>();
    for (const e of entries) {
      const key = `${e.card_id}|${e.variant}`;
      if (e.status === "have" && (e.quantity ?? 1) > 0) have.add(key);
      if (e.status === "want") want.add(key);
    }

    const order: Variant[] = ["normal", "holo", "reverse_holo"];
    for (const c of cards) {
      const variants: Variant[] = Array.from(
        new Set<Variant>((c.card_variants ?? []).map((v: any) => v.variant as Variant))
      ).sort((a, b) => order.indexOf(a) - order.indexOf(b));
      totalVariants += variants.length;
      const missing = variants.filter((v) => !have.has(`${c.id}|${v}`));
      if (missing.length === 0) continue;
      rows.push({
        id: c.id,
        number: c.number,
        name: c.name,
        imageUrl: c.image_url ?? null,
        // Hur många utgåvor kortet har i katalogen (för att veta om
        // utgåvan behöver nämnas i texten).
        variantCount: variants.length,
        missing: missing.map((v) => ({ variant: v, wanted: want.has(`${c.id}|${v}`) })),
      });
    }
    rows.sort((a, b) => a.number - b.number);
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-14">
      <h1 className="font-display text-3xl font-bold text-paper mb-1">Mina saknade kort</h1>
      <p className="text-mute mb-6 max-w-prose text-sm">
        Välj ett set så ser du vilka kort och utgåvor du inte har än. Kopiera listan som
        text om du vill dela den, till exempel i en Facebook-grupp. Kryssa i det du får i{" "}
        <Link href="/konto/portfolj" className="text-gold hover:underline">
          Min portfölj
        </Link>
        .
      </p>

      {started.length > 0 && (
        <div className="mb-4">
          <div className="text-xs text-mute mb-2">Dina set:</div>
          <div className="flex flex-wrap gap-2">
            {started.map((s) => (
              <Link
                key={s.id}
                href={`/konto/saknas?set=${s.slug}`}
                className={`focus-ring text-xs rounded-sm px-2.5 py-1 border ${
                  selected?.id === s.id
                    ? "bg-gold text-ink font-semibold border-gold"
                    : "border-line text-mute hover:border-gold"
                }`}
              >
                {s.name}
              </Link>
            ))}
          </div>
        </div>
      )}

      <form method="get" className="flex flex-wrap items-center gap-2 mb-8">
        <label htmlFor="set" className="text-xs text-mute">
          {started.length > 0 ? "Eller välj annat set:" : "Välj set:"}
        </label>
        <select
          id="set"
          name="set"
          defaultValue={selected?.slug ?? ""}
          className="focus-ring text-sm bg-panel border border-line rounded-sm px-2 py-1.5 text-paper max-w-full"
        >
          <option value="" disabled>
            Välj set…
          </option>
          {sets.map((s) => (
            <option key={s.id} value={s.slug}>
              {s.name}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="focus-ring text-xs rounded-sm border border-gold text-gold px-3 py-1.5 hover:bg-gold/10"
        >
          Visa
        </button>
      </form>

      {selected ? (
        <MissingManager
          key={selected.id}
          setName={selected.name}
          setSlug={selected.slug}
          totalVariants={totalVariants}
          rows={rows}
        />
      ) : (
        <div className="border border-line rounded-sm bg-panel p-6 text-sm text-mute">
          Välj ett set ovan för att se vad du saknar.
        </div>
      )}
    </div>
  );
}
