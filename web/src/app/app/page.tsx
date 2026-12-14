"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { decodeEventLog, formatUnits, pad, parseAbi, parseUnits, zeroAddress, type Hex } from "viem";
import { useReadContract } from "wagmi";
import { readContract, writeContract } from "wagmi/actions";
import { Faucets, NeedWallet, PageHead } from "@/components/app-shell";
import { DepositModal } from "@/components/deposit-modal";
import { CHAINS } from "@/components/chains";
import { ChainMark, RecentBridges, RoutePreview } from "@/components/bridge-ui";
import { DESTS, LIVE } from "@/lib/dests";
type Dir = "out" | "home";
import { StockLogo } from "@/components/stock-logo";
import { showTx } from "@/components/tx-popup";
import { adapterAbi, receiptAbi, senderAbi, vaultAbi } from "@/lib/abi";
import { ASSETS, setAsset } from "@/lib/assets";
import { COMING, LAUNCH_LIVE } from "@/lib/stocks";
import { config, RH, type ChainId } from "@/lib/wagmi";
import { IS_MAIN, NET, RH_NAME } from "@/lib/net";
import { A, assetsOn, ccipUrl, fmt, logAct, reason, run as runTx, setDest, sharesToAssets, txUrl, usd, useBlinkState, useDest } from "@/lib/onchain";

const dripAbi = parseAbi(["function drip()"]);
const ETA = IS_MAIN ? "~15–40 min" : "~15–25 min";

