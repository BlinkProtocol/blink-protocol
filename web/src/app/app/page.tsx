"use client";
import { useCallback, useState } from "react";
import { formatUnits, parseUnits } from "viem";
import { Faucets, NeedWallet, PageHead } from "@/components/app-shell";
import { DepositModal } from "@/components/deposit-modal";
import { CHAINS } from "@/components/chains";
import { parseAbi } from "viem";
import { writeContract } from "wagmi/actions";
import { showTx } from "@/components/tx-popup";
import { ASSETS, setAsset } from "@/lib/assets";
import { config, RH } from "@/lib/wagmi";
import { IS_MAIN, NET } from "@/lib/net";
import { assetsOn, DEC, fmt, logAct, reason, run as runTx, setDest, usd, useBlinkState, useDest } from "@/lib/onchain";

const dripAbi = parseAbi(["function drip()"]);

export default function Deposit() {
  const dest = useDest();
  const s = useBlinkState(dest);
  const [chain, setChainRaw] = useState(dest.name);
  const setChain = (n: string) => { setChainRaw(n); if (CHAINS.find((c) => c.name === n)?.status === "Live") setDest(n); };
  const [amt, setAmt] = useState("1");
  const [open, setOpen] = useState(false);
  const [run, setRun] = useState(0);
  const close = useCallback(() => setOpen(false), []);
  const T = dest.asset;
  const t = T.token;
  const R = T.ticker;
  const onChain = assetsOn(dest.key);
  const [dripping, setDripping] = useState(false);
  const [dripErr, setDripErr] = useState<string | null>(null);
  async function drip() {
    setDripping(true); setDripErr(null);
    try {
      const rc = await runTx(RH, () => writeContract(config, { address: T.rh, abi: dripAbi, functionName: "drip", chainId: RH }));
      logAct({ label: `Claimed 5 ${t} (testnet stand-in)`, chainId: RH, hash: rc.transactionHash });
      showTx({ title: `5 ${t} claimed`, detail: "Robinhood Chain · Blink testnet stand-in, not a Robinhood token", chainId: RH, hash: rc.transactionHash });
      s.refetch();
    } catch (e) {
      setDripErr(reason(e));
    } finally { setDripping(false); }
  }

  let wei = BigInt(0);
  try { wei = parseUnits(amt || "0", 18); } catch {}
  const n = Number(amt) || 0;
  const live = CHAINS.find((c) => c.name === chain)?.status === "Live";
  const noGas = s.ethRh !== undefined && s.ethRh === BigInt(0);
  const err = !live ? `${chain} is coming soon` : wei <= BigInt(0) ? "Enter an amount" : s.tsla === undefined ? (s.rhError ? "Robinhood Chain RPC unreachable · retrying" : "Reading balance…") : wei > s.tsla ? `More than your ${t} balance` : noGas ? "No ETH for gas on Robinhood Chain" : null;
  const ltv = (s.ltvBps ?? 3500) / 10000;

  return (
    <>
      <PageHead k={`Deposit · one click · ${NET}`} title="Put a stock token to work." sub={`Pick a ticker and a destination. One signature locks the stock token on Robinhood Chain and lands a vault receipt on the chain you pick. ${IS_MAIN ? "Live contracts, official stock tokens. Start small." : "Live contracts, test assets."}`} />
      {!s.address ? <NeedWallet /> : (
        <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr]">
          <div className="space-y-8">
            <div>
              <Label>Ticker on Robinhood Chain</Label>
              <div className="grid grid-cols-2 gap-px border border-rule bg-rule sm:grid-cols-3">
                {ASSETS.map((a) => {
                  const on = onChain.some((x) => x.ticker === a.ticker);
                  const sel = T.ticker === a.ticker;
                  return (
                    <button key={a.ticker} disabled={!on} onClick={() => setAsset(a.ticker)} className={`bg-forest p-4 text-left transition-colors ${sel ? "outline outline-1 -outline-offset-1 outline-copper" : on ? "hover:bg-forest-2" : "cursor-not-allowed opacity-60"}`}>
                      <div className="font-medium text-cream-hi">{a.token} <span className="ml-1 text-xs font-normal text-moss">{a.name}</span></div>
                      {!on ? <div className="font-mono text-[10px] uppercase tracking-widest text-sage">Soon on {dest.name}</div>
                        : sel ? <div className="text-xs text-moss">Bal {fmt(s.tsla, DEC.tsla)}</div>
                        : <div className="text-xs text-moss">{a.official ? "Robinhood stock token" : "Testnet stand-in"}</div>}
                    </button>
                  );
                })}
              </div>
              {!T.official && (
                <div id="tant" className="mt-3 flex flex-wrap items-center justify-between gap-3 border border-rule px-4 py-3 text-xs text-sage">
                  <span>{T.token} is a Blink testnet stand-in for {T.ticker} ({T.name}). It is not a Robinhood token and has no value. On mainnet Blink only accepts the official Robinhood {T.ticker} token.</span>
                  <button disabled={dripping} onClick={drip} className="link-u shrink-0 text-copper disabled:opacity-50">{dripping ? "Check wallet…" : dripErr === "COOLDOWN" ? "Claimed today" : `Claim 5 ${T.token}`}</button>
                  {dripErr && dripErr !== "COOLDOWN" && <span className="w-full font-mono text-rust">{dripErr}</span>}
                </div>
              )}
            </div>
            <div>
              <Label>Destination · 11 chains on the rail</Label>
              <div className="flex flex-wrap gap-2">
                {CHAINS.map((c) => (
                  <button key={c.name} onClick={() => setChain(c.name)} className={`border px-3 py-2 text-sm transition-colors ${chain === c.name ? "border-copper text-copper" : "border-rule text-cream hover:border-rule-strong"}`}>
                    {c.name} <span className="ml-1 font-mono text-[9px] uppercase tracking-widest text-moss">{c.status === "Live" ? "Live" : "Soon"}</span>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <Label>Amount</Label>
              <div className="flex border border-rule focus-within:border-copper">
                <input inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value.replace(/[^0-9.]/g, ""))} className="w-full bg-transparent px-4 py-4 font-serif text-3xl text-cream-hi outline-none" />
                <button onClick={() => s.tsla !== undefined && setAmt(formatUnits(s.tsla, 18))} className="border-l border-rule px-4 text-sm text-copper hover:bg-forest-2">Max</button>
              </div>
            </div>
            <Faucets />
          </div>
          <aside className="h-fit border border-rule lg:sticky lg:top-24">
            <div className="border-b border-rule px-6 py-4 font-mono text-[11px] uppercase tracking-[0.2em] text-moss">Summary · live</div>
            <dl className="divide-y divide-rule text-sm">
              {[
                ["Locked on Robinhood Chain", `${n} ${t}`],
                ["Receipt on " + chain, `${n} b${R} in bv${R}`],
                [`Relayed ${T.ticker} price`, s.price ? usd(s.price) : "—"],
                ["Value at that price", s.price ? usd(n * s.price) : "—"],
                ["Borrow limit", `${ltv * 100}% LTV · ${s.price ? usd(n * s.price * ltv) : "—"}`],
                ["ETH on Robinhood Chain", fmt(s.ethRh, 18, 5)],
                ["Signatures", (s.tslaAllowance ?? BigInt(0)) >= wei && wei > BigInt(0) ? "1" : "2 (first time: approve)"],
              ].map(([a, b]) => (
                <div key={a} className="flex justify-between gap-4 px-6 py-3.5"><dt className="text-sage">{a}</dt><dd className="text-right text-cream-hi">{b}</dd></div>
              ))}
            </dl>
            <div className="p-6">
              <button disabled={!!err} onClick={() => { setRun((r) => r + 1); setOpen(true); }} className="w-full bg-cream py-4 text-sm font-medium text-forest transition-colors hover:bg-copper disabled:cursor-not-allowed disabled:bg-rule disabled:text-moss">{err ?? "Review deposit"}</button>
            </div>
          </aside>
        </div>
      )}
      {s.address && <DepositModal key={run} open={open} onClose={close} amt={amt} address={s.address} allowance={s.tslaAllowance} onDone={s.refetch} dest={dest} />}
    </>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <div className="mb-3 font-mono text-[11px] uppercase tracking-[0.2em] text-moss">{children}</div>;
}
