"use client";
import { LIVE } from "@/lib/dests";
import { setDest, useDest } from "@/lib/onchain";

/** Switch which Live destination chain the page reads and writes. Hidden while only one chain is Live. */
export function DestPicker() {
  const d = useDest();
  if (LIVE.length < 2) return null;
  return (
    <div className="mb-8 flex flex-wrap items-center gap-2">
      <span className="mr-2 font-mono text-[11px] uppercase tracking-[0.2em] text-moss">Chain</span>
      {LIVE.map((c) => (
        <button key={c.key} onClick={() => setDest(c.name)} className={`border px-3 py-2 text-sm transition-colors ${d.key === c.key ? "border-copper text-copper" : "border-rule text-cream hover:border-rule-strong"}`}>
          {c.name}
        </button>
      ))}
    </div>
  );
}
