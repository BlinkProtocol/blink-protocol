"use client";
import { useState } from "react";
import { CrossingScene, type Dir } from "./crossing-scene";

/** Landing illustration: the same crossing out and back, with a direction toggle. Example values. */
export function CrossingDemo() {
  const [dir, setDir] = useState<Dir>("out");
  return (
    <>
      <div role="tablist" aria-label="Direction" className="mb-6 flex gap-6 font-mono text-xs uppercase tracking-[0.18em]">
        {([["out", "Lock and send"], ["home", "Send home"]] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={dir === k} onClick={() => setDir(k)} className={`border-b pb-1 ${dir === k ? "border-copper text-copper" : "border-transparent text-moss hover:text-cream-hi"}`}>{l}</button>
        ))}
        <span className="ml-auto text-moss">Example · 0.01 TSLA to Base</span>
      </div>
      <CrossingScene dir={dir} ticker="TSLA" token="TSLA" receipt="TSLA" chain="Base" amount="0.01" />
    </>
  );
}
