"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { CHAINS } from "./chains";

const TICKERS = [
  { t: "TSLA", px: 250 },
  { t: "NVDA", px: 120 },
  { t: "AAPL", px: 190 },
  { t: "SPY", px: 520 },
  { t: "MSFT", px: 410 },
];
const STEPS = ["Sign", "Lock", "Carry", "Mint", "Vault"];
const LTV = 0.5;
const LIQ = 0.8;

/** Interactive example: pick ticker / amount / chain, sign, watch the tracker, then size a loan. */
export function Lab() {
  const [tk, setTk] = useState(TICKERS[0]);
  const [amt, setAmt] = useState(12);
  const [chain, setChain] = useState(CHAINS[0].name);
  const [step, setStep] = useState(-1); // -1 idle, 0..4 running, 5 done
  const [borrow, setBorrow] = useState(0.3); // fraction of max
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const ch = CHAINS.find((c) => c.name === chain)!;
  const live = ch.status === "Live";
  const value = amt * tk.px;
  const max = value * LTV;
  const debt = max * borrow;
  const health = debt > 0 ? (value * LIQ) / debt : Infinity;

  const run = () => {
    if (timer.current) clearInterval(timer.current);
    setStep(0);
    timer.current = setInterval(() => {
      setStep((s) => {
        if (s >= 4) { if (timer.current) clearInterval(timer.current); return 5; }
        return s + 1;
      });
    }, 850);
  };
  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);
  const reset = () => { if (timer.current) clearInterval(timer.current); setStep(-1); };
  const running = step >= 0 && step < 5;
  const done = step === 5;

  return (
    <div className="grid gap-6 lg:grid-cols-2 lg:col-span-2">
      {/* deposit */}
      <div className="self-start border border-rule-strong bg-forest-2">
        <div className="flex items-center justify-between border-b border-rule px-5 py-3 text-xs text-moss">
          <span>Deposit · try it</span>
          <span className="font-mono text-[10px] uppercase tracking-widest text-copper">Example</span>
        </div>

        <div className="border-b border-rule p-5">
          <div className="text-xs text-moss">Ticker</div>
          <div className="mt-2 flex flex-wrap gap-2">
            {TICKERS.map((x) => (
              <button key={x.t} disabled={running} onClick={() => { setTk(x); reset(); }}
                className={`rounded-full border px-3 py-1 text-sm transition-all hover:-translate-y-0.5 disabled:opacity-40 ${tk.t === x.t ? "border-copper bg-copper text-forest" : "border-rule-strong text-cream hover:border-copper"}`}>
                {x.t}
              </button>
            ))}
          </div>
          <div className="mt-5 flex items-center justify-between text-xs text-moss">
            <span>Amount</span><span className="font-mono text-cream">{amt.toFixed(2)} {tk.t}</span>
          </div>
          <input type="range" min={1} max={50} value={amt} disabled={running}
            onChange={(e) => { setAmt(+e.target.value); reset(); }}
            className="mt-2 w-full accent-[#de9e76]" aria-label="Amount" />
          <div className="mt-5 text-xs text-moss">Destination</div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {CHAINS.map((c) => (
              <button key={c.name} disabled={running} onClick={() => { setChain(c.name); reset(); }}
                className={`border px-2 py-1 text-xs transition-colors disabled:opacity-40 ${chain === c.name ? "border-cream bg-cream text-forest" : "border-rule text-sage hover:border-cream"}`}>
                {c.name}
              </button>
            ))}
          </div>
          {!live && <p className="mt-3 text-xs text-copper">{chain} is coming soon — this run is a preview.</p>}
        </div>

        <ol>
          {STEPS.map((k, i) => {
            const st = step > i ? "done" : step === i ? "now" : "todo";
            const d = [`One signature on Robinhood Chain`, `${amt.toFixed(2)} ${tk.t} held in BlinkLockbox`, `Message carried by Chainlink CCIP`, `b${tk.t} minted on ${chain}`, `Deposited → bv${tk.t}`][i];
            return (
              <li key={k} className="relative flex items-center gap-4 overflow-hidden border-b border-rule px-5 py-3 text-sm">
                {st === "now" && <motion.span layoutId="scan" className="absolute inset-0 bg-copper/10" />}
                <span className={`relative grid h-5 w-5 place-items-center rounded-full border text-[10px] ${st === "done" ? "border-copper bg-copper text-forest" : st === "now" ? "border-copper text-copper" : "border-rule-strong text-moss/50"}`}>
                  {st === "done" ? "✓" : i + 1}
                </span>
                <span className={`relative w-14 font-medium ${st === "todo" ? "text-moss/50" : "text-cream"}`}>{k}</span>
                <span className={`relative ${st === "todo" ? "text-moss/40" : "text-sage"}`}>{d}</span>
              </li>
            );
          })}
        </ol>
        <button onClick={done ? reset : run} disabled={running}
          className={`w-full px-5 py-4 text-left text-sm font-medium transition-colors ${done ? "bg-copper text-forest" : "bg-cream text-forest hover:bg-copper"} disabled:cursor-wait`}>
          {done ? `Done — ${amt.toFixed(2)} bv${tk.t} on ${chain}. Run again ↺` : running ? "In flight…" : `Sign once → send ${amt.toFixed(2)} ${tk.t} to ${chain}`}
        </button>
      </div>

      {/* borrow */}
      <div className={`self-start border border-rule transition-opacity ${done ? "opacity-100" : "opacity-60"}`}>
        <div className="flex items-center justify-between border-b border-rule px-5 py-3 text-xs text-moss">
          <span>BlinkCreditMarket · bv{tk.t} / USDC</span>
          <span className="font-mono text-[10px] uppercase tracking-widest text-copper">Example</span>
        </div>
        <dl className="grid grid-cols-2 text-sm">
          <div className="border-b border-r border-rule p-5"><dt className="text-moss">Collateral</dt><dd className="mt-1 font-serif text-2xl text-cream-hi">{amt.toFixed(2)} bv{tk.t}</dd></div>
          <div className="border-b border-rule p-5"><dt className="text-moss">Max loan-to-value</dt><dd className="mt-1 font-serif text-2xl text-cream-hi">50%</dd></div>
          <div className="border-r border-rule p-5"><dt className="text-moss">Borrowed</dt>
            <dd className="mt-1 font-serif text-2xl tabular-nums text-cream-hi">{debt.toLocaleString("en-US", { maximumFractionDigits: 0 })} USDC</dd></div>
          <div className="p-5"><dt className="text-moss">Health</dt>
            <dd className={`mt-1 font-serif text-2xl tabular-nums ${health < 1.7 ? "text-rust" : "text-cream-hi"}`}>{Number.isFinite(health) ? health.toFixed(2) : "∞"}</dd></div>
        </dl>
        <div className="border-t border-rule p-5">
          <div className="flex justify-between text-xs text-moss"><span>Drag to borrow</span><span>max {max.toLocaleString("en-US", { maximumFractionDigits: 0 })} USDC</span></div>
          <input type="range" min={0} max={100} value={Math.round(borrow * 100)} disabled={!done}
            onChange={(e) => setBorrow(+e.target.value / 100)} className="mt-2 w-full accent-[#de9e76] disabled:opacity-40" aria-label="Borrow amount" />
          <div className="mt-3 h-1.5 w-full overflow-hidden bg-rule">
            <motion.div className={`h-full ${health < 1.7 ? "bg-rust" : "bg-copper"}`} animate={{ width: `${borrow * 100}%` }} />
          </div>
          <AnimatePresence>
            {!done && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-3 text-xs text-moss">Finish a deposit first to unlock borrowing.</motion.p>}
          </AnimatePresence>
          <p className="mt-3 text-xs text-moss">Prices, limits and health are illustrative only. Not an offer.</p>
        </div>
      </div>
    </div>
  );
}
