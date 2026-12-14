"use client";
// Bridge UI pieces for /app Deposit: chain monograms, route preview strip, recent bridges table.
import { formatUnits } from "viem";
import { useReadContract } from "wagmi";
import { senderAbi } from "@/lib/abi";
import { RH } from "@/lib/wagmi";
import { RH_NAME } from "@/lib/net";
import { A, ccipUrl, txUrl, chainName, fmt, useActivity, useChainActivity, type AssetDest } from "@/lib/onchain";

const MONO: Record<string, string> = {
  "Robinhood Chain": "RH", Base: "B", Arbitrum: "AR", Ethereum: "E", Polygon: "PO", Avalanche: "AV", "BNB Chain": "BN",
  Monad: "MO", HyperEVM: "HY", "0G": "0G", "Bittensor EVM": "TA", Solana: "SO",
};

/** Small custom monogram per chain (palette only, not an official logo). */
export function ChainMark({ name, size = 22, dim = false }: { name: string; size?: number; dim?: boolean }) {
  const m = MONO[name] ?? name.slice(0, 2).toUpperCase();
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden className={`shrink-0 ${dim ? "opacity-50" : ""}`}>
      <rect x="1" y="1" width="22" height="22" rx="11" fill="none" stroke="var(--color-copper, #c8814a)" strokeWidth="1.2" />
      <text x="12" y="12.5" textAnchor="middle" dominantBaseline="middle" fontSize={m.length > 1 ? 8.5 : 11} fontFamily="ui-monospace, monospace" fill="currentColor">{m}</text>
    </svg>
  );
}

/** Remaining BlinkSender route capacity for today (capacity minus used, reset once the window has passed). */
function useRouteLeft(dest: AssetDest, enabled: boolean) {
  const q = useReadContract({ address: A.sender, abi: senderAbi, functionName: "routes", args: [dest.asset.rh, dest.selector], chainId: RH, query: { enabled, refetchInterval: 30_000 } });
  if (!q.data) return { left: undefined as bigint | undefined, cap: undefined as bigint | undefined, error: q.isError };
  const [, on, cap, used, start, win] = q.data as readonly [string, boolean, bigint, bigint, bigint, number];
  if (!on) return { left: BigInt(0), cap, error: false };
  const now = BigInt(Math.floor(q.dataUpdatedAt / 1000));
  const reset = now >= start + BigInt(win);
  return { left: reset ? cap : cap > used ? cap - used : BigInt(0), cap, error: false };
}

export function RoutePreview({ out, dest, amt, fee, feeUnit, eta, live }: { out: boolean; dest: AssetDest; amt: string; fee?: bigint; feeUnit: string; eta: string; live: boolean }) {
  const R = dest.asset.ticker;
  const t = dest.asset.token;
  const cap = useRouteLeft(dest, out && live);
  const hops = out ? [RH_NAME, "CCIP", dest.label] : [dest.label, "CCIP", RH_NAME];
  const cells: [string, string][] = [
    ["Fee", fee === undefined ? "—" : `${Number(formatUnits(fee, 18)).toLocaleString("en-US", { maximumFractionDigits: 6 })} ${feeUnit}`],
    ["ETA", eta],
    ["Route left today", !out ? "No cap on the way home" : cap.left === undefined ? (cap.error ? "Unavailable" : "Reading…") : `${fmt(cap.left, 18)} of ${fmt(cap.cap, 18)} ${t}`],
    ["You get", out ? `${amt || "0"} bv${R} (1:1 receipt)` : `${amt || "0"} ${t} on ${RH_NAME}`],
  ];
  return (
    <div className="mt-8 border-y border-rule py-4" aria-label="Route preview">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 font-mono text-xs">
        <span className="border border-copper px-1.5 py-0.5 text-[10px] uppercase tracking-[0.18em] text-copper">Bridge</span>
        {hops.map((h, i) => (
          <span key={h + i} className="flex items-center gap-3">
            {i > 0 && <span className="h-px w-6 bg-rule-strong sm:w-10" aria-hidden />}
            <span className="flex items-center gap-1.5 text-cream-hi">{h !== "CCIP" && <ChainMark name={h} size={16} />}{h}</span>
          </span>
        ))}
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-x-8 gap-y-3 font-mono text-xs sm:grid-cols-4">
        {cells.map(([a, b]) => (
          <div key={a} className="min-w-0"><dt className="uppercase tracking-[0.16em] text-moss">{a}</dt><dd className="mt-1 break-words text-cream-hi">{b}</dd></div>
        ))}
      </dl>
    </div>
  );
}

const BRIDGE = /^(Deposit|Redeem|Delivered)/;
type Row = { label: string; chainId: number; hash: string; msg?: string; at: number; status?: string };

export function RecentBridges({ user }: { user?: string }) {
  const local = useActivity();
  const chain = useChainActivity(user);
  const seen = new Set<string>();
  const rows: Row[] = [...local.filter((a) => BRIDGE.test(a.label)), ...(chain.data?.items ?? []).filter((a) => a.kind !== "claim")]
    .sort((a, b) => b.at - a.at)
    .filter((a) => (seen.has(a.hash) ? false : (seen.add(a.hash), true)))
    .slice(0, 5);
  return (
    <section className="mt-12" aria-label="Recent bridges">
      <h2 className="font-mono text-[11px] uppercase tracking-[0.2em] text-copper">Recent bridges</h2>
      {rows.length === 0 ? (
        <p className="mt-3 border-t border-rule pt-3 text-sm text-moss">{user ? "No bridges from this wallet yet." : "Connect a wallet to see your bridges."}</p>
      ) : (
        <table className="mt-3 w-full table-fixed border-t border-rule text-left text-sm">
          <thead className="font-mono text-[10px] uppercase tracking-[0.16em] text-moss">
            <tr><th className="py-2 font-normal">What</th><th className="hidden w-36 py-2 font-normal sm:table-cell">Chain</th><th className="w-20 py-2 font-normal sm:w-24">When</th><th className="w-24 py-2 text-right font-normal">Links</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.hash} className="border-t border-rule">
                <td className="truncate py-2.5 pr-3 text-cream-hi">{r.label}{r.status === "in-flight" && <span className="ml-2 font-mono text-[10px] uppercase tracking-widest text-copper">in flight</span>}</td>
                <td className="hidden py-2.5 text-sage sm:table-cell">{chainName(r.chainId)}</td>
                <td className="py-2.5 font-mono text-xs text-moss">{ago(r.at)}</td>
                <td className="py-2.5 text-right font-mono text-xs">
                  <a href={txUrl(r.chainId, r.hash)} target="_blank" rel="noreferrer" className="link-u text-copper">tx</a>
                  {r.msg && <> · <a href={ccipUrl(r.msg)} target="_blank" rel="noreferrer" className="link-u text-copper">CCIP</a></>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

function ago(at: number) {
  const s = Math.max(0, Math.round((Date.now() - at) / 1000));
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))} min`;
  if (s < 86400) return `${Math.round(s / 3600)} h`;
  return `${Math.round(s / 86400)} d`;
}
