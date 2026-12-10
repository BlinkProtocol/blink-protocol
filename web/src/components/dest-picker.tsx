"use client";
import { LIVE } from "@/lib/dests";
import { setAsset } from "@/lib/assets";
import { assetsOn, setDest, useDest } from "@/lib/onchain";
import { StockLogo } from "./stock-logo";

const btn = (on: boolean) => `border px-3 py-2 text-sm transition-colors ${on ? "border-copper text-copper" : "border-rule text-cream hover:border-rule-strong"}`;
const lbl = "mr-2 w-14 font-mono text-[11px] uppercase tracking-[0.2em] text-moss";

/** Switch which Live destination chain and which ticker the page reads and writes. Each row hides while it has one option. */
export function DestPicker() {
  const d = useDest();
  const on = assetsOn(d.key);
  if (LIVE.length < 2 && on.length < 2) return null;
  return (
    <div className="mb-8 space-y-3">
      {LIVE.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className={lbl}>Chain</span>
          {LIVE.map((c) => <button key={c.key} onClick={() => setDest(c.name)} className={btn(d.key === c.key)}>{c.name}</button>)}
        </div>
      )}
      {on.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className={lbl}>Ticker</span>
          {on.map((a) => (
            <button key={a.ticker} onClick={() => setAsset(a.ticker)} className={`${btn(d.asset.ticker === a.ticker)} inline-flex items-center gap-2`} title={a.official ? a.name : `${a.name} · testnet stand-in, not a Robinhood token`}><StockLogo ticker={a.ticker} size={20} />bv{a.ticker}</button>
          ))}
        </div>
      )}
    </div>
  );
}
