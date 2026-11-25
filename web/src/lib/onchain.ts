"use client";
// Live testnet wiring: addresses, tx runner, revert-reason decoding, wallet state reads, activity log.
import { useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { BaseError, ContractFunctionRevertedError, erc20Abi, formatUnits, hexToString, zeroAddress, type Hash, type Hex } from "viem";
import { useBalance, useConnection, useReadContracts } from "wagmi";
import { getConnection, switchChain, waitForTransactionReceipt } from "wagmi/actions";
import { marketAbi, relayAbi, vaultAbi } from "./abi";
import { BASE, config, RH, type ChainId } from "./wagmi";

// Source of truth: contracts/deployments.testnet.txt
export const A = {
  tsla: "0xC9f9c86933092BbbfFF3CCb4b105A4A94bf3Bd4E", // official TSLA stock token, Robinhood Chain testnet
  lockbox: "0x9E70c6E56FbFe9B2a3497EBa0b2f24265aBd1e8e",
  sender: "0xE5750Aa2a0Aa3a54C28f327f80250DC3cF1a0d24",
  adapter: "0xF28F1207Ac74924fc857ed9b8D9E55Dc25CC1fD5",
  receipt: "0x4854F35A8dD1C3e0B582D013b99682E2eb558479", // bTSLA
  vault: "0x88A82CC170151bdA35e51D9b8064CB6d6B9De0b1", // bvTSLA
  relay: "0x52d182e2C8A53E74E36760d3dA0391FA4e4E0ee7",
  market: "0xccEbB599a233636158327d7338E81a8eFD3267a0",
  usdc: "0x036CbD53842c5426634e7929541eC2318f3dCF7e", // Circle USDC, Base Sepolia
} as const;
export const BASE_SELECTOR = BigInt("10344971235874465080");
export const DEC = { tsla: 18, shares: 21, usdc: 6, price: 8 } as const;

const EXPLORER: Record<number, string> = { [RH]: "https://explorer.testnet.chain.robinhood.com", [BASE]: "https://sepolia.basescan.org" };
export const txUrl = (chainId: number, hash: string) => `${EXPLORER[chainId]}/tx/${hash}`;
export const ccipUrl = (id: string) => `https://ccip.chain.link/msg/${id}`;
export const chainName = (id: number) => (id === RH ? "Robinhood Chain" : "Base Sepolia");

export const FAUCETS = [
  { l: "TSLA + ETH on Robinhood Chain", h: "https://faucet.testnet.chain.robinhood.com", d: "Official faucet. 0.01 ETH and 5 stock tokens every 24 h." },
  { l: "ETH on Base Sepolia", h: "https://console.optimism.io/faucet", d: "Pays the gas on the destination chain." },
  { l: "USDC on Base Sepolia", h: "https://faucet.circle.com", d: "Only needed to repay or to supply the market." },
];

/** Switch the wallet to `chainId`, send, wait for the receipt. Throws on revert. */
export async function run(chainId: ChainId, write: () => Promise<Hash>) {
  if (getConnection(config).chainId !== chainId) await switchChain(config, { chainId });
  const hash = await write();
  const rc = await waitForTransactionReceipt(config, { hash, chainId });
  if (rc.status !== "success") throw new Error("Transaction reverted");
  return rc;
}

/** Contract reason code (Blink(bytes32) error) or the wallet's short message. Never a bare "failed". */
export function reason(e: unknown): string {
  if (e instanceof BaseError) {
    const r = e.walk((x) => x instanceof ContractFunctionRevertedError);
    if (r instanceof ContractFunctionRevertedError) {
      if (r.data?.errorName === "Blink") return hexToString(r.data.args?.[0] as Hex).replace(/\0+$/, "");
      return r.reason ?? r.shortMessage;
    }
    return e.shortMessage;
  }
  return e instanceof Error ? e.message : "Transaction failed";
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
export const fmt = (v: bigint | undefined, d: number, p = 4) =>
  v === undefined ? "—" : Number(formatUnits(v, d)).toLocaleString("en-US", { maximumFractionDigits: p });
export const usd = (n: number) => "$" + n.toLocaleString("en-US", { maximumFractionDigits: 2 });

/** Everything the app screens need for the connected wallet, refreshed every 10 s. */
export function useBlinkState() {
  const { address } = useConnection();
  const u = address ?? zeroAddress;
  // one query per chain so a slow chain never blocks the other
  const rh = useReadContracts({
    contracts: [
      { address: A.tsla, abi: erc20Abi, functionName: "balanceOf", args: [u], chainId: RH },
      { address: A.tsla, abi: erc20Abi, functionName: "allowance", args: [u, A.sender], chainId: RH },
    ],
    query: { refetchInterval: 10_000, enabled: !!address },
  });
  const base = useReadContracts({
    contracts: [
      { address: A.vault, abi: vaultAbi, functionName: "balanceOf", args: [u], chainId: BASE },
      { address: A.market, abi: marketAbi, functionName: "collateral", args: [u], chainId: BASE },
      { address: A.market, abi: marketAbi, functionName: "debtOf", args: [u], chainId: BASE },
      { address: A.market, abi: marketAbi, functionName: "maxBorrow", args: [u], chainId: BASE },
      { address: A.usdc, abi: erc20Abi, functionName: "balanceOf", args: [u], chainId: BASE },
      { address: A.market, abi: marketAbi, functionName: "cash", chainId: BASE },
      { address: A.relay, abi: relayAbi, functionName: "price", chainId: BASE },
      { address: A.relay, abi: relayAbi, functionName: "can", args: [2], chainId: BASE },
      { address: A.market, abi: marketAbi, functionName: "ltvBps", chainId: BASE },
      { address: A.market, abi: marketAbi, functionName: "liqBps", chainId: BASE },
      { address: A.receipt, abi: erc20Abi, functionName: "balanceOf", args: [u], chainId: BASE },
      { address: A.relay, abi: relayAbi, functionName: "updatedAt", chainId: BASE },
    ],
    query: { refetchInterval: 10_000 },
  });
  const ethRh = useBalance({ address, chainId: RH, query: { enabled: !!address, refetchInterval: 15_000 } });
  const ethBase = useBalance({ address, chainId: BASE, query: { enabled: !!address, refetchInterval: 15_000 } });
  const pick = (d: typeof base.data | typeof rh.data, i: number) => (d?.[i]?.status === "success" ? d[i].result : undefined);
  const big = (d: typeof base.data | typeof rh.data, i: number) => pick(d, i) as bigint | undefined;
  const b = base.data;
  const gate = pick(b, 7) as readonly [boolean, Hex] | undefined;
  const ltv = pick(b, 8);
  const liq = pick(b, 9);
  const price = big(b, 6);
  return {
    address,
    loading: base.isLoading,
    refetch: () => { rh.refetch(); base.refetch(); ethRh.refetch(); ethBase.refetch(); },
    tsla: big(rh.data, 0),
    tslaAllowance: big(rh.data, 1),
    rhError: rh.isError,
    shares: big(b, 0),
    collateral: big(b, 1),
    debt: big(b, 2),
    maxBorrow: big(b, 3),
    usdc: big(b, 4),
    cash: big(b, 5),
    price: price === undefined ? undefined : Number(price) / 1e8,
    priceAt: big(b, 11),
    borrowOk: gate?.[0],
    borrowReason: gate && !gate[0] ? hexToString(gate[1]).replace(/\0+$/, "") : null,
    ltvBps: ltv === undefined ? undefined : Number(ltv),
    liqBps: liq === undefined ? undefined : Number(liq),
    bTsla: big(b, 10),
    ethRh: ethRh.data?.value,
    ethBase: ethBase.data?.value,
  };
}
/** bvTSLA shares -> bTSLA assets (vault has a 3-decimal offset and no yield yet, so 1000 shares = 1 asset unit). */
export const sharesToAssets = (s: bigint | undefined) => (s === undefined ? undefined : s / BigInt(1000));

// ---------------- activity log (real tx hashes, kept in this browser) ----------------
export type Act = { id: string; label: string; chainId: number; hash: string; msg?: string; at: number };
const KEY = "blink-activity-v2";
const NONE: Act[] = [];
let acts: Act[] = NONE;
let loaded = false;
const subs = new Set<() => void>();
function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try { const r = localStorage.getItem(KEY); if (r) acts = JSON.parse(r); } catch {}
}
export function logAct(a: Omit<Act, "id" | "at">) {
  load();
  acts = [{ ...a, id: Math.random().toString(36).slice(2, 9), at: Date.now() }, ...acts].slice(0, 30);
  try { localStorage.setItem(KEY, JSON.stringify(acts)); } catch {}
  subs.forEach((f) => f());
}
export type ChainAct = { kind: string; label: string; chainId: number; hash: string; msg?: string; at: number; status?: "in-flight" | "done" };
/** Activity for `user` read from both chains (via /api/activity). Survives closed tabs and other browsers. */
export function useChainActivity(user?: string) {
  return useQuery({
    queryKey: ["activity", user],
    enabled: !!user,
    refetchInterval: 20_000,
    queryFn: async () => {
      const r = await fetch(`/api/activity?user=${user}`);
      if (!r.ok) throw new Error("activity " + r.status);
      return (await r.json()) as { items: ChainAct[]; failed: number[] };
    },
  });
}

export function useActivity() {
  return useSyncExternalStore(
    (f) => { load(); subs.add(f); return () => subs.delete(f); },
    () => { load(); return acts; },
    () => NONE,
  );
}
