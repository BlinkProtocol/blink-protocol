"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { decodeEventLog, maxUint256, pad, parseUnits, toHex, erc20Abi, type Hex } from "viem";
import { getPublicClient, readContract, writeContract } from "wagmi/actions";
import { adapterAbi, senderAbi } from "@/lib/abi";
import { config, RH, type ChainId } from "@/lib/wagmi";
import { IS_MAIN } from "@/lib/net";
import type { AssetDest } from "@/lib/onchain";
import { showTx } from "@/components/tx-popup";
import { A, ccipUrl, logAct, reason, run, sleep, txUrl } from "@/lib/onchain";

type Live = "wait" | "live" | "done" | "fail";
const steps = (to: string, t: string, r: string) => [
  { l: "Approve", d: `Let BlinkSender move your ${t}. Once per token.`, where: "Robinhood Chain" },
  { l: "Sign & lock", d: `One signature. ${t} enters BlinkLockbox and the CCIP message leaves.`, where: "BlinkSender" },
  { l: "Carry", d: `CCIP finalises the source block and delivers. ${IS_MAIN ? "Usually ~15–40 min." : "Testnet takes ~15–25 min."}`, where: "CCIP" },
  { l: "Mint & vault", d: `BlinkAdapter mints b${r} and deposits it to BlinkVault for you.`, where: to },
];

