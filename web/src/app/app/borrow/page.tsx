"use client";
import Link from "next/link";
import { useState } from "react";
import { PageHead, NeedWallet } from "@/components/app-shell";
import { actions, metrics, tk, usd, useBlink } from "@/lib/store";

export default function Borrow() {
  const { wallet, positions } = useBlink();
  const eligible = positions.filter((p) => tk(p.t).borrow);
  const [sel, setSel] = useState<string | null>(null);
  const [mode, setMode] = useState<"borrow" | "repay">("borrow");
  const [v, setV] = useState("");
  const p = eligible.find((x) => x.id === sel) ?? eligible[0];

  const head = <PageHead k="Borrow · BlinkCreditMarket" title="Borrow USDC against your receipt." sub="Each ticker is its own isolated market. A problem in one market cannot touch another." />;
  if (!wallet) return <>{head}<NeedWallet /></>;
  if (!p) return <>{head}<div className="border border-rule p-8 text-sage">No borrowable vault receipt yet. <Link href="/app" className="link-u text-cream-hi">Deposit TSLA, NVDA, AAPL, MSFT or SPY</Link></div></>;

  const T = tk(p.t);
  const m = metrics(p);
  const n = Number(v) || 0;
  const nextDebt = mode === "borrow" ? p.debt + n : Math.max(0, p.debt - n);
  const nextH = nextDebt > 0 ? (m.value * T.liq) / nextDebt : Infinity;
  const err = n <= 0 ? "Enter an amount" : mode === "borrow" && n > m.room ? "Above borrow limit" : mode === "repay" && n > p.debt ? "More than your debt" : null;
  const go = () => { if (mode === "borrow") actions.borrow(p.id, n); else actions.repay(p.id, n); setV(""); };

  return (
    <>
      {head}
      <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <div className="mb-3 font-mono text-[11px] uppercase tracking-[0.2em] text-moss">Your markets</div>
          <div className="divide-y divide-rule border border-rule">
            {eligible.map((x) => { const mm = metrics(x); return (
              <button key={x.id} onClick={() => setSel(x.id)} className={`flex w-full items-center justify-between px-5 py-4 text-left transition-colors hover:bg-forest-2 ${x.id === p.id ? "bg-forest-2" : ""}`}>
                <span><span className="font-medium text-cream-hi">bv{x.t}</span> <span className="text-sm text-sage">on {x.chain}</span></span>
                <span className="text-sm text-cream">{usd(x.debt)} / {usd(mm.max)}</span>
              </button>); })}
          </div>
          <dl className="mt-6 grid grid-cols-2 gap-px border border-rule bg-rule text-sm">
            {[["Max LTV", `${T.ltv * 100}%`], ["Liquidation at", `${T.liq * 100}%`], ["Collateral · Example", usd(m.value)], ["Available", usd(m.room)]].map(([a, b]) => (
              <div key={a} className="bg-forest p-4"><dt className="text-sage">{a}</dt><dd className="mt-1 text-cream-hi">{b}</dd></div>
            ))}
          </dl>
        </div>
        <div className="border border-rule">
          <div className="grid grid-cols-2 border-b border-rule">
            {(["borrow", "repay"] as const).map((k) => (
              <button key={k} onClick={() => { setMode(k); setV(""); }} className={`py-4 text-sm font-medium capitalize ${mode === k ? "bg-forest-2 text-copper" : "text-cream hover:bg-forest-2"}`}>{k}</button>
            ))}
          </div>
          <div className="p-6">
            <div className="flex border border-rule focus-within:border-copper">
              <input inputMode="decimal" placeholder="0" value={v} onChange={(e) => setV(e.target.value.replace(/[^0-9.]/g, ""))} className="w-full bg-transparent px-4 py-4 font-serif text-3xl text-cream-hi outline-none placeholder:text-rule-strong" />
              <span className="flex items-center px-4 text-sm text-sage">USDC</span>
            </div>
            <div className="mt-3 flex gap-2">
              {[0.25, 0.5, 1].map((f) => (
                <button key={f} onClick={() => setV(String(Math.floor((mode === "borrow" ? m.room : p.debt) * f * 100) / 100))} className="border border-rule px-3 py-1.5 text-xs text-cream hover:border-copper">{f === 1 ? "Max" : `${f * 100}%`}</button>
              ))}
            </div>
            <Health h={nextH} />
            <dl className="mt-6 space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-sage">Debt after</dt><dd className="text-cream-hi">{usd(nextDebt)}</dd></div>
              <div className="flex justify-between"><dt className="text-sage">Liquidation price · {p.t}</dt><dd className="text-cream-hi">{nextDebt > 0 ? usd(nextDebt / (p.amt * T.liq)) : "—"}</dd></div>
            </dl>
            <button disabled={!!err} onClick={go} className="mt-6 w-full bg-cream py-4 text-sm font-medium capitalize text-forest hover:bg-copper disabled:cursor-not-allowed disabled:bg-rule disabled:text-moss">{err ?? `${mode} ${usd(n)}`}</button>
          </div>
        </div>
      </div>
    </>
  );
}

function Health({ h }: { h: number }) {
  const pct = h === Infinity ? 100 : Math.max(0, Math.min(100, ((h - 1) / 1.5) * 100));
  const col = h < 1.15 ? "var(--rust)" : h < 1.5 ? "var(--copper)" : "#4f9a6b";
  return (
    <div className="mt-6">
      <div className="flex justify-between text-sm"><span className="text-sage">Health after</span><span style={{ color: col }}>{h === Infinity ? "No debt" : h.toFixed(2)}</span></div>
      <div className="mt-2 h-1.5 bg-rule"><div className="h-full transition-all duration-500" style={{ width: pct + "%", background: col }} /></div>
      <div className="mt-1 flex justify-between font-mono text-[10px] text-moss"><span>1.00 liquidation</span><span>2.50+</span></div>
    </div>
  );
}
