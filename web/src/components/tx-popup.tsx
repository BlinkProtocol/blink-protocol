"use client";
// "Transaction confirmed" popup: full hash, copy, explorer link (+ CCIP link for cross-chain txs).
import { useEffect, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ccipUrl, chainName, txUrl } from "@/lib/onchain";

export type TxInfo = { title: string; detail: string; chainId: number; hash: string; msg?: string; note?: string };

let cur: TxInfo | null = null;
const subs = new Set<() => void>();
export function showTx(t: TxInfo) { cur = t; subs.forEach((f) => f()); }
const hide = () => { cur = null; subs.forEach((f) => f()); };

export function TxPopup() {
  const t = useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => cur, () => null);
  const [copied, setCopied] = useState<string | null>(null);
  useEffect(() => {
    if (!t) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && hide();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [t]);
  const copy = async () => { if (!t) return; try { await navigator.clipboard.writeText(t.hash); setCopied(t.hash); setTimeout(() => setCopied(null), 1500); } catch {} };

  return (
    <AnimatePresence>
      {t && (
        <motion.div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={hide}>
          <motion.div role="dialog" aria-modal aria-label="Transaction confirmed" onClick={(e) => e.stopPropagation()} className="w-full max-w-md border border-rule-strong bg-forest" initial={{ y: 24, opacity: 0, scale: 0.97 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 12, opacity: 0 }} transition={{ ease: [0.22, 1, 0.36, 1], duration: 0.4 }}>
            <div className="flex items-center justify-between border-b border-rule px-6 py-4">
              <span className="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.2em] text-copper">
                <motion.span className="flex h-5 w-5 items-center justify-center rounded-full bg-copper text-[11px] text-forest" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 420, damping: 18, delay: 0.1 }}>✓</motion.span>
                Transaction confirmed
              </span>
              <button onClick={hide} className="text-sage hover:text-cream-hi" aria-label="Close">✕</button>
            </div>
            <div className="p-6">
              <div className="font-serif text-2xl text-cream-hi">{t.title}</div>
              <div className="mt-1 text-sm text-sage">{t.detail}</div>
              <div className="mt-5 text-xs text-moss">Transaction hash · {chainName(t.chainId)}</div>
              <div data-tx-hash={t.hash} className="mt-1.5 break-all border border-rule bg-forest-2 px-3 py-2.5 font-mono text-[13px] leading-relaxed text-cream-hi">{t.hash}</div>
              {t.note && <p className="mt-3 text-xs text-moss">{t.note}</p>}
              <div className="mt-6 grid grid-cols-2 gap-3">
                <button onClick={copy} className="border border-rule-strong py-3 text-sm text-cream-hi hover:border-copper">{copied === t.hash ? "Copied ✓" : "Copy hash"}</button>
                <a href={txUrl(t.chainId, t.hash)} target="_blank" rel="noreferrer" className="bg-cream py-3 text-center text-sm font-medium text-forest hover:bg-copper">View on explorer ↗</a>
              </div>
              {t.msg && <a href={ccipUrl(t.msg)} target="_blank" rel="noreferrer" className="mt-3 block border border-rule py-3 text-center text-sm text-cream-hi hover:border-copper">Track CCIP message ↗</a>}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