export function DepositModal({ open, onClose, amt, address, allowance, onDone, dest }: {
  dest: AssetDest; open: boolean; onClose: () => void; amt: string; address: `0x${string}`; allowance?: bigint; onDone: () => void;
}) {
  const [st, setSt] = useState<Live[]>(["wait", "wait", "wait", "wait"]);
  const [err, setErr] = useState<string | null>(null);
  const [lockTx, setLockTx] = useState<string | null>(null);
  const [msgId, setMsgId] = useState<Hex | null>(null);
  const [shares, setShares] = useState<bigint | null>(null);
  const [started, setStarted] = useState(false);
  const still = !!useReducedMotion();
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const D = dest.id as ChainId;
  const T = dest.asset.token;
  const R = dest.asset.ticker;
  const STEPS = steps(dest.label, T, R);
  const mark = (i: number, v: Live) => setSt((s) => s.map((x, j) => (j === i ? v : x)));

  async function go() {
    setStarted(true); setErr(null);
    const amount = parseUnits(amt || "0", 18);
    let i = 0;
    try {
      mark(0, "live");
      if ((allowance ?? BigInt(0)) < amount) {
        await run(RH, () => writeContract(config, { address: dest.asset.rh, abi: erc20Abi, functionName: "approve", args: [A.sender, maxUint256], chainId: RH }));
      }
      mark(0, "done"); i = 1;

      mark(1, "live");
      const p = { vault: dest.vault, beneficiary: pad(address), amount, minimumShares: BigInt(0), packedFlags: BigInt(0), corrId: toHex(crypto.getRandomValues(new Uint8Array(32))) } as const;
      const [fee] = await readContract(config, { address: A.sender, abi: senderAbi, functionName: "quoteDeposit", args: [dest.selector, p], chainId: RH });
      const rc = await run(RH, () => writeContract(config, { address: A.sender, abi: senderAbi, functionName: "depositOneClick", args: [dest.asset.rh, dest.selector, p], value: (fee * BigInt(12)) / BigInt(10), chainId: RH }));
      let id: Hex | null = null;
      for (const l of rc.logs) {
        try { const e = decodeEventLog({ abi: senderAbi, data: l.data, topics: l.topics }); if (e.eventName === "MessageSent") id = e.args.messageId; } catch {}
      }
      setLockTx(rc.transactionHash); setMsgId(id);
      logAct({ label: `Deposit ${amt} ${T} to ${dest.name}`, chainId: RH, hash: rc.transactionHash, msg: id ?? undefined });
      mark(1, "done"); i = 2; mark(2, "live"); onDone();
      showTx({ title: `${amt} ${T} locked`, detail: `Robinhood Chain · BlinkLockbox → CCIP to ${dest.label}`, chainId: RH, hash: rc.transactionHash, msg: id ?? undefined, note: `bv${R} lands on ${dest.name} when CCIP delivers (${IS_MAIN ? "~15–40 min" : "~15–25 min on testnet"}).` });

      if (!id) throw new Error("No CCIP message id in receipt");
      const pc = getPublicClient(config, { chainId: D });
      const from = (await pc.getBlockNumber()) - BigInt(dest.id === 10143 ? 400 : 50);
      while (alive.current) {
        const [ok, bad] = await Promise.all([
          pc.getContractEvents({ address: dest.adapter, abi: adapterAbi, eventName: "OneClickCompleted", args: { messageId: id }, fromBlock: from }),
          pc.getContractEvents({ address: dest.adapter, abi: adapterAbi, eventName: "MessageFailed", args: { messageId: id }, fromBlock: from }),
        ]);
        if (ok.length) {
          mark(2, "done"); mark(3, "done"); setShares(ok[0].args.shares ?? null); onDone();
          logAct({ label: `Delivered ${amt} ${T} as bv${R}`, chainId: D, hash: ok[0].transactionHash, msg: id });
          showTx({ title: `Delivered on ${dest.name}`, detail: `${amt} b${R} minted and deposited · you hold bv${R}`, chainId: D, hash: ok[0].transactionHash, msg: id });
          return;
        }
        if (bad.length) { mark(2, "done"); i = 3; throw new Error(`Delivered but stored as failed: ${String(bad[0].args.reason)} · refund available`); }
        await sleep(15_000);
      }
    } catch (e) {
      mark(i, "fail"); setErr(reason(e));
    }
  }

  const done = st[3] === "done";
  const flying = st[2] === "live";
  const busy = started && !done && !err && !flying;
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/60 p-4 sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => !busy && onClose()}>
          <motion.div role="dialog" aria-modal aria-label="Bridge" onClick={(e) => e.stopPropagation()} className="w-full max-w-lg border border-rule-strong bg-forest" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }} transition={{ ease: [0.22, 1, 0.36, 1], duration: 0.45 }}>
            <div className="flex items-center justify-between border-b border-rule px-6 py-4">
              <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-copper">{done ? "Complete" : err ? "Stopped" : flying ? "In flight" : started ? "Check wallet" : "Review"}</span>
              <button onClick={onClose} disabled={busy} className="text-sage hover:text-cream-hi disabled:opacity-30" aria-label="Close">✕</button>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-3 gap-px border border-rule bg-rule text-sm">
                {[["You lock", `${amt} ${T}`], ["You receive", `${amt} bv${R}`], ["On", dest.label]].map(([a, b]) => (
                  <div key={a} className="bg-forest p-3"><div className="text-moss">{a}</div><div className="mt-1 font-medium text-cream-hi">{b}</div></div>
                ))}
              </div>
              <p className="mt-3 text-xs text-moss">{`bv${R} is a vault receipt, not ${T} and not an official Robinhood token.`}{dest.asset.official ? "" : ` ${T} itself is a Blink testnet stand-in for ${dest.asset.ticker}, not a Robinhood token.`} You pay gas on Robinhood Chain plus a small CCIP fee in ETH.</p>
              <ol className="mt-6 grid grid-cols-4" aria-label="Bridge progress">
                {STEPS.map((s, i) => {
                  const v = st[i];
                  return (
                    <li key={s.l} className="relative flex flex-col items-center text-center" aria-current={v === "live" ? "step" : undefined}>
                      {i < STEPS.length - 1 && (
                        <span className="absolute left-1/2 top-3 h-px w-full bg-rule" aria-hidden>
                          <motion.span className="block h-px bg-copper" initial={false} animate={{ width: v === "done" ? "100%" : "0%" }} transition={{ duration: still ? 0 : 0.6, ease: [0.22, 1, 0.36, 1] }} />
                        </span>
                      )}
                      <span className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full border bg-forest text-[11px] ${v === "done" ? "border-copper !bg-copper text-forest" : v === "fail" ? "border-rust text-rust" : v === "live" ? "border-copper text-copper" : "border-rule-strong text-moss"}`}>
                        {v === "done" ? "✓" : v === "fail" ? "!" : i + 1}
                        {v === "live" && !still && <motion.span className="absolute inset-[-5px] rounded-full border border-copper" animate={{ opacity: [0.8, 0], scale: [0.85, 1.25] }} transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }} aria-hidden />}
                      </span>
                      <span className={`mt-2 text-xs font-medium sm:text-sm ${v === "wait" ? "text-moss" : "text-cream-hi"}`}>{s.l}</span>
                      <span className="font-mono text-[9px] uppercase tracking-widest text-moss">{s.where}</span>
                    </li>
                  );
                })}
              </ol>
              <div className="mt-5 border-t border-rule pt-4 text-sm text-sage" aria-live="polite">
                {(() => { const k = Math.max(0, st.findIndex((x) => x === "live" || x === "fail")); const j = st.every((x) => x === "done") ? 3 : st.some((x) => x !== "wait") ? k : 0; return <><span className="text-cream-hi">{STEPS[j].l}.</span> {STEPS[j].d}</>; })()}
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs">
                  {lockTx && <a href={txUrl(RH, lockTx)} target="_blank" rel="noreferrer" className="link-u text-copper">lock tx {lockTx.slice(0, 10)}… ↗</a>}
                  {msgId && <a href={ccipUrl(msgId)} target="_blank" rel="noreferrer" className="link-u text-copper">CCIP {msgId.slice(0, 10)}… ↗</a>}
                  {shares !== null && <span className="text-copper">+{(Number(shares / BigInt(10 ** 15)) / 1e6).toLocaleString("en-US", { maximumFractionDigits: 4 })} bv{R}</span>}
                </div>
              </div>
              {err && <div className="mt-5 break-words border border-rust/50 px-4 py-3 font-mono text-xs text-rust">{err}</div>}
              {!started && <button onClick={go} className="mt-6 w-full bg-cream py-3.5 text-sm font-medium text-forest hover:bg-copper">Sign once</button>}
              {err && <button onClick={go} className="mt-4 w-full border border-rule-strong py-3.5 text-sm text-cream-hi hover:border-copper">Try again</button>}
              {flying && <div className="mt-6 text-center font-mono text-xs uppercase tracking-widest text-copper">Safe to close · it lands on its own</div>}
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
