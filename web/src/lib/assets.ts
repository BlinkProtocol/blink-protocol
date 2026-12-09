"use client";
// Stock tickers Blink routes. Per-chain addresses come from assets.<net>.gen.ts (generated from contracts/deployments/<net>).
// A ticker is selectable on a chain only when its contracts are deployed there (mainnet: only after its two-way e2e pass); TSLA is the fallback.
import { useSyncExternalStore } from "react";
import { ASSET_META, POS } from "./assets.data";
import { IS_MAIN } from "./net";

export { POS };

type Addr = `0x${string}`;
export type AssetMeta = {
  ticker: string;
  name: string;
  rh: string; // token on Robinhood Chain that BlinkLockbox holds
  official: boolean; // false = Blink testnet stand-in (e.g. tANT), not a Robinhood token
  mainnetToken?: string; // official Robinhood token on mainnet when the testnet one is a stand-in
};
export type Pos = { receipt: string; vault: string; relay: string; market: string; deployBlock: number; e2e: "two-way" | "in" | "" };
export type Asset = AssetMeta & { rh: Addr; token: string };

export const ASSETS: Asset[] = ASSET_META.map((a) => ({ ...a, rh: a.rh as Addr, token: a.official ? a.ticker : `t${a.ticker}` }));
export const DEFAULT_ASSET = ASSETS[0];
export const assetBy = (t: string) => ASSETS.find((a) => a.ticker === t);
export const posOf = (chainKey: string, ticker: string): Pos | undefined => {
  const p = POS[chainKey]?.[ticker];
  // mainnet: a ticker opens on a chain only after its own two-way end-to-end run
  return p && (!IS_MAIN || p.e2e === "two-way") ? p : undefined;
};
/** Tickers deployed on `chainKey`, registry order. */
export const assetsOn = (chainKey: string) => ASSETS.filter((a) => posOf(chainKey, a.ticker));
/** Tickers with a two-way end-to-end pass on at least one chain (safe to name in public copy). */
export const VERIFIED = ASSETS.filter((a) => Object.values(POS).some((c) => c[a.ticker]?.e2e === "two-way"));

const KEY = "blink-asset";
let cur: string | null = null;
const subs = new Set<() => void>();
export function setAsset(t: string) {
  cur = t;
  try { localStorage.setItem(KEY, t); } catch {}
  subs.forEach((f) => f());
}
export function useAssetTicker(): string {
  return useSyncExternalStore(
    (f) => { subs.add(f); return () => subs.delete(f); },
    () => { if (cur === null) { try { cur = localStorage.getItem(KEY) ?? ""; } catch { cur = ""; } } return cur; },
    () => "",
  );
}
