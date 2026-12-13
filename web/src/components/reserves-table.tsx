"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { erc20Abi } from "viem";
import { useReadContracts } from "wagmi";
import { Scramble } from "./fx";
import { Providers } from "./providers";
import { lockboxAbi } from "@/lib/abi";
import { A } from "@/lib/onchain";
import { RH } from "@/lib/wagmi";
import { RH_NAME } from "@/lib/net";
import { LIVE } from "@/lib/dests";
import { ASSETS, posOf, type Asset } from "@/lib/assets";
import { COMING, LAUNCH_LIVE } from "@/lib/stocks";
import { StockLogo } from "./stock-logo";

const f = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 4 });
const num = (v: unknown) => (typeof v === "bigint" ? Number(v) / 1e18 : undefined);

// A ticker is listed once it has a two-way pass on any Live chain; the rest stay "Coming soon".
const liveOn = (a: Asset) => LIVE.filter((d) => posOf(d.key, a.ticker));
const ON = ASSETS.filter((a) => liveOn(a).length > 0);
const SOON = ASSETS.filter((a) => liveOn(a).length === 0);

function Row({ a, open, onToggle }: { a: Asset; open: boolean; onToggle: () => void }) {
  const dests = LIVE.filter((d) => posOf(d.key, a.ticker));
  const q = useReadContracts({
    contracts: [
      { address: A.lockbox, abi: lockboxAbi, functionName: "locked", args: [a.rh], chainId: RH },
      { address: A.lockbox, abi: lockboxAbi, functionName: "outstanding", args: [a.rh], chainId: RH },
      { address: A.lockbox, abi: lockboxAbi, functionName: "inFlight", args: [a.rh], chainId: RH },
      { address: A.lockbox, abi: lockboxAbi, functionName: "isSolvent", args: [a.rh], chainId: RH },
      { address: a.rh, abi: erc20Abi, functionName: "balanceOf", args: [A.lockbox], chainId: RH },
    ],
    query: { refetchInterval: 15_000 },
  });
  const supply = useReadContracts({
    contracts: dests.map((d) => ({ address: posOf(d.key, a.ticker)!.receipt as `0x${string}`, abi: erc20Abi, functionName: "totalSupply" as const, chainId: d.id as typeof RH })),
    query: { refetchInterval: 15_000, enabled: open },
  });
  const d = q.data;
  const locked = num(d?.[0]?.result), out = num(d?.[1]?.result), flight = num(d?.[2]?.result), bal = num(d?.[4]?.result);
  const solvent = d?.[3]?.result as boolean | undefined;
  const sup = supply.data;
  const minted = sup && sup.every((r) => r.status === "success") ? sup.reduce((t, r) => t + (num(r.result) ?? 0), 0) : undefined;
  const ready = locked !== undefined && out !== undefined && flight !== undefined;
  const base = Math.max(locked ?? 0, (out ?? 0) + (flight ?? 0), 1e-18);
  const pctOut = ready ? ((out ?? 0) / base) * 100 : 0;
  const pctFl = ready ? ((flight ?? 0) / base) * 100 : 0;
  const status = !ready ? (q.isError ? "RPC unreachable" : "Reading…") : solvent ? "Backed" : "Shortfall";

  return (
    <>
      <button onClick={onToggle} className="relative grid w-full grid-cols-4 border-b border-rule px-5 py-4 text-left text-sm">
        {open && <motion.span layoutId="rsel" className="absolute inset-0 border-l-2 border-copper bg-forest-2" />}
        <span className="relative flex items-center gap-3 font-serif text-lg text-cream-hi"><StockLogo ticker={a.ticker} size={28} />{a.token}{!a.official && <span className="ml-2 align-middle font-mono text-[10px] uppercase tracking-widest text-moss">stand-in</span>}</span>
        <span className="relative text-right tabular-nums text-sage">{ready ? <Scramble text={f(locked!)} /> : "—"}</span>
        <span className="relative text-right tabular-nums text-sage">{ready ? <Scramble text={f(out! + flight!)} delay={200} /> : "—"}</span>
        <span className={`relative text-right ${status === "Shortfall" ? "text-rust" : "text-copper"}`}>{status}</span>
      </button>
      {open && (
        <div className="border-b border-rule p-5">
          <div className="flex justify-between gap-4 text-xs text-moss"><span>{a.token} · locked in BlinkLockbox on Robinhood Chain</span><span className="font-mono text-cream">{ready ? f(locked!) : "—"}</span></div>
          <div className="relative mt-2 h-3 w-full bg-rule">
            <motion.div className="absolute inset-y-0 left-0 bg-sage" animate={{ width: `${pctOut}%` }} transition={{ type: "spring", stiffness: 120, damping: 20 }} />
            <motion.div className="absolute inset-y-0 bg-copper" animate={{ left: `${pctOut}%`, width: `${pctFl}%` }} transition={{ type: "spring", stiffness: 120, damping: 20 }} />
          </div>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs">
            <span className="text-sage">■ outstanding {ready ? f(out!) : "—"}</span>
            <span className="text-copper">■ in-flight {ready ? f(flight!) : "—"}</span>
            <span className="text-moss">□ headroom {ready ? f(Math.max(0, locked! - out! - flight!)) : "—"}</span>
          </div>
          <dl className="mt-5 grid grid-cols-1 gap-px border border-rule bg-rule text-xs sm:grid-cols-3">
            {[
              ["Lockbox token balance", bal === undefined ? "—" : f(bal)],
              [dests.length > 1 ? `b${a.ticker} supply · ${dests.length} chains` : `b${a.ticker} supply on ${dests[0]?.name ?? "—"}`, minted === undefined ? "—" : f(minted)],
              ["isSolvent()", solvent === undefined ? "—" : String(solvent)],
            ].map(([k, v]) => (
              <div key={k} className="bg-forest px-4 py-3"><dt className="text-moss">{k}</dt><dd className="mt-1 font-mono text-cream-hi">{v}</dd></div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-moss">
            Live from {RH_NAME} and {dests.map((x) => x.label).join(", ")} · refreshes every 15 s.
            {!a.official && ` ${a.token} is a Blink testnet stand-in for ${a.ticker} (${a.name}), not a Robinhood token.`}
          </p>
        </div>
      )}
    </>
  );
}

/** Live reserves per ticker: BlinkLockbox counters on Robinhood Chain vs bTICKER supply summed over its Live destinations. Needs WagmiProvider above. */
export function ReservesTable({ preview }: { preview?: number }) {
  const [open, setOpen] = useState<string | null>(ON[0]?.ticker ?? null);
  const [all, setAll] = useState(!preview);
  const rest = [...SOON.map((a) => ({ ticker: a.ticker, label: a.token, name: a.name })), ...COMING.map((c) => ({ ticker: c.ticker, label: c.ticker, name: c.name }))];
  const total = ON.length + rest.length;
  const shown = all ? rest : rest.slice(0, Math.max(0, (preview ?? total) - ON.length));
  return (
    <div className="border border-rule">
      <div className="grid grid-cols-4 border-b border-rule px-5 py-3 text-xs text-moss">
        <span>Ticker</span><span className="text-right">Locked</span><span className="text-right">Receipts</span><span className="text-right">Status</span>
      </div>
      {ON.map((a) => <Row key={a.ticker} a={a} open={open === a.ticker} onToggle={() => setOpen((o) => (o === a.ticker ? null : a.ticker))} />)}
      {shown.map((a) => (
        <div key={a.ticker} className="grid grid-cols-4 border-b border-rule px-5 py-4 text-sm last:border-b-0">
          <span className={`flex min-w-0 items-center gap-3 font-serif text-lg ${LAUNCH_LIVE.has(a.ticker) ? "text-cream-hi" : "text-cream-hi/60"}`}><StockLogo ticker={a.ticker} size={28} dim={!LAUNCH_LIVE.has(a.ticker)} /><span className="truncate">{a.label} <span className="font-sans text-xs text-moss">{a.name}</span></span></span><span className="text-right text-moss/60">—</span><span className="text-right text-moss/60">—</span>
          {LAUNCH_LIVE.has(a.ticker)
            ? <span className="text-right font-mono text-[10px] uppercase tracking-widest text-copper">Live</span>
            : <span className="text-right font-mono text-[10px] uppercase tracking-widest text-moss">Coming soon</span>}
        </div>
      ))}
      {preview && total > preview && (
        <button onClick={() => setAll((v) => !v)} aria-expanded={all} className="flex w-full items-center justify-between border-t border-rule px-5 py-4 text-sm text-cream-hi hover:text-copper">
          <span>{all ? "Show less" : `See all ${total} stocks`}</span>
          <span className="font-mono text-xs text-moss">{all ? "−" : `+${total - preview}`}</span>
        </button>
      )}
    </div>
  );
}

/** Same table for pages outside the app shell (landing). */
export function ReservesTableLive({ preview }: { preview?: number }) {
  return <Providers><ReservesTable preview={preview} /></Providers>;
}
