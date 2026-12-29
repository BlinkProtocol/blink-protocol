// Roadmap and changelog data: the ONE file to edit. /roadmap, the landing teaser, /roadmap/feed.xml and the
// repository ROADMAP.md (scripts/gen-roadmap-md.mjs) all read it. Plain module with no imports, so Node can load it.
//
// Rules
// - The roadmap is grouped by version (V1 to V7), never by month. Future items carry NO dates.
// - Shipped entries need `shippedAt` (YYYY-MM-DD, UTC) from git history or contracts/deployments/mainnet/*.e2e.json.
// - `legacyRef` / `legacyTitle` / `legacyTargetAt` keep the old month-based entries traceable (S01-S13, P01-P14).
//   They are hidden metadata: never rendered, never a deadline.
// - Copy: plain sentences, no em dashes, users get Blink receipts (never "the official token"), no partnership
//   claims (CCIP and CRE only as technology), issuers named only as Exploring adapters.
// - In progress only where work has really started (maintainer-confirmed). Never mark undeployed work Shipped.
// Validated at build time by roadmap.validate.ts (unique ids, versions, statuses, shipped dates, legacy coverage).

export const VERSIONS = ["v1", "v2", "v3", "v4", "v5", "v6", "v7"] as const;
export type Version = (typeof VERSIONS)[number];

export const STATUSES = ["shipped", "in_progress", "planned", "exploring", "blocked"] as const;
export type Status = (typeof STATUSES)[number];

export const PRODUCTS = [
  "Bridge", "Chains", "Stock tokens", "Credit", "Security", "Web", "Open source",
  "Vaults", "Routing", "Global equities", "Developer infrastructure",
] as const;
export type Product = (typeof PRODUCTS)[number];

export type RoadmapItem = {
  /** Stable id, used for anchors and feed guids. Shipped ids keep their original date-based form. */
  id: string;
  version: Version;
  status: Status;
  title: string;
  product: Product;
  body: string;
  /** YYYY-MM-DD (UTC), shipped entries only, real evidence only. */
  shippedAt?: string;
  /** Ids of milestones that must land first. */
  dependsOn?: string[];
  /** Hidden: reconciliation label of the old month-based roadmap (S01-S13, P01-P14). */
  legacyRef?: string;
  /** Hidden: the old title, when the milestone was renamed (keeps old deep links working). */
  legacyTitle?: string;
  /** Hidden: the old planned target date. Not a deadline, never rendered. */
  legacyTargetAt?: string;
};

export type Release = {
  id: Version;
  title: string;
  summary: string;
  /** One line under the summary on the site (optional). */
  note?: string;
  /** Release gate, repository ROADMAP.md only. */
  gate: string;
};

export const HEADLINE = "Building the Omnichain Infrastructure for Global Equities.";
export const DESCRIPTION = "From one-click stock bridging to an interconnected network of equity vaults, credit markets, and programmable capital across chains.";
export const VISION = "Any eligible equity. Any supported chain. One connected vault network.";
export const FOOTNOTE =
  "Roadmap milestones are directional and subject to technical readiness, security review, issuer compatibility and network support. Shipped entries reflect completed work; future integrations and asset listings are not yet available unless explicitly marked Shipped.";
export const DATES_NOTE = "Shipped dates are UTC, from the commit history and the mainnet test records.";
export const RECEIPT_NOTE =
  "Users receive a Blink receipt (bTICKER, held as bvTICKER), redeemable 1:1, not a share and not a Robinhood token. Cross-chain messages use Chainlink CCIP as technology; Blink is not affiliated with Robinhood or Chainlink.";

/** The next stock-token batch: configured, not deployed (same tickers as web/src/lib/stocks.ts COMING). */
export const EQUITY_BATCH_1 = ["NVDA", "AAPL", "GOOGL", "META", "AVGO", "COIN", "SPCX", "UBER", "SHOP", "PYPL", "V", "RBLX", "RDDT", "NET"];

