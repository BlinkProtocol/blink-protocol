// Landing data, derived from the registries (never hand-typed): live chains, live tickers, contract census.
import { LIVE } from "@/lib/dests";
import { ASSETS, posOf } from "@/lib/assets";
import { CHAINS } from "@/components/chains";

export type LiveChain = { key: string; name: string; label: string; id: number; explorer: string; tickers: string[] };

/** Live destination chains with the tickers open on each (assets data + LISTED override via posOf). */
export const LIVE_CHAINS: LiveChain[] = LIVE.map((d) => ({
  key: d.key, name: d.name, label: d.label, id: d.id, explorer: d.explorer,
  tickers: ASSETS.filter((a) => posOf(d.key, a.ticker)).map((a) => a.ticker),
}));

/** Rail chains that are not live yet (Solana excluded from the landing). */
export const SOON_CHAINS: string[] = CHAINS.filter((c) => c.status !== "Live" && c.name !== "Solana").map((c) => c.name);

export type LiveTicker = { ticker: string; name: string; token: string; chains: string[] };
export const LIVE_TICKERS: LiveTicker[] = ASSETS.map((a) => ({
  ticker: a.ticker, name: a.name, token: a.token,
  chains: LIVE_CHAINS.filter((c) => c.tickers.includes(a.ticker)).map((c) => c.label),
})).filter((t) => t.chains.length > 0);

export const RH_TX = "https://robinhoodchain.blockscout.com/tx/";
export const ETA = "~15-40 min";
export const ROUTE_CAP = "50 / day";
