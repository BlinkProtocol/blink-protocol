"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { actions, tk, usd } from "@/lib/store";

const STEPS = [
  { l: "Sign", d: "One signature in your wallet on Robinhood Chain.", where: "Robinhood Chain" },
  { l: "Lock", d: "Your stock token enters BlinkLockbox. It never leaves Robinhood Chain.", where: "BlinkLockbox" },
  { l: "Carry", d: "BlinkSender passes the message over Chainlink CCIP.", where: "CCIP message" },
  { l: "Mint", d: "BlinkAdapter mints the matching bTICKER on the destination.", where: "BlinkAdapter" },
  { l: "Vault", d: "bTICKER is deposited to BlinkVault. You receive bvTICKER.", where: "BlinkVault" },
];

export function DepositModal({ open, onClose, t, chain, amt }: { open: boolean; onClose: () => void; t: string; chain: string; amt: number }) {
  const [step, setStep] = useState(-1);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  useEffect(() => {
    if (step < 0 || step >= STEPS.length) return;
    const h = setTimeout(() => {
      if (step === STEPS.length - 1) actions.deposit(t, chain, amt);
      setStep(step + 1);
    }, step === 2 ? 1800 : 1100);
    return () => clearTimeout(h);
  }, [step, t, chain, amt]);

  const done = step >= STEPS.length;
  const T = tk(t);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/60 p-4 backdrop-blur-sm sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => (step < 0 || done) && onClose()}>
          <motion.div role="dialog" aria-modal aria-label="Deposit" onClick={(e) => e.stopPropagation()} className="w-full max-w-lg border border-rule-strong bg-forest" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }} transition={{ ease: [0.22, 1, 0.36, 1], duration: 0.45 }}>
            <div className="flex items-center justify-between border-b border-rule px-6 py-4">
              <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-copper">{done ? "Complete" : step < 0 ? "Review" : "In flight"}</span>
              <button onClick={onClose} disabled={step >= 0 && !done} className="text-sage hover:text-cream-hi disabled:opacity-30" aria-label="Close">✕</button>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-3 gap-px border border-rule bg-rule text-sm">
                {[["You lock", `${amt} ${t}`], ["Receipt", `bv${t}`], ["On", chain]].map(([a, b]) => (
                  <div key={a} className="bg-forest p-3"><div className="text-moss">{a}</div><div className="mt-1 font-medium text-cream-hi">{b}</div></div>
                ))}
              </div>
              <p className="mt-3 text-xs text-moss">Example value ≈ {usd(amt * T.px)}. bv{t} is a vault receipt, not {t} and not an official Robinhood token.</p>
              <ol className="mt-6 space-y-0">
                {STEPS.map((s, i) => {
                  const st = step > i || done ? "done" : step === i ? "live" : "wait";
                  return (
                    <li key={s.l} className="relative flex gap-4 pb-5 last:pb-0">
                      {i < STEPS.length - 1 && <span className="absolute left-[11px] top-6 h-[calc(100%-18px)] w-px bg-rule"><motion.span className="block w-px bg-copper" animate={{ height: st === "done" ? "100%" : "0%" }} transition={{ duration: 0.5 }} /></span>}
                      <span className={`relative z-10 mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] ${st === "done" ? "border-copper bg-copper text-forest" : st === "live" ? "border-copper text-copper" : "border-rule-strong text-moss"}`}>
                        {st === "done" ? "✓" : i + 1}
                        {st === "live" && <span className="absolute inset-0 animate-ping rounded-full border border-copper" />}
                      </span>
                      <div>
                        <div className={`font-medium ${st === "wait" ? "text-moss" : "text-cream-hi"}`}>{s.l} <span className="ml-2 font-mono text-[10px] uppercase tracking-widest text-moss">{s.where}</span></div>
                        <div className="text-sm text-sage">{s.d}</div>
                      </div>
                    </li>
                  );
                })}
              </ol>
              {step < 0 && <button onClick={() => setStep(0)} className="mt-6 w-full bg-cream py-3.5 text-sm font-medium text-forest transition-colors hover:bg-copper">Sign once</button>}
              {step >= 0 && !done && <div className="mt-6 py-3.5 text-center font-mono text-xs uppercase tracking-widest text-copper">Keep this open · simulated testnet flow</div>}
              {done && (
                <div className="mt-6 grid grid-cols-2 gap-3">
                  <a href="/app/portfolio" className="border border-rule-strong py-3.5 text-center text-sm text-cream-hi hover:border-copper">View portfolio</a>
                  <a href="/app/borrow" className="bg-cream py-3.5 text-center text-sm font-medium text-forest hover:bg-copper">Borrow USDC</a>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