export const RELEASES: Release[] = [
  {
    id: "v1",
    title: "The Foundation",
    summary: "One-click cross-chain deposits for tokenized stocks, with vault positions and verifiable reserves on the other side.",
    note: "Five destination networks, six stock tokens (availability varies by route), open-source contracts and on-chain deployment proof.",
    gate: "Represents the documented shipped foundation only, not completion of any future audit, lending or chain milestone.",
  },
  {
    id: "v2",
    title: "The Network Expansion",
    summary: "Expanding Blink's route and equity coverage while strengthening the infrastructure that protects every position.",
    gate: "Release-blocking security findings resolved; multisig roles, migration safety, reserve invariants and withdrawal and recovery behavior verified. Every new route needs a successful deposit and redemption test and public proof. An audit is reported accurately and is not a security guarantee.",
  },
  {
    id: "v3",
    title: "The Credit Layer",
    summary: "Making tokenized equity positions usable as collateral for onchain liquidity.",
    note: "ANT and other assets without validated pricing stay deposit-only. Vault deposits do not earn anything by themselves.",
    gate: "Verified oracle data, funded liquidity, audited risk-critical code, liquidation simulation, bad-debt scenarios, two-way withdrawal and recovery tests, and explicit market eligibility. Cross-chain credit is a later, separately gated capability.",
  },
  {
    id: "v4",
    title: "Global Equity Markets",
    summary: "Extending Blink beyond a single asset source and into international tokenized equity markets.",
    note: "Each issuer keeps separate backing and accounting. Blink never mints unbacked synthetic stock tokens, and receipts are not issuer tokens or share ownership.",
    gate: "Canonical contract addresses, transferable and contract-compatible assets, issuer terms, eligibility constraints, reliable feeds, redemption mechanics, liquidity and an appropriate integration confirmed before any asset is enabled.",
  },
  {
    id: "v5",
    title: "The Omnichain Vault Network",
    summary: "Connecting vault positions across networks so users can move capital without manually repeating the entire bridge-and-deposit flow.",
    note: "Cross-chain operations are asynchronous: pending, retry and refund states stay visible, and no position is ever issued twice.",
    gate: "Proven migration across eligible route pairs with reserve invariants, explicit pending and recovery states, no double issuance and verified round-trip redemption. New VM implementations need their own review and proof.",
  },
  {
    id: "v6",
    title: "Intelligent Capital Routing",
    summary: "Turning user intentions into constrained, observable cross-chain capital movement.",
    note: "No automation bypasses asset policy, route caps, user permissions or reserve checks. No promise of best execution.",
    gate: "Simulation and transaction validation, bounded permissions, enforceable quote constraints, auditable outcomes, failure and recovery checks, and tested permission revocation.",
  },
  {
    id: "v7",
    title: "The Open Equity Network",
    summary: "Making Blink's equity-routing and vault infrastructure available to other applications and developers.",
    note: "Builds on the developer docs delivered in V2.",
    gate: "Stable documented interfaces, security review, verified integration examples, clear eligibility requirements and honest availability reporting. No integration is announced before it is agreed and verified.",
  },
];

