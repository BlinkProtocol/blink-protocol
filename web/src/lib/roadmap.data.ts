// Roadmap and changelog data: the ONE file to edit. /roadmap, the landing teaser and /roadmap/feed.xml all read it.
// Shipped dates are UTC and come from git history (private repo + public blink-oss) and
// contracts/deployments/mainnet/*.e2e.json "passed". Copy rules: one plain sentence per body, no em dashes,
// name only chains that are already live, users get Blink receipts (never "the official token").

export const PRODUCTS = ["Bridge", "Chains", "Stock tokens", "Credit", "Security", "Web", "Open source"] as const;
export type Product = (typeof PRODUCTS)[number];

export type RoadmapItem = {
  /** YYYY-MM-DD (UTC) */
  date: string;
  title: string;
  product: Product;
  body: string;
  status: "shipped" | "planned";
};

export const FOOTNOTE = "Dates are targets, not promises.";

export const ITEMS: RoadmapItem[] = [
  // ---- Shipped (real; source in the comment) ----
  // git 3a8718e "feat: mainnet deploy" 2026-12-08 19:15 UTC
  { date: "2026-12-08", status: "shipped", product: "Chains", title: "Mainnet contracts deployed", body: "The Lockbox and sender went live on Robinhood Chain, with adapters, vaults and receipts on Base, Ethereum, Arbitrum One, Avalanche C-Chain and Monad." },
  // contracts/deployments/mainnet/{base,arbitrum,avalanche,monad,ethereum}.e2e.json passed 2026-12-08T19:16Z to 19:39Z
  { date: "2026-12-08", status: "shipped", product: "Bridge", title: "TSLA round trip proven on mainnet", body: "A TSLA deposit and redemption passed on all five destinations: locked on Robinhood Chain, a Blink receipt on arrival, and the token released back home." },
  // git 1d5c2e1 "feat(web): link Blink on X" 2026-12-09 06:59 UTC
  { date: "2026-12-09", status: "shipped", product: "Web", title: "Blink on X", body: "Launches and proofs are posted at @blinkprotocoll, linked from the site header and footer." },
  // blink-oss 99c63e5 "chore: open-source release" 2026-12-09 07:05 UTC
  { date: "2026-12-09", status: "shipped", product: "Open source", title: "Open-source release", body: "The contracts and the web app are public on GitHub under the MIT License, with a security policy." },
  // git bd6f210 "feat(web): open Arbitrum + Avalanche ..." 2026-12-09 13:45 UTC
  { date: "2026-12-09", status: "shipped", product: "Chains", title: "Arbitrum One and Avalanche C-Chain open", body: "Deposits to Arbitrum One and Avalanche C-Chain opened in the app, and the deposit form gained a flip to send receipts home." },
  // git 7e530be "feat(web): list AMZN, PLTR, NFLX, AMD, ANT as live on mainnet" 2026-12-09 13:51 UTC
  { date: "2026-12-09", status: "shipped", product: "Stock tokens", title: "AMZN, PLTR, NFLX, AMD and ANT listed", body: "Five more stock tokens opened on Base, Arbitrum One and Avalanche C-Chain, with ANT deposit-only because it has no price feed." },
  // git 60ab024 "feat(web): announce Monad on mainnet" 2026-12-09 18:21 UTC
  { date: "2026-12-09", status: "shipped", product: "Chains", title: "Monad opens", body: "Monad joined the live destinations in the app, after its TSLA round trip passed on the 8th." },
  // git 94b178a "feat(web): /proof deployment proof page" 2026-12-14 09:58 UTC
  { date: "2026-12-14", status: "shipped", product: "Security", title: "Deployment proof page", body: "Every contract, its deploy transaction and live on-chain checks are listed on one page at /proof." },
  // git ee42ff7 "feat(web): 3D bridge landing ..." 2026-12-14 16:00 UTC
  { date: "2026-12-14", status: "shipped", product: "Web", title: "3D bridge landing", body: "The landing shows the route in 3D, with the Lockbox, the CCIP rail, one vault per live chain and real Lockbox activity." },
  // git ee42ff7 "... bridge UI on /app ..." 2026-12-14 16:00 UTC
  { date: "2026-12-14", status: "shipped", product: "Bridge", title: "Route preview before you sign", body: "The app shows the route and its live capacity from the sender before you sign, and lists your recent bridges." },
  // blink-oss 5e17e32 "docs: ... publish Dec 2026 security review" 2026-12-17 19:49 UTC
  { date: "2026-12-17", status: "shipped", product: "Security", title: "Security review published", body: "The December review, Slither plus a manual pass, is public in the repository with its open findings." },
  // blink-oss a0b99bb + 7bbd1a0 "roadmap page" / "docs: add roadmap" 2026-12-28 17:00 UTC
  { date: "2026-12-28", status: "shipped", product: "Web", title: "Public roadmap", body: "This page and ROADMAP.md in the repository show what has shipped and what comes next." },
  // blink-promo out/opensource/blink-open-source-16x9.mp4 rendered 2026-12-28 17:19 UTC (no commit; file date)
  { date: "2026-12-28", status: "shipped", product: "Open source", title: "Open-source video", body: "A short video walks through the public code: the reserve check, the one-click deposit and the refund path for a failed message." },

  // ---- Planned ----
  // TENTATIVE: confirm with PM. Dates are placeholder Mondays for Jan to Mar 2027.
  { date: "2027-01-04", status: "planned", product: "Security", title: "Admin moved to a Safe multisig", body: "Contract admin roles move from a single deployer key to a Safe multisig." },
  { date: "2027-01-11", status: "planned", product: "Bridge", title: "Bridge history in Portfolio", body: "Portfolio lists each deposit and redemption you made, with its CCIP status and explorer links." },
  { date: "2027-01-18", status: "planned", product: "Chains", title: "One more EVM destination", body: "One more EVM chain gets the adapter, vaults and a two-way mainnet test before it opens." },
  { date: "2027-01-18", status: "planned", product: "Stock tokens", title: "First batch of new stock tokens", body: "The first tickers from the coming list get contracts, a two-way mainnet test and a row in Reserves." },
  { date: "2027-01-25", status: "planned", product: "Bridge", title: "Route caps raised as volume grows", body: "Daily caps per route go up in steps as real volume grows, and each change can be read on-chain." },
  { date: "2027-02-01", status: "planned", product: "Credit", title: "Price relays live", body: "A relayer feeds stock prices to the credit markets so collateral can be valued on-chain." },
  { date: "2027-02-08", status: "planned", product: "Credit", title: "USDC liquidity in the credit markets", body: "USDC is supplied to the credit markets so there is cash to borrow." },
  { date: "2027-02-15", status: "planned", product: "Credit", title: "Borrow USDC against bvTICKER (guarded launch)", body: "Borrowing opens with low caps and the launch LTV, and widens only as the markets hold up." },
  { date: "2027-02-15", status: "planned", product: "Security", title: "External audit kickoff", body: "An outside firm starts reviewing the Lockbox, sender, adapter and credit market contracts." },
  { date: "2027-02-22", status: "planned", product: "Stock tokens", title: "Second batch of new stock tokens", body: "More tickers from the coming list are deployed and tested the same way as the first batch." },
  { date: "2027-03-01", status: "planned", product: "Bridge", title: "Lockbox v2 with the review fixes", body: "A new Lockbox applies the December review fixes, including state updates before every payout." },
  { date: "2027-03-08", status: "planned", product: "Open source", title: "Developer docs for integrators", body: "Docs explain how to read receipts, vaults and routes so other apps can build on Blink." },
  { date: "2027-03-15", status: "planned", product: "Security", title: "Audit report published", body: "The external audit report and our fixes are published in the open-source repository." },
  { date: "2027-03-22", status: "planned", product: "Chains", title: "More destinations", body: "More EVM chains open, each one after a two-way mainnet test." },
];