export default function Deposit() {
  const dest = useDest();
  const s = useBlinkState(dest);
  const [dir, setDir] = useState<Dir>("out");
  const [chain, setChainRaw] = useState(dest.name);
  const setChain = (n: string) => { setChainRaw(n); if (CHAINS.find((c) => c.name === n)?.status === "Live") setDest(n); };
  const [amt, setAmt] = useState("0.01");
  const [open, setOpen] = useState(false);
  const [run, setRun] = useState(0);
  const close = useCallback(() => setOpen(false), []);
  const T = dest.asset;
  const t = T.token;
  const R = T.ticker;
  const D = dest.id as ChainId;
  const out = dir === "out";

  let wei = BigInt(0);
  try { wei = parseUnits(amt || "0", 18); } catch {}
  const n = Number(amt) || 0;
  const live = CHAINS.find((c) => c.name === chain)?.status === "Live";

  // what the wallet can send in each direction
  const homeMax = (s.bTsla ?? BigInt(0)) + (sharesToAssets(s.shares) ?? BigInt(0));
  const max = out ? s.tsla : s.address ? homeMax : undefined;

  // live CCIP fee for the chosen direction
  const me = s.address ?? zeroAddress;
  const qOut = useReadContract({
    address: A.sender, abi: senderAbi, functionName: "quoteDeposit", chainId: RH,
    args: [dest.selector, { vault: dest.vault, beneficiary: pad(me), amount: wei > BigInt(0) ? wei : BigInt(1), minimumShares: BigInt(0), packedFlags: BigInt(0), corrId: pad("0x01") }],
    query: { enabled: out && live, refetchInterval: 30_000 },
  });
  const qHome = useReadContract({
    address: dest.adapter, abi: adapterAbi, functionName: "quoteRedeem", chainId: D,
    args: [dest.vault, wei > BigInt(0) ? wei : BigInt(1), me],
    query: { enabled: !out && live, refetchInterval: 30_000 },
  });
  const fee = out ? (qOut.data ? qOut.data[0] : undefined) : (qHome.data as bigint | undefined);
  const feeUnit = out ? "ETH" : dest.id === 43114 || dest.id === 43113 ? "AVAX" : dest.id === 143 || dest.id === 10143 ? "MON" : "ETH";

  const noGas = out ? s.ethRh !== undefined && s.ethRh === BigInt(0) : s.ethBase !== undefined && s.ethBase === BigInt(0);
  const err = !live ? `${chain} is coming soon`
    : wei <= BigInt(0) ? "Enter an amount"
    : max === undefined ? (out && s.rhError ? `${RH_NAME} RPC unreachable · retrying` : "Reading balance…")
    : wei > max ? `More than your ${out ? t : `bv${R}`} balance`
    : noGas ? `No gas on ${out ? RH_NAME : dest.label}`
    : null;

  // ---- home direction: bv<T> -> b<T> -> burn + CCIP -> <T> released on Robinhood Chain ----
  const [busy, setBusy] = useState<string | null>(null);
  const [hErr, setHErr] = useState<string | null>(null);
  const [sent, setSent] = useState<{ hash: string; msg: Hex | null } | null>(null);
  async function sendHome() {
    if (!s.address) return;
    const who = s.address;
    setHErr(null); setSent(null);
    try {
      let have = await readContract(config, { address: dest.receipt, abi: receiptAbi, functionName: "balanceOf", args: [who], chainId: D });
      if (have < wei) {
        setBusy("Leaving the vault");
        const need = await readContract(config, { address: dest.vault, abi: vaultAbi, functionName: "previewWithdraw", args: [wei - have], chainId: D });
        const sh = await readContract(config, { address: dest.vault, abi: vaultAbi, functionName: "balanceOf", args: [who], chainId: D });
        await runTx(D, () => writeContract(config, { address: dest.vault, abi: vaultAbi, functionName: "redeem", args: [need > sh ? sh : need, who, who], chainId: D }));
        have = await readContract(config, { address: dest.receipt, abi: receiptAbi, functionName: "balanceOf", args: [who], chainId: D });
      }
      const b = have < wei ? have : wei;
      if (b === BigInt(0)) throw new Error("Nothing to send home");
      setBusy(`Approving b${R}`);
      await runTx(D, () => writeContract(config, { address: dest.receipt, abi: receiptAbi, functionName: "approve", args: [dest.adapter, b], chainId: D }));
      setBusy("Sending home");
      const q = await readContract(config, { address: dest.adapter, abi: adapterAbi, functionName: "quoteRedeem", args: [dest.vault, b, who], chainId: D });
      const corr = ("0x" + Array.from(crypto.getRandomValues(new Uint8Array(32)), (x) => x.toString(16).padStart(2, "0")).join("")) as Hex;
      const rc = await runTx(D, () => writeContract(config, { address: dest.adapter, abi: adapterAbi, functionName: "redeemOneClick", args: [dest.vault, b, who, corr], value: (q * BigInt(12)) / BigInt(10), chainId: D }));
      let msg: Hex | null = null;
      for (const l of rc.logs) {
        try { const e = decodeEventLog({ abi: adapterAbi, data: l.data, topics: l.topics }); if (e.eventName === "RedeemSent") msg = e.args.messageId; } catch {}
      }
      logAct({ label: `Redeem ${fmt(b, 18)} b${R} to ${RH_NAME}`, chainId: D, hash: rc.transactionHash, msg: msg ?? undefined });
      setSent({ hash: rc.transactionHash, msg }); s.refetch();
      showTx({ title: `${fmt(b, 18)} b${R} sent home`, detail: `${dest.label} · burned → CCIP to ${RH_NAME}`, chainId: D, hash: rc.transactionHash, msg: msg ?? undefined, note: `${t} is released to your wallet on ${RH_NAME} when CCIP delivers (${ETA}).` });
    } catch (e) {
      setHErr(reason(e));
    } finally {
      setBusy(null);
    }
  }

  // ---- testnet stand-in faucet ----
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

  const sideRH = (
    <Side
      label={out ? "From" : "To"}
      chain={<span className="text-cream-hi">{RH_NAME}</span>}
      right={out ? <>Bal {fmt(s.tsla, 18)} <button onClick={() => s.tsla !== undefined && setAmt(formatUnits(s.tsla, 18))} className="ml-2 text-copper underline-offset-4 hover:underline">Max</button></> : null}
      token={<TokenPick ticker={R} label={t} destKey={dest.key} destName={dest.name} sub={T.official ? T.name : "testnet stand-in"} />}
      amount={out ? <AmountInput value={amt} onChange={setAmt} /> : <Echo value={amt} />}
      note={out ? (s.price ? `≈ ${usd(n * s.price)} at the relayed price` : null) : `${t} is released from BlinkLockbox`}
    />
  );
  const sideDest = (
    <Side
      label={out ? "To" : "From"}
      chain={<ChainPick value={chain} onChange={setChain} />}
      right={!out ? <>Bal {fmt(homeMax, 18)} <button onClick={() => setAmt(formatUnits(homeMax, 18))} className="ml-2 text-copper underline-offset-4 hover:underline">Max</button></> : null}
      token={<span className="flex items-center gap-3"><StockLogo ticker={R} size={34} /><span className="font-serif text-2xl text-cream-hi">bv{R}</span></span>}
      amount={out ? <Echo value={amt} /> : <AmountInput value={amt} onChange={setAmt} />}
      note={`Blink vault receipt, redeemable 1:1 for ${t}. Not ${t} itself.`}
    />
  );

  return (
    <>
      <PageHead k={`Bridge · one click · ${NET}`} title="Bridge a stock token into a vault." sub={`Lock a Robinhood stock token on ${RH_NAME} and receive a 1:1 Blink vault receipt (bv${R}) on the chain you pick. Flip the direction to bridge it home. ${IS_MAIN ? "Live contracts, official stock tokens. Start small." : "Live contracts, test assets."}`} />

      <div className="max-w-3xl">
        <>
          {out ? sideRH : sideDest}
          <div className="relative my-2 flex items-center">
            <span className="h-px flex-1 bg-rule" />
            <button
              onClick={() => { setDir(out ? "home" : "out"); setSent(null); setHErr(null); }}
              className="mx-4 flex h-12 w-12 items-center justify-center rounded-full border border-rule-strong text-cream-hi hover:border-copper hover:text-copper"
              aria-label={out ? "Flip: bridge home to Robinhood Chain" : "Flip: bridge out to a vault"}
              title={out ? "Flip direction: bridge home" : "Flip direction: bridge out"}
            >
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden><path d="M8 4v15M8 19l-4-4M8 19l4-4M16 20V5M16 5l-4 4M16 5l4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
            <span className="h-px flex-1 bg-rule" />
          </div>
          {out ? sideDest : sideRH}

          <dl className="mt-8 grid grid-cols-2 gap-x-8 gap-y-2 border-t border-rule pt-5 font-mono text-xs sm:grid-cols-4">
            {[
              ["Rate", `1 ${t} = 1 bv${R} unit`],
              ["Receipt", `bv${R} on ${dest.label}`],
              ["Signatures", out ? ((s.tslaAllowance ?? BigInt(0)) >= wei && wei > BigInt(0) ? "1" : "2 · first approve") : "2–3 · vault, approve, send"],
            ].map(([a, b]) => (
              <div key={a}><dt className="uppercase tracking-[0.16em] text-moss">{a}</dt><dd className="mt-1 text-cream-hi">{b}</dd></div>
            ))}
          </dl>

          <RoutePreview out={out} dest={dest} amt={amt} fee={fee} feeUnit={feeUnit} eta={ETA} live={live} />

          <div className="mt-6">
            {!s.address ? <NeedWallet /> : out ? (
              <button disabled={!!err} onClick={() => { setRun((r) => r + 1); setOpen(true); }} className="w-full bg-cream py-5 text-base font-medium text-forest hover:bg-copper disabled:cursor-not-allowed disabled:bg-rule disabled:text-moss">{err ?? `Bridge ${amt} ${t} to ${dest.name}`}</button>
            ) : (
              <button disabled={!!err || !!busy} onClick={sendHome} className="w-full bg-cream py-5 text-base font-medium text-forest hover:bg-copper disabled:cursor-not-allowed disabled:bg-rule disabled:text-moss">{busy ? `${busy} · check wallet` : err ?? `Bridge ${amt} bv${R} home to ${RH_NAME}`}</button>
            )}
            {!out && (s.collateral ?? BigInt(0)) > BigInt(0) && <p className="mt-3 text-xs text-moss">{fmt(sharesToAssets(s.collateral), 18)} bv{R} is posted as collateral. Withdraw it on <a href="/app/borrow" className="link-u text-cream-hi">Borrow</a> first to send it home.</p>}
            {hErr && <div className="mt-4 break-words border border-rust/50 px-4 py-3 font-mono text-xs text-rust">{hErr}</div>}
            {sent && (
              <p className="mt-4 text-sm text-sage">
                Sent. {t} is released on {RH_NAME} when CCIP delivers ({ETA}).{" "}
                <a href={txUrl(D, sent.hash)} target="_blank" rel="noreferrer" className="link-u text-copper">tx ↗</a>
                {sent.msg && <> · <a href={ccipUrl(sent.msg)} target="_blank" rel="noreferrer" className="link-u text-copper">CCIP ↗</a></>}
              </p>
            )}
          </div>
        </>

        {!T.official && (
          <div id="tant" className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-4 text-xs text-sage">
            <span>{t} is a Blink testnet stand-in for {R} ({T.name}). It is not a Robinhood token and has no value.</span>
            <button disabled={dripping} onClick={drip} className="link-u shrink-0 text-copper disabled:opacity-50">{dripping ? "Check wallet…" : dripErr === "COOLDOWN" ? "Claimed today" : `Claim 5 ${t}`}</button>
            {dripErr && dripErr !== "COOLDOWN" && <span className="w-full font-mono text-rust">{dripErr}</span>}
          </div>
        )}
        <RecentBridges user={s.address} />
        <div className="mt-8"><Faucets /></div>
      </div>
      {s.address && <DepositModal key={run} open={open} onClose={close} amt={amt} address={s.address} allowance={s.tslaAllowance} onDone={s.refetch} dest={dest} />}
    </>
  );
}