export const ITEMS: RoadmapItem[] = [
  // ======== V1 · The Foundation (shipped; source in the comment) ========
  // git 3a8718e "feat: mainnet deploy" 2026-12-08 19:15 UTC
  { id: "2026-12-08-mainnet-contracts-deployed", version: "v1", status: "shipped", shippedAt: "2026-12-08", legacyRef: "S01", product: "Chains", title: "Mainnet contracts deployed", body: "The Lockbox and sender went live on Robinhood Chain, with adapters, vaults and receipts on Base, Ethereum, Arbitrum One, Avalanche C-Chain and Monad." },
  // contracts/deployments/mainnet/{base,arbitrum,avalanche,monad,ethereum}.e2e.json passed 2026-12-08T19:16Z to 19:39Z
  { id: "2026-12-08-tsla-round-trip-proven-on-mainnet", version: "v1", status: "shipped", shippedAt: "2026-12-08", legacyRef: "S02", product: "Bridge", title: "TSLA round trip proven on mainnet", body: "A TSLA deposit and redemption passed on all five destinations: locked on Robinhood Chain, a Blink receipt on arrival, and the token released back home." },
  // git 1d5c2e1 "feat(web): link Blink on X" 2026-12-09 06:59 UTC
  { id: "2026-12-09-blink-on-x", version: "v1", status: "shipped", shippedAt: "2026-12-09", legacyRef: "S03", product: "Web", title: "Blink on X", body: "Launches and proofs are posted at @blinkprotocoll, linked from the site header and footer." },
  // blink-oss 99c63e5 "chore: open-source release" 2026-12-09 07:05 UTC
  { id: "2026-12-09-open-source-release", version: "v1", status: "shipped", shippedAt: "2026-12-09", legacyRef: "S04", product: "Open source", title: "Open-source release", body: "The contracts and the web app are public on GitHub under the MIT License, with a security policy." },
  // git bd6f210 "feat(web): open Arbitrum + Avalanche ..." 2026-12-09 13:45 UTC
  { id: "2026-12-09-arbitrum-one-and-avalanche-c-chain-open", version: "v1", status: "shipped", shippedAt: "2026-12-09", legacyRef: "S05", product: "Chains", title: "Arbitrum One and Avalanche C-Chain open", body: "Deposits to Arbitrum One and Avalanche C-Chain opened in the app, and the deposit form gained a flip to send receipts home." },
  // git 7e530be "feat(web): list AMZN, PLTR, NFLX, AMD, ANT as live on mainnet" 2026-12-09 13:51 UTC
  { id: "2026-12-09-amzn-pltr-nflx-amd-and-ant-listed", version: "v1", status: "shipped", shippedAt: "2026-12-09", legacyRef: "S06", product: "Stock tokens", title: "AMZN, PLTR, NFLX, AMD and ANT listed", body: "Five more stock tokens opened on Base, Arbitrum One and Avalanche C-Chain, with ANT deposit-only because it has no price feed." },
  // git 60ab024 "feat(web): announce Monad on mainnet" 2026-12-09 18:21 UTC
  { id: "2026-12-09-monad-opens", version: "v1", status: "shipped", shippedAt: "2026-12-09", legacyRef: "S07", product: "Chains", title: "Monad opens", body: "Monad joined the live destinations in the app, after its TSLA round trip passed on the 8th." },
  // git 94b178a "feat(web): /proof deployment proof page" 2026-12-14 09:58 UTC
  { id: "2026-12-14-deployment-proof-page", version: "v1", status: "shipped", shippedAt: "2026-12-14", legacyRef: "S08", product: "Security", title: "Deployment proof page", body: "Every contract, its deploy transaction and live on-chain checks are listed on one page at /proof." },
  // git ee42ff7 "feat(web): 3D bridge landing ..." 2026-12-14 16:00 UTC
  { id: "2026-12-14-3d-bridge-landing", version: "v1", status: "shipped", shippedAt: "2026-12-14", legacyRef: "S09", product: "Web", title: "3D bridge landing", body: "The landing shows the route in 3D, with the Lockbox, the CCIP rail, one vault per live chain and real Lockbox activity." },
  // git ee42ff7 "... bridge UI on /app ..." 2026-12-14 16:00 UTC
  { id: "2026-12-14-route-preview-before-you-sign", version: "v1", status: "shipped", shippedAt: "2026-12-14", legacyRef: "S10", product: "Bridge", title: "Route preview before you sign", body: "The app shows the route and its live capacity from the sender before you sign, and lists your recent bridges." },
  // blink-oss 5e17e32 "docs: ... publish Dec 2026 security review" 2026-12-17 19:49 UTC
  { id: "2026-12-17-security-review-published", version: "v1", status: "shipped", shippedAt: "2026-12-17", legacyRef: "S11", product: "Security", title: "Security review published", body: "The December review, Slither plus a manual pass, is public in the repository with its open findings." },
  // blink-oss a0b99bb + 7bbd1a0 "roadmap page" / "docs: add roadmap" 2026-12-28 17:00 UTC
  { id: "2026-12-28-public-roadmap", version: "v1", status: "shipped", shippedAt: "2026-12-28", legacyRef: "S12", product: "Web", title: "Public roadmap", body: "This page and ROADMAP.md in the repository show what has shipped and what comes next." },
  // blink-promo out/opensource/blink-open-source-16x9.mp4 rendered 2026-12-28 17:19 UTC (no commit; file date)
  { id: "2026-12-28-open-source-video", version: "v1", status: "shipped", shippedAt: "2026-12-28", legacyRef: "S13", product: "Open source", title: "Open-source video", body: "A short video walks through the public code: the reserve check, the one-click deposit and the refund path for a failed message." },

  // ======== V2 · The Network Expansion ========
  { id: "safe-multisig-administration", version: "v2", status: "planned", legacyRef: "P01", legacyTitle: "Admin moved to a Safe multisig", legacyTargetAt: "2027-01-04", product: "Security", title: "Safe multisig administration", body: "Privileged protocol operations move from a single deployer key to a multisig-controlled administrative model." },
  { id: "lockbox-v2", version: "v2", status: "planned", legacyRef: "P11", legacyTitle: "Lockbox v2 with the review fixes", legacyTargetAt: "2027-03-01", product: "Bridge", title: "Lockbox V2", body: "A new Lockbox applies the published security-review fixes, including state updates before every payout, and improves payout and reserve-accounting safeguards." },
  { id: "external-security-audit", version: "v2", status: "planned", legacyRef: "P09", legacyTitle: "External audit kickoff", legacyTargetAt: "2027-02-15", product: "Security", title: "External security audit", body: "An independent firm reviews the core bridge and vault contracts, and the relevant credit components." },
  { id: "audit-report-and-remediation", version: "v2", status: "planned", legacyRef: "P13", legacyTitle: "Audit report published", legacyTargetAt: "2027-03-15", dependsOn: ["external-security-audit"], product: "Security", title: "Audit report and remediation", body: "The external findings and the corresponding fixes are published in the open-source repository, with remaining risks tracked in the open." },
  { id: "unified-bridge-history", version: "v2", status: "planned", legacyRef: "P02", legacyTitle: "Bridge history in Portfolio", legacyTargetAt: "2027-01-11", product: "Bridge", title: "Unified bridge history", body: "Portfolio tracks each deposit and redemption you made, with its CCIP status and explorer links, in one view." },
  // Maintainer-confirmed: contracts deployed on HyperEVM mainnet with RH routes wired; no two-way e2e yet; not in ANNOUNCED.
  { id: "hyperevm-destination", version: "v2", status: "in_progress", legacyRef: "P03", legacyTitle: "One more EVM destination", legacyTargetAt: "2027-01-18", product: "Chains", title: "HyperEVM destination", body: "Blink contracts are deployed on HyperEVM mainnet with routes wired. It opens in the app after its two-way route test passes." },
  // Maintainer-confirmed: SVM program + Robinhood Chain gateway built and tested on a mainnet fork; not deployed.
  { id: "solana-destination", version: "v2", status: "in_progress", product: "Chains", title: "Solana destination", body: "A native SVM program and its Robinhood Chain gateway are built and tested against a mainnet fork. Mainnet deployment is next." },
  // Configured for deployment, not deployed yet.
  { id: "first-equity-expansion", version: "v2", status: "in_progress", legacyRef: "P04", legacyTitle: "First batch of new stock tokens", legacyTargetAt: "2027-01-18", product: "Stock tokens", title: "First equity expansion", body: `The next batch of ${EQUITY_BATCH_1.length} stock tokens is configured: ${EQUITY_BATCH_1.slice(0, -1).join(", ")} and ${EQUITY_BATCH_1[EQUITY_BATCH_1.length - 1]}. Each one opens after deployment, a two-way mainnet test and a row in Reserves.` },
  { id: "second-equity-expansion", version: "v2", status: "planned", legacyRef: "P10", legacyTitle: "Second batch of new stock tokens", legacyTargetAt: "2027-02-22", dependsOn: ["first-equity-expansion"], product: "Stock tokens", title: "Second equity expansion", body: "A second verified batch of stock tokens extends the catalog, deployed and tested the same way as the first." },
  { id: "additional-evm-destinations", version: "v2", status: "planned", legacyRef: "P14", legacyTitle: "More destinations", legacyTargetAt: "2027-03-22", product: "Chains", title: "Additional EVM destinations", body: "Route coverage extends to more EVM chains, targeting BNB Chain and Polygon where verified, each one after a two-way mainnet test." },
  { id: "dynamic-route-capacity", version: "v2", status: "planned", legacyRef: "P05", legacyTitle: "Route caps raised as volume grows", legacyTargetAt: "2027-01-25", dependsOn: ["lockbox-v2", "safe-multisig-administration", "external-security-audit"], product: "Bridge", title: "Dynamic route capacity", body: "Daily caps per route go up in steps based on risk review, reserves, observed volume and operational readiness, and each change can be read on-chain." },
  { id: "developer-integration-docs", version: "v2", status: "planned", legacyRef: "P12", legacyTitle: "Developer docs for integrators", legacyTargetAt: "2027-03-08", product: "Open source", title: "Developer integration docs", body: "Practical docs explain how to read routes, receipts, reserves and vault positions so other apps can build on Blink." },
  { id: "recovery-and-reliability", version: "v2", status: "planned", product: "Bridge", title: "Recovery and reliability", body: "Expanded message tracking, retry and recovery steps in the app, and route-level pause controls." },
  { id: "vulnerability-reporting", version: "v2", status: "planned", product: "Security", title: "Vulnerability reporting", body: "Coordinated security disclosure becomes a formal process, and a funded bounty program is evaluated where practical." },

  // ======== V3 · The Credit Layer ========
  { id: "equity-price-oracle-layer", version: "v3", status: "planned", legacyRef: "P06", legacyTitle: "Price relays live", legacyTargetAt: "2027-02-01", product: "Credit", title: "Equity price oracle layer", body: "Stock-token prices with freshness checks feed the credit markets, so eligible collateral can be valued on-chain." },
  { id: "usdc-credit-liquidity", version: "v3", status: "planned", legacyRef: "P07", legacyTitle: "USDC liquidity in the credit markets", legacyTargetAt: "2027-02-08", product: "Credit", title: "USDC credit liquidity", body: "USDC is supplied to the credit markets, with available liquidity and limits shown openly, so there is cash to borrow." },
  { id: "guarded-equity-backed-borrowing", version: "v3", status: "planned", legacyRef: "P08", legacyTitle: "Borrow USDC against bvTICKER (guarded launch)", legacyTargetAt: "2027-02-15", dependsOn: ["equity-price-oracle-layer", "usdc-credit-liquidity", "audit-report-and-remediation"], product: "Credit", title: "Guarded equity-backed borrowing", body: "Borrowing USDC against eligible bvTICKER vault positions opens with low caps and the launch LTV, and widens only as the markets hold up." },
  { id: "isolated-credit-markets", version: "v3", status: "planned", product: "Credit", title: "Isolated credit markets", body: "Asset-specific risk parameters keep exposure contained to each market." },
  { id: "lender-liquidity-vaults", version: "v3", status: "planned", product: "Credit", title: "Lender liquidity vaults", body: "Structured USDC supply vaults give lenders a way to fund the credit layer." },
  { id: "position-health-and-liquidation-controls", version: "v3", status: "planned", product: "Credit", title: "Position health and liquidation controls", body: "Clear position risk monitoring and tested liquidation behavior." },
  { id: "market-aware-credit", version: "v3", status: "planned", product: "Credit", title: "Market-aware credit", body: "Restrictions apply around trading halts, stale prices, market closures and reopening gaps, with repay and safe exit kept open where possible." },
  { id: "cross-chain-borrow-and-repay", version: "v3", status: "exploring", dependsOn: ["guarded-equity-backed-borrowing"], product: "Credit", title: "Cross-chain borrow and repay", body: "Routing approved credit actions across supported networks while keeping debt accounting intact." },

  // ======== V4 · Global Equity Markets ========
  { id: "multi-issuer-asset-architecture", version: "v4", status: "planned", product: "Global equities", title: "Multi-issuer asset architecture", body: "A unified asset registry keyed by issuer, origin chain and contract address, so independently issued equity tokens keep separate backing and accounting." },
  { id: "ondo-stocks-adapter", version: "v4", status: "exploring", dependsOn: ["multi-issuer-asset-architecture"], product: "Global equities", title: "Ondo stocks adapter", body: "Evaluating supported Ondo equity-token routes and issuer-compatible vault deposits." },
  { id: "xstocks-adapter", version: "v4", status: "exploring", dependsOn: ["multi-issuer-asset-architecture"], product: "Global equities", title: "xStocks adapter", body: "Evaluating eligible xStocks for the Blink vault network." },
  { id: "european-and-uk-equities", version: "v4", status: "planned", product: "Global equities", title: "European and UK equities", body: "Targeting eligible tokens for companies listed on major European and UK exchanges." },
  { id: "hong-kong-listed-equities", version: "v4", status: "planned", product: "Global equities", title: "Hong Kong-listed equities", body: "Targeting compatible equity tokens listed in Hong Kong, including China-linked companies." },
  { id: "tokenized-etfs-and-index-exposure", version: "v4", status: "planned", product: "Global equities", title: "Tokenized ETFs and index exposure", body: "Extending the catalog toward eligible equity ETFs and diversified market exposure." },
  { id: "global-equity-engine", version: "v4", status: "planned", product: "Global equities", title: "Global equity engine", body: "Market-session, corporate-action, FX and issuer-specific risk handling." },
  { id: "apac-market-expansion", version: "v4", status: "exploring", product: "Global equities", title: "APAC market expansion", body: "Researching additional eligible equity markets, including Japan and South Korea." },
  { id: "scalable-asset-onboarding", version: "v4", status: "planned", product: "Global equities", title: "Scalable asset onboarding", body: "Repeatable asset registration, proof, risk and route-verification workflows." },

  // ======== V5 · The Omnichain Vault Network ========
  { id: "vault-to-vault-migration", version: "v5", status: "planned", dependsOn: ["unified-reserve-accounting"], product: "Vaults", title: "Vault-to-vault migration", body: "Move eligible vault positions between supported destination networks from one flow, without redeeming and bridging again." },
  { id: "cross-chain-vault-shares", version: "v5", status: "planned", product: "Vaults", title: "Cross-chain vault shares", body: "A reserve-preserving model for moving eligible vault exposure across networks." },
  { id: "multi-stock-batch-bridging", version: "v5", status: "planned", product: "Bridge", title: "Multi-stock batch bridging", body: "Route several approved stock tokens through one authorization flow where technically supported." },
  { id: "multi-destination-deposits", version: "v5", status: "planned", product: "Vaults", title: "Multi-destination deposits", body: "Allocate eligible assets into several destination vaults from one interface." },
  { id: "unified-reserve-accounting", version: "v5", status: "planned", product: "Vaults", title: "Unified reserve accounting", body: "Stronger cross-network liability reconciliation and visibility of settlement in flight." },
  { id: "asynchronous-vault-settlement", version: "v5", status: "exploring", product: "Vaults", title: "Asynchronous vault settlement", body: "Exploring ERC-7540-compatible request, claim and redemption flows where useful." },
  { id: "cross-vm-vault-accounting", version: "v5", status: "exploring", product: "Vaults", title: "Cross-VM vault accounting", body: "Exploring compatible vault accounting and position movement between EVM and non-EVM destinations." },
  { id: "expanded-network-coverage", version: "v5", status: "exploring", product: "Chains", title: "Expanded network coverage", body: "Evaluating further destinations against verified interoperability, liquidity and security criteria." },

  // ======== V6 · Intelligent Capital Routing ========
  { id: "intelligent-route-selection", version: "v6", status: "planned", product: "Routing", title: "Intelligent route selection", body: "Compare eligible routes by fees, available capacity, liquidity and operational risk." },
  { id: "intent-based-routing", version: "v6", status: "exploring", product: "Routing", title: "Intent-based routing", body: "Exploring an execution model where you state the outcome you want and the constraints you accept." },
  { id: "multi-chain-portfolio-allocation", version: "v6", status: "planned", product: "Routing", title: "Multi-chain portfolio allocation", body: "User-defined allocations across compatible equity vaults." },
  { id: "automated-vault-rebalancing", version: "v6", status: "exploring", dependsOn: ["policy-controlled-execution"], product: "Routing", title: "Automated vault rebalancing", body: "Exploring opt-in reallocation within limits you set, for supported strategies." },
  { id: "policy-controlled-execution", version: "v6", status: "planned", product: "Routing", title: "Policy-controlled execution", body: "Scoped permissions, spending limits, allowed assets, expiry and revocation for any automation." },
  { id: "chainlink-cre-workflows", version: "v6", status: "exploring", product: "Routing", title: "Chainlink CRE workflows", body: "Evaluating Chainlink CRE, as technology, for verifiable monitoring, route alerts and permitted automated actions." },
  { id: "agent-integration", version: "v6", status: "exploring", dependsOn: ["policy-controlled-execution"], product: "Routing", title: "Agent integration", body: "Exploring programmable access for external agents under the same authorization and settlement limits." },

  // ======== V7 · The Open Equity Network ========
  { id: "blink-sdk-and-api", version: "v7", status: "planned", dependsOn: ["developer-integration-docs"], product: "Developer infrastructure", title: "Blink SDK and API", body: "Documented interfaces for route quotes, vault operations, status and redemption." },
  { id: "modular-vault-adapters", version: "v7", status: "planned", product: "Vaults", title: "Modular vault adapters", body: "Reviewed integration interfaces for eligible external vaults." },
  { id: "embeddable-routing-widget", version: "v7", status: "planned", product: "Developer infrastructure", title: "Embeddable routing widget", body: "Configurable bridge-to-vault components for other applications." },
  { id: "wallet-and-defi-integrations", version: "v7", status: "exploring", product: "Developer infrastructure", title: "Wallet and DeFi integrations", body: "Exploring integrations with compatible wallets, lending markets and other onchain apps." },
  { id: "reserve-and-settlement-api", version: "v7", status: "planned", product: "Developer infrastructure", title: "Reserve and settlement API", body: "Machine-readable asset provenance, reserve checks and settlement status." },
  { id: "institutional-equity-gateways", version: "v7", status: "exploring", product: "Developer infrastructure", title: "Institutional equity gateways", body: "Exploring issuer-compliant, policy-controlled access for eligible institutional integrations." },
  { id: "programmable-collateral-infrastructure", version: "v7", status: "planned", product: "Developer infrastructure", title: "Programmable collateral infrastructure", body: "Approved vault and collateral actions exposed through scoped integration interfaces." },
];
