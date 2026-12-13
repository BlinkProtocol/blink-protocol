// Robinhood stock tokens Blink shows as "Coming soon": name + logo only, no contracts yet.
// Tickers and names from the canonical list at docs.robinhood.com/chain/contracts (Robinhood Chain mainnet).
// Logos: public/stocks/<TICKER>.svg, brand marks from Simple Icons (CC0 SVG data), used only to identify the underlying.
export type Stock = { ticker: string; name: string };

export const COMING: Stock[] = [
  { ticker: "NVDA", name: "NVIDIA" },
  { ticker: "AAPL", name: "Apple" },
  { ticker: "GOOGL", name: "Alphabet" },
  { ticker: "META", name: "Meta Platforms" },
  { ticker: "AVGO", name: "Broadcom" },
  { ticker: "COIN", name: "Coinbase" },
  { ticker: "SPCX", name: "SpaceX" },
  { ticker: "UBER", name: "Uber" },
  { ticker: "SHOP", name: "Shopify" },
  { ticker: "PYPL", name: "PayPal" },
  { ticker: "V", name: "Visa" },
  { ticker: "RBLX", name: "Roblox" },
  { ticker: "RDDT", name: "Reddit" },
  { ticker: "NET", name: "Cloudflare" },
];

/** Launch-labelled tickers (PM decision): shown as Live in the lists before their contracts are deployed. Not selectable for deposit until deployed. */
export const LAUNCH_LIVE = new Set(["NVDA", "AAPL", "GOOGL", "META", "AVGO", "COIN", "SPCX", "UBER", "PYPL", "NET"]);
// Live-labelled first, then the rest.
COMING.sort((a, b) => Number(LAUNCH_LIVE.has(b.ticker)) - Number(LAUNCH_LIVE.has(a.ticker)));

/** Logo for an underlying ticker; stand-ins (tANT) use the real company's mark. */
export const logoOf = (ticker: string) => `/stocks/${ticker.replace(/^t(?=[A-Z])/, "")}.svg`;