function Side({ label, chain, right, token, amount, note }: { label: string; chain: React.ReactNode; right: React.ReactNode; token: React.ReactNode; amount: React.ReactNode; note: React.ReactNode }) {
  return (
    <section className="py-4">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div className="flex items-baseline gap-3"><span className="font-mono text-[11px] uppercase tracking-[0.2em] text-copper">{label}</span><span className="font-serif text-xl">{chain}</span></div>
        {right && <div className="font-mono text-xs text-moss">{right}</div>}
      </div>
      <div className="mt-4 flex items-center justify-between gap-4">
        {token}
        {amount}
      </div>
      {note && <div className="mt-2 text-right text-xs text-moss">{note}</div>}
    </section>
  );
}

function AmountInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <input
      inputMode="decimal"
      aria-label="Amount"
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/[^0-9.]/g, ""))}
      className="w-full min-w-0 border-b border-rule bg-transparent pb-1 text-right font-serif text-5xl text-cream-hi outline-none focus:border-copper sm:text-6xl"
    />
  );
}
function Echo({ value }: { value: string }) {
  return <span className="min-w-0 truncate text-right font-serif text-5xl text-cream-hi/70 sm:text-6xl">{value || "0"}</span>;
}

/** Popover list, closes on outside click or Escape. */
function usePop() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", off); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", off); document.removeEventListener("keydown", esc); };
  }, [open]);
  return { open, setOpen, ref };
}

