"use client";

import { useState } from "react";
import { CONTRACTS, EXPLORERS, NETWORKS, type Net } from "@/lib/contracts";
import { LIVE } from "@/lib/dests";
import { NET as SITE_NET } from "@/lib/net";
import { ASSETS, posOf } from "@/lib/assets";

const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;
// Tickers shown only once their Base deployment has passed an end-to-end run (per-ticker addresses: the network this site serves).
const TICKS = ASSETS.filter((a) => posOf("base", a.ticker)?.e2e);
const ZERO = /^0x0+$/;

export function ContractsList() {
  const [net, setNet] = useState<Net>(SITE_NET);
  const [copied, setCopied] = useState<string | null>(null);
  const [tk, setTk] = useState("TSLA");
  const pos = posOf("base", tk);
  // perTicker rows: swap TSLA's addresses/labels for the selected ticker's (on the network this site serves).
  const view = (c: (typeof CONTRACTS)[number]) => {
    if (!c.perTicker || tk === "TSLA" || net !== SITE_NET || !pos) return c;
    const addr = (c.name.startsWith("bv") ? pos.vault : c.name.startsWith("b") ? pos.receipt : pos.market) as `0x${string}`;
    const sw = (x: string) => x.replaceAll("TSLA", tk);
    const tok = ASSETS.find((x) => x.ticker === tk)?.token ?? tk; // tANT stand-in on testnet
    return { ...c, name: sw(c.name), role: sw(c.role.replace("for TSLA locked", `for ${tok} locked`)), address: { ...c.address, [SITE_NET]: ZERO.test(addr) ? null : addr } };
  };

  const copy = async (a: string) => {
    try {
      await navigator.clipboard.writeText(a);
      setCopied(a);
      setTimeout(() => setCopied(null), 1400);
    } catch {}
  };

  return (
    <div className="mt-12">
      <div role="tablist" aria-label="Network" className="inline-flex border border-rule text-sm">
        {(["testnet", "mainnet"] as Net[]).map((n) => (
          <button
            key={n}
            role="tab"
            aria-selected={net === n}
            onClick={() => setNet(n)}
            className={`px-5 py-2 font-medium capitalize transition-colors ${net === n ? "bg-cream text-forest" : "text-cream hover:bg-forest-2"}`}
          >
            {n}
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-x-14 lg:grid-cols-2">
        {(["rh", "base"] as const).map((chain) => (
          <div key={chain} className="min-w-0">
            <div className="flex items-baseline justify-between border-b border-rule pb-3">
              <h3 className="font-serif text-2xl text-cream-hi">{chain === "rh" ? "Source" : "Destination"}</h3>
              <span className="text-xs text-moss">{NETWORKS[net][chain]}</span>
            </div>
            <ul>
              {chain === "base" && net === SITE_NET && TICKS.length > 1 && (
                <li className="flex flex-wrap gap-1.5 border-b border-rule py-3" role="radiogroup" aria-label="Ticker">
                  {TICKS.map((t) => (
                    <button key={t.ticker} role="radio" aria-checked={tk === t.ticker} onClick={() => setTk(t.ticker)}
                      className={`border px-2 py-0.5 font-mono text-xs ${tk === t.ticker ? "border-copper text-copper" : "border-rule text-moss hover:text-cream"}`}>{t.ticker}</button>
                  ))}
                </li>
              )}
              {CONTRACTS.filter((c) => c.chain === chain).map(view).map((c) => {
                const a = c.address[net];
                return (
                  <li key={c.name} className="grid grid-cols-[1fr_auto] items-start gap-4 border-b border-rule py-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-cream-hi">
                        {c.name}
                        {c.perTicker && <span className="border border-rule px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-moss">per ticker</span>}
                      </div>
                      <p className="mt-1 text-sm text-sage">{c.role}</p>
                    </div>
                    {a ? (
                      <div className="flex items-center gap-3 font-mono text-sm">
                        <a href={`${EXPLORERS[chain][net]}/address/${a}`} target="_blank" rel="noreferrer" className="link-u text-cream-hi" title={a}>
                          {short(a)} ↗
                        </a>
                        <button onClick={() => copy(a)} className="text-xs text-moss hover:text-copper" aria-label={`Copy ${c.name} address`}>
                          {copied === a ? "copied" : "copy"}
                        </button>
                      </div>
                    ) : (
                      <span className="text-sm text-moss">Not deployed</span>
                    )}
                  </li>
                );
              })}
            </ul>
            {chain === "base" && net === SITE_NET && LIVE.length > 1 && (
              <p className="mt-4 text-sm text-sage">
                Also live on{" "}
                {LIVE.slice(1).map((d, i) => (
                  <span key={d.key}>{i > 0 && ", "}<a href={`${d.explorer}/address/${d.adapter}`} target="_blank" rel="noreferrer" className="link-u text-cream-hi">{d.label}{d.adapter === LIVE[0].adapter ? " (same addresses)" : " (adapter)"} ↗</a></span>
                ))}
                .
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
