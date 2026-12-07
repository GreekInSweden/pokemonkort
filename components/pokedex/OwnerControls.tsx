"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { PokedexPick } from "@/lib/pokedex";
import { CATEGORIES } from "@/lib/pokedexValidate";
import { callApi } from "./api";

const input = "focus-ring bg-ink border border-line rounded-sm px-2 py-1 text-sm text-paper";
const btn = "focus-ring text-sm px-3 py-1 rounded-sm border border-line text-paper hover:border-gold disabled:opacity-50";

export default function OwnerControls({
  dexNo,
  pick,
  addCardOnly = false,
}: {
  dexNo: number;
  pick: PokedexPick | null;
  addCardOnly?: boolean;
}) {
  const router = useRouter();
  const [note, setNote] = useState(pick?.note ?? "");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ cardName: "", setName: "", cardNumber: "", category: "IR", year: "" });

  async function run(fn: () => Promise<{ ok: boolean; error?: string; needsConfirm?: boolean }>, done?: string) {
    setBusy(true);
    setMsg(null);
    const r = await fn();
    setBusy(false);
    if (!r.ok) setMsg(r.error ?? "Något gick fel.");
    else {
      if (done) setMsg(done);
      router.refresh();
    }
  }

  if (addCardOnly) {
    return (
      <details className="mt-6 border border-line rounded-sm bg-panel p-3">
        <summary className="cursor-pointer text-sm text-paper">+ Lägg till ett kort på den här arten</summary>
        <div className="grid sm:grid-cols-2 gap-2 mt-3">
          <input className={input} placeholder="Kortnamn (t.ex. Arceus ex)" value={form.cardName} onChange={(e) => setForm({ ...form, cardName: e.target.value })} />
          <input className={input} placeholder="Set" value={form.setName} onChange={(e) => setForm({ ...form, setName: e.target.value })} />
          <input className={input} placeholder="Kortnummer (t.ex. 200/190)" value={form.cardNumber} onChange={(e) => setForm({ ...form, cardNumber: e.target.value })} />
          <select className={input} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <input className={input} placeholder="År (valfritt)" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} />
          <button
            className={btn}
            disabled={busy}
            onClick={() =>
              run(async () => {
                const r = await callApi("card", "POST", { dexNo, ...form });
                if (r.ok) setForm({ cardName: "", setName: "", cardNumber: "", category: "IR", year: "" });
                return r;
              }, "Kortet är tillagt.")
            }
          >
            Lägg till
          </button>
        </div>
        {msg && <p className="text-sm text-mute mt-2">{msg}</p>}
      </details>
    );
  }

  return (
    <div className="mt-4 space-y-3 border-t border-line pt-3">
      <div className="flex gap-2">
        <input className={`${input} flex-1`} placeholder="Varför vill du ha det här kortet?" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
        <button className={btn} disabled={busy} onClick={() => run(() => callApi("note", "POST", { dexNo, note }), "Anteckningen är sparad.")}>
          Spara
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {pick?.owned ? (
          <button className={btn} disabled={busy} onClick={() => window.confirm("Ta bort bilden och ångra Äger?") && run(() => callApi("owned", "DELETE", { dexNo }))}>
            Ångra "Äger"
          </button>
        ) : (
          <label className={`${btn} cursor-pointer`}>
            Jag har fått kortet – ladda upp bild
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const fd = new FormData();
                fd.append("dexNo", String(dexNo));
                fd.append("image", f);
                run(() => callApi("owned", "POST", fd));
                e.target.value = "";
              }}
            />
          </label>
        )}
        <button
          className={btn}
          disabled={busy}
          onClick={() => {
            if (!window.confirm("Ta bort valet för den här arten?")) return;
            run(async () => {
              const r = await callApi("pick", "DELETE", { dexNo });
              if (r.needsConfirm && window.confirm(r.error ?? "Bekräfta")) return callApi("pick", "DELETE", { dexNo, confirm: true });
              return r;
            });
          }}
        >
          Ta bort valet
        </button>
      </div>
      {msg && <p className="text-sm text-mute">{msg}</p>}
    </div>
  );
}
