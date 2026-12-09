"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { CHAINS } from "./chains";
import { Scramble, Tilt } from "./fx";
import { NET } from "@/lib/net";

/** Chain grid: hover tilts, click a chain to see its route from Robinhood Chain. */
export function ChainGrid() {
  const [sel, setSel] = useState<string | null>(null);
  const c = CHAINS.find((x) => x.name === sel);
  return (
    <div className="mt-12">
      <div className="grid border-l border-t border-rule sm:grid-cols-2 lg:grid-cols-4">
        {CHAINS.map((x, i) => (
          <motion.div key={x.name} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}>
            <Tilt className="h-full" max={8}>
              <button
                onClick={() => setSel(sel === x.name ? null : x.name)}
                className={`flex h-full w-full items-center justify-between border-b border-r border-rule px-5 py-5 text-left transition-colors ${sel === x.name ? "bg-cream text-forest" : "hover:bg-forest-2"}`}
              >
                <div>
                  <div className={`font-serif text-2xl ${sel === x.name ? "text-forest" : "text-cream-hi"}`}><Scramble text={x.name} /></div>
                  <div className={`mt-1 font-mono text-[10px] uppercase tracking-widest ${sel === x.name ? "text-forest/60" : "text-moss"}`}>{x.wave}</div>
                </div>
                <span className={`rounded-full border px-2.5 py-1 text-[11px] ${x.status === "Live" ? "border-copper bg-copper text-forest" : sel === x.name ? "border-forest/30 text-forest/70" : "border-rule-strong text-moss"}`}>
                  {x.status}
                </span>
              </button>
            </Tilt>
          </motion.div>
        ))}
        <div className="flex items-center border-b border-r border-rule bg-forest-2 px-5 py-5 text-sm text-moss">
          Home: Robinhood Chain — where the official token stays locked.
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={sel ?? "none"}
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}
          className="mt-6 flex min-h-[72px] flex-wrap items-center gap-x-6 gap-y-2 border border-rule px-5 py-4 text-sm"
        >
          {c ? (
            <>
              <span className="font-mono text-xs uppercase tracking-widest text-moss">Route</span>
              <span className="text-cream-hi">Robinhood Chain</span>
              <svg width="120" height="10" aria-hidden>
                <line x1="0" y1="5" x2="120" y2="5" stroke="var(--rule-strong)" strokeDasharray="3 4" />
                <circle r="4" cy="5" fill="var(--copper)"><animate attributeName="cx" from="0" to="120" dur="1.2s" repeatCount="indefinite" /></circle>
              </svg>
              <span className="font-serif text-xl text-copper">{c.name}</span>
              <span className="text-sage">
                {c.status === "Live" ? `Live now on ${NET}. Passed a two-way end-to-end run.` : c.wave.startsWith("W2") ? "Wave two. Solana support follows the EVM rollout." : "Wave one. Goes live after its end-to-end run passes."}
              </span>
            </>
          ) : (
            <span className="text-moss">Pick a chain above to see its route.</span>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
