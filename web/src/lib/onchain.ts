"use client";
// Live wiring: addresses, tx runner, revert-reason decoding, wallet state reads, activity log.
import { useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { BaseError, ContractFunctionRevertedError, erc20Abi, formatUnits, hexToString, zeroAddress, type Hash, type Hex } from "viem";
import { useBalance, useConnection, useReadContracts } from "wagmi";
import { getConnection, switchChain, waitForTransactionReceipt } from "wagmi/actions";
import { marketAbi, relayAbi, vaultAbi } from "./abi";
import { config, RH, type ChainId } from "./wagmi";
import { DEFAULT_DEST, DESTS, LIVE, destByName, destById, type Dest } from "./dests";
import { assetBy, assetsOn, DEFAULT_ASSET, posOf, useAssetTicker, type Asset } from "./assets";
import { IS_MAIN } from "./net";

// Robinhood Chain side (source). Per-destination addresses live in ./dests.
// Source of truth: contracts/deployments/mainnet/rh.json (mainnet), contracts/deployments.testnet.txt (testnet).
const RH_ADDR = IS_MAIN
  ? { tsla: "0x322F0929c4625eD5bAd873c95208D54E1c003b2d", lockbox: "0x58BB4620Cb7eAb15754Ace1528FE3de3770a7364", sender: "0x4dd72eC8EFe9A43dCB6d9541F217ec65baeFA604" }
  : { tsla: "0xC9f9c86933092BbbfFF3CCb4b105A4A94bf3Bd4E", lockbox: "0x9E70c6E56FbFe9B2a3497EBa0b2f24265aBd1e8e", sender: "0xE5750Aa2a0Aa3a54C28f327f80250DC3cF1a0d24" };
export const A = {
  ...(RH_ADDR as { tsla: `0x${string}`; lockbox: `0x${string}`; sender: `0x${string}` }),
  adapter: DEFAULT_DEST.adapter,
  receipt: DEFAULT_DEST.receipt, // bTSLA
  vault: DEFAULT_DEST.vault, // bvTSLA
  relay: DEFAULT_DEST.relay,
  market: DEFAULT_DEST.market,
  usdc: DEFAULT_DEST.usdc,
};
export const DEC = { tsla: 18, shares: 21, usdc: 6, price: 8 } as const;

export const RH_EXPLORER = IS_MAIN ? "https://robinhoodchain.blockscout.com" : "https://explorer.testnet.chain.robinhood.com";
export const txUrl = (chainId: number, hash: string) => `${chainId === RH ? RH_EXPLORER : destById(chainId)?.explorer}/tx/${hash}`;
export const ccipUrl = (id: string) => `https://ccip.chain.link/msg/${id}`;
export const chainName = (id: number) => (id === RH ? "Robinhood Chain" : destById(id)?.label ?? `Chain ${id}`);

// ---------------- selected destination (shared by deposit, borrow, portfolio; kept in this browser) ----------------
const DKEY = "blink-dest";
let destName: string | null = null;
const dsubs = new Set<() => void>();
export function setDest(name: string) {
  destName = name;
  try { localStorage.setItem(DKEY, name); } catch {}
  dsubs.forEach((f) => f());
}
export type AssetDest = Dest & { asset: Asset };
/** `d` with receipt / vault / relay / market swapped to `ticker`'s contracts on that chain (TSLA when not deployed there). */
export function withAsset(d: Dest, ticker: string): AssetDest {
  const p = posOf(d.key, ticker);
  const a = p ? assetBy(ticker) : undefined;
  if (!p || !a) return { ...d, asset: DEFAULT_ASSET };
  return { ...d, asset: a, receipt: p.receipt as `0x${string}`, vault: p.vault as `0x${string}`, relay: p.relay as `0x${string}`, market: p.market as `0x${string}` };
}
/** Selected destination + selected ticker (falls back to Base / TSLA). Only Live chains are selectable for actions. */
export function useDest(): AssetDest {
  const t = useAssetTicker();
  return withAsset(useChain(), t || DEFAULT_ASSET.ticker);
}
export { assetsOn };
function useChain(): Dest {
  const name = useSyncExternalStore(
    (f) => { dsubs.add(f); return () => dsubs.delete(f); },
    () => { if (destName === null) { try { destName = localStorage.getItem(DKEY) ?? ""; } catch { destName = ""; } } return destName; },
    () => "",
  );
  const d = destByName(name);
  return d && LIVE.includes(d) ? d : DEFAULT_DEST;
}
export { DESTS };

// faucets for chains not yet announced are hidden with them; mainnet has no faucets (real assets)
const HIDDEN = DESTS.filter((d) => !LIVE.includes(d));
export const FAUCETS = IS_MAIN ? [] : [
  { l: "Stock tokens + ETH on Robinhood Chain", h: "https://faucet.testnet.chain.robinhood.com", d: "Official faucet. 0.01 ETH and test stock tokens (TSLA, AMZN, PLTR, NFLX, AMD) every 24 h." },
  { l: "tANT on Robinhood Chain", h: "/app#tant", d: "Blink testnet stand-in for ANT, not a Robinhood token. Claim 5 per day from the Deposit page." },
  { l: "ETH on Base Sepolia", h: "https://console.optimism.io/faucet", d: "Pays the gas on Base." },
  { l: "ETH on Arbitrum Sepolia", h: "https://faucets.chain.link/arbitrum-sepolia", d: "Pays the gas on Arbitrum." },
  { l: "ETH on Ethereum Sepolia", h: "https://faucets.chain.link/sepolia", d: "Pays the gas on Ethereum." },
  { l: "AVAX on Avalanche Fuji", h: "https://build.avax.network/console/primary-network/faucet", d: "Pays the gas on Avalanche." },
  { l: "MON on Monad testnet", h: "https://faucet.monad.xyz", d: "Pays the gas on Monad. The trip home costs more MON than the other chains." },
  { l: "USDC on Base Sepolia", h: "https://faucet.circle.com", d: "Only needed to repay or to supply the market." },
].filter((f) => !HIDDEN.some((d) => f.l.includes(` on ${d.name}`)));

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
export function useBlinkState(d: AssetDest = withAsset(DEFAULT_DEST, DEFAULT_ASSET.ticker)) {
  const D = d.id as ChainId;
  const { address } = useConnection();
  const u = address ?? zeroAddress;
  // one query per chain so a slow chain never blocks the other
  const rh = useReadContracts({
    contracts: [
      { address: d.asset.rh, abi: erc20Abi, functionName: "balanceOf", args: [u], chainId: RH },
      { address: d.asset.rh, abi: erc20Abi, functionName: "allowance", args: [u, A.sender], chainId: RH },
    ],
    query: { refetchInterval: 10_000, enabled: !!address },
  });
  const base = useReadContracts({
    contracts: [
      { address: d.vault, abi: vaultAbi, functionName: "balanceOf", args: [u], chainId: D },
      { address: d.market, abi: marketAbi, functionName: "collateral", args: [u], chainId: D },
      { address: d.market, abi: marketAbi, functionName: "debtOf", args: [u], chainId: D },
      { address: d.market, abi: marketAbi, functionName: "maxBorrow", args: [u], chainId: D },
      { address: d.usdc, abi: erc20Abi, functionName: "balanceOf", args: [u], chainId: D },
      { address: d.market, abi: marketAbi, functionName: "cash", chainId: D },
      { address: d.relay, abi: relayAbi, functionName: "price", chainId: D },
      { address: d.relay, abi: relayAbi, functionName: "can", args: [2], chainId: D },
      { address: d.market, abi: marketAbi, functionName: "ltvBps", chainId: D },
      { address: d.market, abi: marketAbi, functionName: "liqBps", chainId: D },
      { address: d.receipt, abi: erc20Abi, functionName: "balanceOf", args: [u], chainId: D },
      { address: d.relay, abi: relayAbi, functionName: "updatedAt", chainId: D },
    ],
    query: { refetchInterval: 10_000 },
  });
  const ethRh = useBalance({ address, chainId: RH, query: { enabled: !!address, refetchInterval: 15_000 } });
  const ethBase = useBalance({ address, chainId: D, query: { enabled: !!address, refetchInterval: 15_000 } });
  const pick = (d: typeof base.data | typeof rh.data, i: number) => (d?.[i]?.status === "success" ? d[i].result : undefined);
  const big = (d: typeof base.data | typeof rh.data, i: number) => pick(d, i) as bigint | undefined;
  const b = base.data;
  const gate = pick(b, 7) as readonly [boolean, Hex] | undefined;
  const ltv = pick(b, 8);
  const liq = pick(b, 9);
  const price = big(b, 6);
  return {
    dest: d,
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
/** bv<T> shares -> b<T> assets (vault has a 3-decimal offset and no yield yet, so 1000 shares = 1 asset unit). */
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
