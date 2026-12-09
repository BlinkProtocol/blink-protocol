"use client";
import { useState } from "react";
import { erc20Abi, maxUint256, parseUnits } from "viem";
import { writeContract } from "wagmi/actions";
import { Faucets, NeedWallet, PageHead } from "@/components/app-shell";
import { marketAbi, vaultAbi } from "@/lib/abi";
import { config, type ChainId } from "@/lib/wagmi";
import { IS_MAIN, NET } from "@/lib/net";
import { DestPicker } from "@/components/dest-picker";
import { showTx } from "@/components/tx-popup";
import { DEC, fmt, logAct, reason, run, sharesToAssets, txUrl, usd, useBlinkState, useDest } from "@/lib/onchain";

type Mode = "collateral" | "borrow" | "repay";

export default function Borrow() {
  const d = useDest();
  const T = d.asset.token;
  const R = d.asset.ticker;
  const BASE = d.id as ChainId;
  const s = useBlinkState(d);
  const [mode, setMode] = useState<Mode>("borrow");
  const [v, setV] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [last, setLast] = useState<string | null>(null);

  const head = <PageHead k={`Borrow · BlinkCreditMarket · ${NET}`} title="Borrow USDC against your receipt." sub={`Each ticker is its own isolated market. Post bv${R} as collateral, ${IS_MAIN ? "borrow USDC" : "borrow test USDC"}, repay any time (repay is never blocked).`} />;
  if (!s.address) return <>{head}<NeedWallet /></>;
  if (/^0x0+$/.test(d.market)) return <>{head}<p className="border border-rule p-6 text-sm text-moss">No {R} credit market on {d.label} yet. Deposits and redeems work; borrowing against bv{R} opens here once its market is deployed.</p></>;

  const debt = Number(s.debt ?? BigInt(0)) / 1e6;
  const collAssets = Number(sharesToAssets(s.collateral) ?? BigInt(0)) / 1e18;
  const collUsd = collAssets * (s.price ?? 0);
  const liq = (s.liqBps ?? 5000) / 10000;
  const room = Number(s.maxBorrow ?? BigInt(0)) / 1e6;
  const cash = Number(s.cash ?? BigInt(0)) / 1e6;
  const n = Number(v) || 0;
  const nextDebt = mode === "borrow" ? debt + n : mode === "repay" ? Math.max(0, debt - n) : debt;
  const nextColl = mode === "collateral" ? collUsd + n * (s.price ?? 0) : collUsd;
  const h = nextDebt > 0 ? (nextColl * liq) / nextDebt : Infinity;
  const walletShares = s.shares ?? BigInt(0);
  const walletAssets = Number(sharesToAssets(walletShares) ?? BigInt(0)) / 1e18;

  const errMsg =
    n <= 0 ? "Enter an amount"
    : mode === "collateral" && n > walletAssets ? `More bv${R} than in your wallet`
    : mode === "borrow" && s.borrowOk === false ? `Borrow paused · ${s.borrowReason}`
    : mode === "borrow" && n > room ? "Above borrow limit"
    : mode === "borrow" && n > cash ? "Market has less USDC than that"
    : mode === "repay" && n > debt + 0.01 ? "More than your debt"
    : mode === "repay" && n > Number(s.usdc ?? BigInt(0)) / 1e6 ? "Not enough USDC in wallet"
    : null;

  async function go() {
    setBusy(true); setErr(null); setLast(null);
    try {
      let hash: string;
      if (mode === "collateral") {
        const shares = n >= walletAssets ? walletShares : parseUnits(v, DEC.shares);
        await run(BASE, () => writeContract(config, { address: d.vault, abi: vaultAbi, functionName: "approve", args: [d.market, shares], chainId: BASE }));
        hash = (await run(BASE, () => writeContract(config, { address: d.market, abi: marketAbi, functionName: "depositCollateral", args: [shares], chainId: BASE }))).transactionHash;
        logAct({ label: `Post ${v} bv${R} as collateral`, chainId: BASE, hash });
        showTx({ title: `${v} bv${R} posted`, detail: `${d.label} · BlinkCreditMarket collateral`, chainId: BASE, hash });
      } else if (mode === "borrow") {
        hash = (await run(BASE, () => writeContract(config, { address: d.market, abi: marketAbi, functionName: "borrow", args: [parseUnits(v, 6)], chainId: BASE }))).transactionHash;
        logAct({ label: `Borrow ${v} USDC`, chainId: BASE, hash });
        showTx({ title: `${v} USDC borrowed`, detail: `${d.label} · BlinkCreditMarket → your wallet`, chainId: BASE, hash });
      } else {
        const all = n >= debt;
        const amt = all ? parseUnits((debt + 0.01).toFixed(6), 6) : parseUnits(v, 6); // repay caps at the live debt
        await run(BASE, () => writeContract(config, { address: d.usdc, abi: erc20Abi, functionName: "approve", args: [d.market, all ? maxUint256 : amt], chainId: BASE }));
        hash = (await run(BASE, () => writeContract(config, { address: d.market, abi: marketAbi, functionName: "repay", args: [amt], chainId: BASE }))).transactionHash;
        logAct({ label: `Repay ${all ? "all" : v} USDC`, chainId: BASE, hash });
        showTx({ title: all ? "Loan repaid" : `${v} USDC repaid`, detail: `${d.label} · BlinkCreditMarket`, chainId: BASE, hash });
      }
      setLast(hash); setV(""); s.refetch();
    } catch (e) {
      setErr(reason(e));
    } finally {
      setBusy(false);
    }
  }

  const max = mode === "collateral" ? walletAssets : mode === "borrow" ? Math.min(room, cash) : debt;
  return (
    <>
      {head}
      <DestPicker />
      <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr]">
        <div className="space-y-6">
          <div className="mb-3 font-mono text-[11px] uppercase tracking-[0.2em] text-moss">bv{R} / USDC market · {d.label}</div>
          <dl className="grid grid-cols-1 gap-px border border-rule bg-rule text-sm min-[420px]:grid-cols-2">
            {[
              [`Relayed ${T} price`, s.price ? usd(s.price) : "—"],
              ["Price gate", s.borrowOk === undefined ? "—" : s.borrowOk ? "Open" : s.borrowReason ?? "Closed"],
              ["Max LTV", `${(s.ltvBps ?? 3500) / 100}%`],
              ["Liquidation at", `${(s.liqBps ?? 5000) / 100}%`],
              ["Your collateral", `${collAssets.toLocaleString("en-US", { maximumFractionDigits: 4 })} bv${R} · ${usd(collUsd)}`],
              ["Your debt", `${usd(debt)} USDC`],
              ["Available to you", usd(room)],
              ["Market liquidity", usd(cash)],
              [`bv${R} in wallet`, walletAssets.toLocaleString("en-US", { maximumFractionDigits: 4 })],
              ["USDC in wallet", fmt(s.usdc, 6, 2)],
            ].map(([a, b]) => (
              <div key={a} className="bg-forest p-4"><dt className="text-sage">{a}</dt><dd className="mt-1 text-cream-hi">{b}</dd></div>
            ))}
          </dl>
          <Faucets />
        </div>
        <div className="h-fit border border-rule">
          <div className="grid grid-cols-3 border-b border-rule">
            {(["collateral", "borrow", "repay"] as const).map((k) => (
              <button key={k} onClick={() => { setMode(k); setV(""); setErr(null); }} className={`py-4 text-sm font-medium capitalize ${mode === k ? "bg-forest-2 text-copper" : "text-cream hover:bg-forest-2"}`}>{k === "collateral" ? "Post collateral" : k}</button>
            ))}
          </div>
          <div className="p-6">
            <div className="flex border border-rule focus-within:border-copper">
              <input inputMode="decimal" placeholder="0" value={v} onChange={(e) => setV(e.target.value.replace(/[^0-9.]/g, ""))} className="w-full bg-transparent px-4 py-4 font-serif text-3xl text-cream-hi outline-none placeholder:text-rule-strong" />
              <span className="flex items-center px-4 text-sm text-sage">{mode === "collateral" ? `bv${R}` : "USDC"}</span>
            </div>
            <div className="mt-3 flex gap-2">
              {[0.25, 0.5, 1].map((f) => (
                <button key={f} onClick={() => setV(String(Math.floor(max * f * 10000) / 10000))} className="border border-rule px-3 py-1.5 text-xs text-cream hover:border-copper">{f === 1 ? "Max" : `${f * 100}%`}</button>
              ))}
            </div>
            <Health h={h} />
            <dl className="mt-6 space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-sage">Debt after</dt><dd className="text-cream-hi">{usd(nextDebt)}</dd></div>
              <div className="flex justify-between"><dt className="text-sage">Liquidation price · {T}</dt><dd className="text-cream-hi">{nextDebt > 0 && nextColl > 0 ? usd(nextDebt / (liq * (nextColl / (s.price || 1)))) : "—"}</dd></div>
            </dl>
            <button disabled={!!errMsg || busy} onClick={go} className="mt-6 w-full bg-cream py-4 text-sm font-medium text-forest hover:bg-copper disabled:cursor-not-allowed disabled:bg-rule disabled:text-moss">
              {busy ? "Check wallet…" : errMsg ?? (mode === "collateral" ? `Post ${v} bv${R}` : `${mode === "borrow" ? "Borrow" : "Repay"} ${usd(n)}`)}
            </button>
            {mode !== "borrow" && <p className="mt-3 text-xs text-moss">Two signatures: approve, then {mode === "collateral" ? "post" : "repay"}.</p>}
            {err && <div className="mt-4 break-words border border-rust/50 px-4 py-3 font-mono text-xs text-rust">{err}</div>}
            {last && <a href={txUrl(BASE, last)} target="_blank" rel="noreferrer" className="link-u mt-4 inline-block font-mono text-xs text-copper">Confirmed · {last.slice(0, 10)}… ↗</a>}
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
