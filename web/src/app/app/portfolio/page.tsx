"use client";
import { useState } from "react";
import { decodeEventLog, type Hex } from "viem";
import { readContract, writeContract } from "wagmi/actions";
import { NeedWallet, PageHead } from "@/components/app-shell";
import { adapterAbi, marketAbi, receiptAbi, vaultAbi } from "@/lib/abi";
import { config, type ChainId } from "@/lib/wagmi";
import { IS_MAIN, NET } from "@/lib/net";
import { DestPicker } from "@/components/dest-picker";
import { showTx } from "@/components/tx-popup";
import { ccipUrl, chainName, fmt, logAct, reason, run, sharesToAssets, txUrl, usd, useActivity, useBlinkState, useDest, useChainActivity } from "@/lib/onchain";

export default function Portfolio() {
  const d = useDest();
  const T = d.asset.token;
  const R = d.asset.ticker;
  const BASE = d.id as ChainId;
  const s = useBlinkState(d);
  const local = useActivity();
  const chain = useChainActivity(s.address?.toLowerCase());
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [out, setOut] = useState<{ hash: string; msg: Hex | null } | null>(null);

  if (!s.address) return <><PageHead k="Portfolio" title="What you have working." /><NeedWallet /></>;
  const me = s.address;

  const wallet = Number(sharesToAssets(s.shares) ?? BigInt(0)) / 1e18;
  const coll = Number(sharesToAssets(s.collateral) ?? BigInt(0)) / 1e18;
  const debt = Number(s.debt ?? BigInt(0)) / 1e6;
  const total = wallet + coll;
  const px = s.price ?? 0;

  // Redeem everything not locked as collateral: vault shares -> bTSLA -> burn + CCIP -> TSLA released on Robinhood Chain.
  async function redeem() {
    setErr(null); setOut(null);
    try {
      setBusy("Unlocking collateral");
      if (s.collateral && s.collateral > BigInt(0) && debt === 0) {
        await run(BASE, () => writeContract(config, { address: d.market, abi: marketAbi, functionName: "withdrawCollateral", args: [s.collateral!], chainId: BASE }));
      }
      setBusy("Leaving the vault");
      const sh = await readContract(config, { address: d.vault, abi: vaultAbi, functionName: "balanceOf", args: [me], chainId: BASE });
      if (sh > BigInt(0)) await run(BASE, () => writeContract(config, { address: d.vault, abi: vaultAbi, functionName: "redeem", args: [sh, me, me], chainId: BASE }));
      const b = await readContract(config, { address: d.receipt, abi: receiptAbi, functionName: "balanceOf", args: [me], chainId: BASE });
      if (b === BigInt(0)) throw new Error("Nothing to redeem");
      setBusy(`Approving b${R}`);
      await run(BASE, () => writeContract(config, { address: d.receipt, abi: receiptAbi, functionName: "approve", args: [d.adapter, b], chainId: BASE }));
      setBusy("Sending home");
      const fee = await readContract(config, { address: d.adapter, abi: adapterAbi, functionName: "quoteRedeem", args: [d.vault, b, me], chainId: BASE });
      const corr = ("0x" + Array.from(crypto.getRandomValues(new Uint8Array(32)), (x) => x.toString(16).padStart(2, "0")).join("")) as Hex;
      const rc = await run(BASE, () => writeContract(config, { address: d.adapter, abi: adapterAbi, functionName: "redeemOneClick", args: [d.vault, b, me, corr], value: (fee * BigInt(12)) / BigInt(10), chainId: BASE }));
      let msg: Hex | null = null;
      for (const l of rc.logs) {
        try { const e = decodeEventLog({ abi: adapterAbi, data: l.data, topics: l.topics }); if (e.eventName === "RedeemSent") msg = e.args.messageId; } catch {}
      }
      logAct({ label: `Redeem ${fmt(b, 18)} b${R} to Robinhood Chain`, chainId: BASE, hash: rc.transactionHash, msg: msg ?? undefined });
      setOut({ hash: rc.transactionHash, msg }); s.refetch();
      showTx({ title: `${fmt(b, 18)} b${R} redeemed`, detail: `${d.label} · burned → CCIP to Robinhood Chain`, chainId: BASE, hash: rc.transactionHash, msg: msg ?? undefined, note: `${T} is released to your wallet on Robinhood Chain when CCIP delivers (${IS_MAIN ? "~15–40 min" : "~15–25 min on testnet"}).` });
    } catch (e) {
      setErr(reason(e));
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <PageHead k={`Portfolio · ${NET}`} title="What you have working." sub={`Read live from ${d.label} and Robinhood Chain for the connected wallet.`} />
      <DestPicker />
      <div className="grid grid-cols-2 gap-px border border-rule bg-rule sm:grid-cols-4">
        {[
          [`bv${R} held`, total.toLocaleString("en-US", { maximumFractionDigits: 4 })],
          ["Value at relayed price", usd(total * px)],
          ["USDC borrowed", usd(debt)],
          [`${T} on Robinhood Chain`, fmt(s.tsla, 18)],
        ].map(([a, b]) => (
          <div key={a} className="bg-forest p-4 sm:p-6"><div className="text-sm text-sage">{a}</div><div className="mt-2 font-serif text-3xl text-cream-hi sm:text-4xl">{b}</div></div>
        ))}
      </div>

      <h2 className="mb-4 mt-14 font-serif text-2xl text-cream-hi">Vault position</h2>
      {total === 0 ? (
        <div className="border border-rule p-8 text-sage">Nothing in the vault yet. <a href="/app" className="link-u text-cream-hi">Make your first deposit</a>. A deposit in flight shows up here once CCIP delivers.</div>
      ) : (
        <div className="overflow-x-auto border border-rule">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="text-left text-moss"><tr className="border-b border-rule">{["Receipt", "Chain", "In wallet", "As collateral", "Debt", ""].map((h) => <th key={h} className="px-5 py-3 font-normal">{h}</th>)}</tr></thead>
            <tbody>
              <tr className="hover:bg-forest-2">
                <td className="px-5 py-4 font-medium text-cream-hi">bv{R}</td>
                <td className="px-5 py-4 text-cream">{d.label}</td>
                <td className="px-5 py-4 text-cream">{wallet.toLocaleString("en-US", { maximumFractionDigits: 4 })}</td>
                <td className="px-5 py-4 text-cream">{coll.toLocaleString("en-US", { maximumFractionDigits: 4 })}</td>
                <td className="px-5 py-4 text-cream">{usd(debt)}</td>
                <td className="px-5 py-4 text-right">
                  {debt > 0 ? <a href="/app/borrow" className="link-u text-cream-hi">Repay first</a>
                    : <button disabled={!!busy} onClick={redeem} className="link-u text-cream-hi disabled:opacity-50">{busy ?? `Redeem to ${T}`}</button>}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
      {err && <div className="mt-4 break-words border border-rust/50 px-4 py-3 font-mono text-xs text-rust">{err}</div>}
      {out && (
        <p className="mt-4 text-sm text-sage">
          Sent. {T} is released on Robinhood Chain when CCIP delivers ({IS_MAIN ? "~15–40 min" : "~15–25 min on testnet"}).{" "}
          <a href={txUrl(BASE, out.hash)} target="_blank" rel="noreferrer" className="link-u text-copper">tx ↗</a>
          {out.msg && <> · <a href={ccipUrl(out.msg)} target="_blank" rel="noreferrer" className="link-u text-copper">CCIP ↗</a></>}
        </p>
      )}

      <h2 className="mb-4 mt-14 font-serif text-2xl text-cream-hi">Activity <span className="text-base text-moss">· on-chain, both chains</span></h2>
      <ul className="divide-y divide-rule border border-rule text-sm">
        {chain.isLoading && <li className="p-5 text-sage">Reading Robinhood Chain and {d.label}…</li>}
        {chain.data && chain.data.items.length === 0 && <li className="p-5 text-sage">No on-chain activity for this wallet yet.</li>}
        {chain.data?.items.slice(0, 20).map((a) => (
          <li key={a.hash + a.kind} className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5">
            <span className="text-cream-hi">
              {a.label}
              {a.status === "in-flight" && <span className="ml-2 border border-copper px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-copper">In flight</span>}
              <span className="text-sage"> · {chainName(a.chainId)}{a.at ? ` · ${new Date(a.at).toLocaleString()}` : ""}</span>
            </span>
            <span className="flex gap-4 font-mono text-xs">
              <a href={txUrl(a.chainId, a.hash)} target="_blank" rel="noreferrer" className="link-u text-copper">tx ↗</a>
              {a.msg && <a href={ccipUrl(a.msg)} target="_blank" rel="noreferrer" className="link-u text-copper">CCIP ↗</a>}
            </span>
          </li>
        ))}
        {(chain.isError || (chain.data?.failed.length ?? 0) > 0) && <li className="p-5 text-xs text-moss">Explorer for {chain.data?.failed.map(chainName).join(", ") || "one chain"} did not answer · showing what loaded.</li>}
      </ul>
      {local.length > 0 && !chain.data?.items.length && (
        <p className="mt-3 text-xs text-moss">Just sent: {local[0].label} · <a href={txUrl(local[0].chainId, local[0].hash)} target="_blank" rel="noreferrer" className="link-u text-copper">tx ↗</a> (explorers index within a minute)</p>
      )}
    </>
  );
}
