// Generated asset data for the network this build serves. No "use client": safe for route handlers and client code alike.
import * as MAIN from "./assets.mainnet.gen";
import * as TEST from "./assets.testnet.gen";
import { IS_MAIN } from "./net";

export const { ASSET_META, POS } = IS_MAIN ? MAIN : TEST;

// Tickers opened on mainnet by launch decision before their own two-way e2e run (deployed + route + vault checked on-chain
// by add-asset.sh). Every other mainnet ticker opens only after its e2e pass. Empty = e2e-only.
export const LISTED = new Set<string>(["AMZN", "PLTR", "NFLX", "AMD", "ANT"]);
/** Ticker is open (selectable, shown Live) on its chain. Shared by server and client code. */
export const isOpen = (p: { e2e: string } | undefined, ticker: string) =>
  !!p && (!IS_MAIN || p.e2e === "two-way" || LISTED.has(ticker));
