"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { Scramble } from "./fx";

const ROWS = [
  { t: "TSLA", locked: 1240, out: 1220.5, flight: 12 },
  { t: "NVDA", locked: 880, out: 880, flight: 0 },
  { t: "AAPL", locked: 512.25, out: 490, flight: 8 },
  { t: "SPY", locked: 96.4, out: 96.4, flight: 0 },
];
const f = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Reserves table — click a row to inspect locked vs outstanding + in-flight. */
export function ReservesTable() {
  const [sel, setSel] = useState(0);
  const r = ROWS[sel];
  const pctOut = (r.out / r.locked) * 100;
  const pctFl = (r.flight / r.locked) * 100;
  return (
    <div className="border border-rule">
      <div className="grid grid-cols-4 border-b border-rule px-5 py-3 text-xs text-moss">
        <span>Ticker</span><span className="text-right">Locked</span><span className="text-right">Receipts</span><span className="text-right">Status</span>
      </div>
      {ROWS.map((x, i) => (
        <button key={x.t} onClick={() => setSel(i)}
          className={`relative grid w-full grid-cols-4 border-b border-rule px-5 py-4 text-left text-sm transition-colors ${sel === i ? "" : "hover:bg-forest-2"}`}>
          {sel === i && <motion.span layoutId="rsel" className="absolute inset-0 border-l-2 border-copper bg-forest-2" />}
          <span className="relative font-serif text-lg text-cream-hi">{x.t}</span>
          <span className="relative text-right tabular-nums text-sage"><Scramble text={f(x.locked)} /></span>
          <span className="relative text-right tabular-nums text-sage"><Scramble text={f(x.out + x.flight)} delay={200} /></span>
          <span className="relative text-right text-copper">Backed</span>
        </button>
      ))}
      <div className="p-5">
        <div className="flex justify-between text-xs text-moss"><span>{r.t} · locked on Robinhood Chain</span><span className="font-mono text-cream">{f(r.locked)}</span></div>
        <div className="relative mt-2 h-3 w-full bg-rule">
          <motion.div className="absolute inset-y-0 left-0 bg-sage" animate={{ width: `${pctOut}%` }} transition={{ type: "spring", stiffness: 120, damping: 20 }} />
          <motion.div className="absolute inset-y-0 bg-copper" animate={{ left: `${pctOut}%`, width: `${pctFl}%` }} transition={{ type: "spring", stiffness: 120, damping: 20 }} />
        </div>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs">
          <span className="text-sage">■ outstanding {f(r.out)}</span>
          <span className="text-copper">■ in-flight {f(r.flight)}</span>
          <span className="text-moss">□ headroom {f(r.locked - r.out - r.flight)}</span>
        </div>
      </div>
      <div className="border-t border-rule px-5 py-3 font-mono text-[10px] uppercase tracking-widest text-copper">Example data · click a row</div>
    </div>
  );
}
