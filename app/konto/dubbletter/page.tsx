import { SPORTKORT_ENABLED } from "@/lib/siteConfig";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentMember } from "@/lib/currentMember";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { duplicateCount, hasDuplicates } from "@/lib/duplicates";
import { fetchAllRows } from "@/lib/fetchAllRows";
import DuplicateManager, { DuplicateRow } from "@/components/DuplicateManager";

export const dynamic = "force-dynamic";

export default async function DuplicatesPage() {
  const member = await getCurrentMember();
  if (!member) {
    redirect("/konto/logga-in?next=/konto/dubbletter");
  }

  // member_cards läses bara med service-role (medlemmar är inte Supabase
  // Auth-användare) -- samma mönster som /konto/portfolj.
  // Sida för sida -- databasen ger högst 1000 rader per fråga.
  const { data } = await fetchAllRows<any>((from, to) =>
    supabaseAdmin
      .from("member_cards")
      .select(
        "id, variant, quantity, keep_quantity, sellable, tradeable, cards(number, name, image_url, sets(name, slug, product_line)), parallel_tiers(name)"
      )
      .eq("member_id", member.id)
      .eq("status", "have")
      .order("id")
      .range(from, to)
  );

  const rows: DuplicateRow[] = data
    .filter(
      (r) =>
        hasDuplicates(r) &&
        r.cards &&
        (SPORTKORT_ENABLED || r.cards?.sets?.product_line !== "sportkort")
    )
    .map((r) => ({
      id: r.id,
      setName: r.cards?.sets?.name ?? "",
      setSlug: r.cards?.sets?.slug ?? "",
      number: r.cards?.number ?? 0,
      name: r.cards?.name ?? "Okänt kort",
      imageUrl: r.cards?.image_url ?? null,
      variant: r.variant,
      parallelName: r.parallel_tiers?.name ?? null,
      duplicates: duplicateCount(r.quantity ?? 1, r.keep_quantity ?? 1),
      sellable: !!r.sellable,
      tradeable: !!r.tradeable,
    }))
    .sort((a, b) => a.setName.localeCompare(b.setName, "sv") || a.number - b.number);

  return (
    <div className="max-w-4xl mx-auto px-4 py-14">
      <h1 className="font-display text-3xl font-bold text-paper mb-1">Mina dubbletter</h1>
      <p className="text-mute mb-8 max-w-prose text-sm">
        Kort du har fler exemplar av. De erbjuds automatiskt för byte och
        försäljning och kan matchas mot andra medlemmars önskelistor. Ändra
        antalet under kortet i{" "}
        <Link href="/konto/portfolj" className="text-gold hover:underline">
          Min portfölj
        </Link>
        .
      </p>

      <DuplicateManager initialRows={rows} />
    </div>
  );
}