function TokenPick({ ticker, label, sub, destKey, destName }: { ticker: string; label: string; sub: string; destKey: string; destName: string }) {
  const { open, setOpen, ref } = usePop();
  const onChain = assetsOn(destKey);
  return (
    <div ref={ref} className="relative shrink-0">
      <button onClick={() => setOpen(!open)} aria-haspopup="listbox" aria-expanded={open} className="flex items-center gap-3 text-left hover:text-copper">
        <StockLogo ticker={ticker} size={34} />
        <span><span className="block font-serif text-2xl leading-none text-cream-hi">{label} <span className="text-base text-moss">▾</span></span><span className="text-xs text-moss">{sub}</span></span>
      </button>
      {open && (
        <ul role="listbox" className="absolute left-0 top-full z-40 mt-3 max-h-[420px] w-[300px] overflow-y-auto border border-rule-strong bg-forest">
          {ASSETS.map((a) => {
            const on = onChain.some((x) => x.ticker === a.ticker);
            return (
              <li key={a.ticker}>
                <button role="option" aria-selected={a.ticker === ticker} disabled={!on} onClick={() => { setAsset(a.ticker); setOpen(false); }} className={`flex w-full items-center gap-3 px-4 py-2.5 text-left ${on ? "hover:bg-forest-2" : "cursor-not-allowed opacity-55"} ${a.ticker === ticker ? "text-copper" : "text-cream-hi"}`}>
                  <StockLogo ticker={a.ticker} size={26} dim={!on} />
                  <span className="flex-1">{a.token} <span className="text-xs text-moss">{a.name}</span></span>
                  {!on && <span className="font-mono text-[9px] uppercase tracking-widest text-moss">Soon on {destName}</span>}
                </button>
              </li>
            );
          })}
          {COMING.map((c) => (
            <li key={c.ticker} className="flex cursor-not-allowed items-center gap-3 px-4 py-2.5 opacity-55">
              <StockLogo ticker={c.ticker} size={26} dim />
              <span className="flex-1 text-cream-hi">{c.ticker} <span className="text-xs text-moss">{c.name}</span></span>
              <span className={`font-mono text-[9px] uppercase tracking-widest ${LAUNCH_LIVE.has(c.ticker) ? "text-copper" : "text-moss"}`}>{LAUNCH_LIVE.has(c.ticker) ? "Live" : "Soon"}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ChainPick({ value, onChange }: { value: string; onChange: (n: string) => void }) {
  const { open, setOpen, ref } = usePop();
  const count = (name: string) => {
    const d = DESTS.find((x) => x.name === name);
    return d && LIVE.includes(d) ? assetsOn(d.key).length : 0;
  };
  return (
    <div ref={ref} className="relative inline-block">
      <button onClick={() => setOpen(!open)} aria-haspopup="listbox" aria-expanded={open} className="inline-flex items-center gap-2 text-cream-hi hover:text-copper"><ChainMark name={value} size={20} />{value} <span className="text-base text-moss">▾</span></button>
      {open && (
        <ul role="listbox" aria-label="Destination chain" className="absolute left-0 top-full z-40 mt-3 grid w-[min(456px,calc(100vw-3rem))] grid-cols-2 gap-px border border-rule-strong bg-rule font-sans text-sm sm:grid-cols-3">
          {CHAINS.map((c) => {
            const isLive = c.status === "Live";
            const n = count(c.name);
            const tag = isLive ? "Live" : "Soon";
            return (
              <li key={c.name} className="bg-forest">
                <button role="option" aria-selected={c.name === value} onClick={() => { onChange(c.name); setOpen(false); }} className={`flex w-full items-start gap-2.5 px-3 py-3 text-left hover:bg-forest-2 ${c.name === value ? "text-copper" : "text-cream-hi"}`}>
                  <ChainMark name={c.name} size={24} dim={!isLive} />
                  <span className="min-w-0">
                    <span className="block truncate leading-tight">{c.name}</span>
                    <span className="mt-1 block font-mono text-[9px] uppercase tracking-widest"><span className={isLive ? "text-copper" : "text-moss"}>{tag}</span>{isLive && <span className="text-moss"> · {n} {n === 1 ? "token" : "tokens"}</span>}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
