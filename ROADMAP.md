<!-- Generated from the website roadmap data. Do not edit by hand; edit the data and regenerate. -->

# Roadmap

**Building the Omnichain Infrastructure for Global Equities.**

From one-click stock bridging to an interconnected network of equity vaults, credit markets, and programmable capital across chains.

_Any eligible equity. Any supported chain. One connected vault network._

Live version with the changelog: [blinkprotocol.tech/roadmap](https://blinkprotocol.tech/roadmap)

Legend: `[x]` Shipped, `[~]` In progress, `[ ]` Planned, `[?]` Exploring.

| Version | Name | Status | Milestones |
|---|---|---|---|
| [V1](#v1) | The Foundation | Shipped | 13 (13 shipped) |
| [V2](#v2) | The Network Expansion | In progress | 14 (3 in progress, 11 planned) |
| [V3](#v3) | The Credit Layer | Planned | 8 (7 planned, 1 exploring) |
| [V4](#v4) | Global Equity Markets | Planned | 9 (6 planned, 3 exploring) |
| [V5](#v5) | The Omnichain Vault Network | Planned | 8 (5 planned, 3 exploring) |
| [V6](#v6) | Intelligent Capital Routing | Planned | 7 (3 planned, 4 exploring) |
| [V7](#v7) | The Open Equity Network | Planned | 7 (5 planned, 2 exploring) |

<a id="v1"></a>

## V1 · The Foundation · Shipped

One-click cross-chain deposits for tokenized stocks, with vault positions and verifiable reserves on the other side.

Five destination networks, six stock tokens (availability varies by route), open-source contracts and on-chain deployment proof.

- [x] **Mainnet contracts deployed** (8 Dec 2026): The Lockbox and sender went live on Robinhood Chain, with adapters, vaults and receipts on Base, Ethereum, Arbitrum One, Avalanche C-Chain and Monad.
- [x] **TSLA round trip proven on mainnet** (8 Dec 2026): A TSLA deposit and redemption passed on all five destinations: locked on Robinhood Chain, a Blink receipt on arrival, and the token released back home.
- [x] **Blink on X** (9 Dec 2026): Launches and proofs are posted at @blinkprotocoll, linked from the site header and footer.
- [x] **Open-source release** (9 Dec 2026): The contracts and the web app are public on GitHub under the MIT License, with a security policy.
- [x] **Arbitrum One and Avalanche C-Chain open** (9 Dec 2026): Deposits to Arbitrum One and Avalanche C-Chain opened in the app, and the deposit form gained a flip to send receipts home.
- [x] **AMZN, PLTR, NFLX, AMD and ANT listed** (9 Dec 2026): Five more stock tokens opened on Base, Arbitrum One and Avalanche C-Chain, with ANT deposit-only because it has no price feed.
- [x] **Monad opens** (9 Dec 2026): Monad joined the live destinations in the app, after its TSLA round trip passed on the 8th.
- [x] **Deployment proof page** (14 Dec 2026): Every contract, its deploy transaction and live on-chain checks are listed on one page at /proof.
- [x] **3D bridge landing** (14 Dec 2026): The landing shows the route in 3D, with the Lockbox, the CCIP rail, one vault per live chain and real Lockbox activity.
- [x] **Route preview before you sign** (14 Dec 2026): The app shows the route and its live capacity from the sender before you sign, and lists your recent bridges.
- [x] **Security review published** (17 Dec 2026): The December review, Slither plus a manual pass, is public in the repository with its open findings.
- [x] **Public roadmap** (28 Dec 2026): This page and ROADMAP.md in the repository show what has shipped and what comes next.
- [x] **Open-source video** (28 Dec 2026): A short video walks through the public code: the reserve check, the one-click deposit and the refund path for a failed message.

Release gate: Represents the documented shipped foundation only, not completion of any future audit, lending or chain milestone.

<a id="v2"></a>

## V2 · The Network Expansion · In progress

Expanding Blink's route and equity coverage while strengthening the infrastructure that protects every position.

- [~] **HyperEVM destination**: Blink contracts are deployed on HyperEVM mainnet with routes wired. It opens in the app after its two-way route test passes. _In progress._
- [~] **Solana destination**: A native SVM program and its Robinhood Chain gateway are built and tested against a mainnet fork. Mainnet deployment is next. _In progress._
- [~] **First equity expansion**: The next batch of 14 stock tokens is configured: NVDA, AAPL, GOOGL, META, AVGO, COIN, SPCX, UBER, SHOP, PYPL, V, RBLX, RDDT and NET. Each one opens after deployment, a two-way mainnet test and a row in Reserves. _In progress._
- [ ] **Safe multisig administration**: Privileged protocol operations move from a single deployer key to a multisig-controlled administrative model. _Planned._
- [ ] **Lockbox V2**: A new Lockbox applies the published security-review fixes, including state updates before every payout, and improves payout and reserve-accounting safeguards. _Planned._
- [ ] **External security audit**: An independent firm reviews the core bridge and vault contracts, and the relevant credit components. _Planned._
- [ ] **Audit report and remediation**: The external findings and the corresponding fixes are published in the open-source repository, with remaining risks tracked in the open. _Planned._ After: External security audit.
- [ ] **Unified bridge history**: Portfolio tracks each deposit and redemption you made, with its CCIP status and explorer links, in one view. _Planned._
- [ ] **Second equity expansion**: A second verified batch of stock tokens extends the catalog, deployed and tested the same way as the first. _Planned._ After: First equity expansion.
- [ ] **Additional EVM destinations**: Route coverage extends to more EVM chains, targeting BNB Chain and Polygon where verified, each one after a two-way mainnet test. _Planned._
- [ ] **Dynamic route capacity**: Daily caps per route go up in steps based on risk review, reserves, observed volume and operational readiness, and each change can be read on-chain. _Planned._ After: Lockbox V2, Safe multisig administration, External security audit.
- [ ] **Developer integration docs**: Practical docs explain how to read routes, receipts, reserves and vault positions so other apps can build on Blink. _Planned._
- [ ] **Recovery and reliability**: Expanded message tracking, retry and recovery steps in the app, and route-level pause controls. _Planned._
- [ ] **Vulnerability reporting**: Coordinated security disclosure becomes a formal process, and a funded bounty program is evaluated where practical. _Planned._

Release gate: Release-blocking security findings resolved; multisig roles, migration safety, reserve invariants and withdrawal and recovery behavior verified. Every new route needs a successful deposit and redemption test and public proof. An audit is reported accurately and is not a security guarantee.

<a id="v3"></a>

## V3 · The Credit Layer · Planned

Making tokenized equity positions usable as collateral for onchain liquidity.

ANT and other assets without validated pricing stay deposit-only. Vault deposits do not earn anything by themselves.

- [ ] **Equity price oracle layer**: Stock-token prices with freshness checks feed the credit markets, so eligible collateral can be valued on-chain. _Planned._
- [ ] **USDC credit liquidity**: USDC is supplied to the credit markets, with available liquidity and limits shown openly, so there is cash to borrow. _Planned._
- [ ] **Guarded equity-backed borrowing**: Borrowing USDC against eligible bvTICKER vault positions opens with low caps and the launch LTV, and widens only as the markets hold up. _Planned._ After: Equity price oracle layer, USDC credit liquidity, Audit report and remediation.
- [ ] **Isolated credit markets**: Asset-specific risk parameters keep exposure contained to each market. _Planned._
- [ ] **Lender liquidity vaults**: Structured USDC supply vaults give lenders a way to fund the credit layer. _Planned._
- [ ] **Position health and liquidation controls**: Clear position risk monitoring and tested liquidation behavior. _Planned._
- [ ] **Market-aware credit**: Restrictions apply around trading halts, stale prices, market closures and reopening gaps, with repay and safe exit kept open where possible. _Planned._
- [?] **Cross-chain borrow and repay**: Routing approved credit actions across supported networks while keeping debt accounting intact. _Exploring._ After: Guarded equity-backed borrowing.

Release gate: Verified oracle data, funded liquidity, audited risk-critical code, liquidation simulation, bad-debt scenarios, two-way withdrawal and recovery tests, and explicit market eligibility. Cross-chain credit is a later, separately gated capability.

<a id="v4"></a>

## V4 · Global Equity Markets · Planned

Extending Blink beyond a single asset source and into international tokenized equity markets.

Each issuer keeps separate backing and accounting. Blink never mints unbacked synthetic stock tokens, and receipts are not issuer tokens or share ownership.

- [ ] **Multi-issuer asset architecture**: A unified asset registry keyed by issuer, origin chain and contract address, so independently issued equity tokens keep separate backing and accounting. _Planned._
- [ ] **European and UK equities**: Targeting eligible tokens for companies listed on major European and UK exchanges. _Planned._
- [ ] **Hong Kong-listed equities**: Targeting compatible equity tokens listed in Hong Kong, including China-linked companies. _Planned._
- [ ] **Tokenized ETFs and index exposure**: Extending the catalog toward eligible equity ETFs and diversified market exposure. _Planned._
- [ ] **Global equity engine**: Market-session, corporate-action, FX and issuer-specific risk handling. _Planned._
- [ ] **Scalable asset onboarding**: Repeatable asset registration, proof, risk and route-verification workflows. _Planned._
- [?] **Ondo stocks adapter**: Evaluating supported Ondo equity-token routes and issuer-compatible vault deposits. _Exploring._ After: Multi-issuer asset architecture.
- [?] **xStocks adapter**: Evaluating eligible xStocks for the Blink vault network. _Exploring._ After: Multi-issuer asset architecture.
- [?] **APAC market expansion**: Researching additional eligible equity markets, including Japan and South Korea. _Exploring._

Release gate: Canonical contract addresses, transferable and contract-compatible assets, issuer terms, eligibility constraints, reliable feeds, redemption mechanics, liquidity and an appropriate integration confirmed before any asset is enabled.

<a id="v5"></a>

## V5 · The Omnichain Vault Network · Planned

Connecting vault positions across networks so users can move capital without manually repeating the entire bridge-and-deposit flow.

Cross-chain operations are asynchronous: pending, retry and refund states stay visible, and no position is ever issued twice.

- [ ] **Vault-to-vault migration**: Move eligible vault positions between supported destination networks from one flow, without redeeming and bridging again. _Planned._ After: Unified reserve accounting.
- [ ] **Cross-chain vault shares**: A reserve-preserving model for moving eligible vault exposure across networks. _Planned._
- [ ] **Multi-stock batch bridging**: Route several approved stock tokens through one authorization flow where technically supported. _Planned._
- [ ] **Multi-destination deposits**: Allocate eligible assets into several destination vaults from one interface. _Planned._
- [ ] **Unified reserve accounting**: Stronger cross-network liability reconciliation and visibility of settlement in flight. _Planned._
- [?] **Asynchronous vault settlement**: Exploring ERC-7540-compatible request, claim and redemption flows where useful. _Exploring._
- [?] **Cross-VM vault accounting**: Exploring compatible vault accounting and position movement between EVM and non-EVM destinations. _Exploring._
- [?] **Expanded network coverage**: Evaluating further destinations against verified interoperability, liquidity and security criteria. _Exploring._

Release gate: Proven migration across eligible route pairs with reserve invariants, explicit pending and recovery states, no double issuance and verified round-trip redemption. New VM implementations need their own review and proof.

<a id="v6"></a>

## V6 · Intelligent Capital Routing · Planned

Turning user intentions into constrained, observable cross-chain capital movement.

No automation bypasses asset policy, route caps, user permissions or reserve checks. No promise of best execution.

- [ ] **Intelligent route selection**: Compare eligible routes by fees, available capacity, liquidity and operational risk. _Planned._
- [ ] **Multi-chain portfolio allocation**: User-defined allocations across compatible equity vaults. _Planned._
- [ ] **Policy-controlled execution**: Scoped permissions, spending limits, allowed assets, expiry and revocation for any automation. _Planned._
- [?] **Intent-based routing**: Exploring an execution model where you state the outcome you want and the constraints you accept. _Exploring._
- [?] **Automated vault rebalancing**: Exploring opt-in reallocation within limits you set, for supported strategies. _Exploring._ After: Policy-controlled execution.
- [?] **Chainlink CRE workflows**: Evaluating Chainlink CRE, as technology, for verifiable monitoring, route alerts and permitted automated actions. _Exploring._
- [?] **Agent integration**: Exploring programmable access for external agents under the same authorization and settlement limits. _Exploring._ After: Policy-controlled execution.

Release gate: Simulation and transaction validation, bounded permissions, enforceable quote constraints, auditable outcomes, failure and recovery checks, and tested permission revocation.

<a id="v7"></a>

## V7 · The Open Equity Network · Planned

Making Blink's equity-routing and vault infrastructure available to other applications and developers.

Builds on the developer docs delivered in V2.

- [ ] **Blink SDK and API**: Documented interfaces for route quotes, vault operations, status and redemption. _Planned._ After: Developer integration docs.
- [ ] **Modular vault adapters**: Reviewed integration interfaces for eligible external vaults. _Planned._
- [ ] **Embeddable routing widget**: Configurable bridge-to-vault components for other applications. _Planned._
- [ ] **Reserve and settlement API**: Machine-readable asset provenance, reserve checks and settlement status. _Planned._
- [ ] **Programmable collateral infrastructure**: Approved vault and collateral actions exposed through scoped integration interfaces. _Planned._
- [?] **Wallet and DeFi integrations**: Exploring integrations with compatible wallets, lending markets and other onchain apps. _Exploring._
- [?] **Institutional equity gateways**: Exploring issuer-compliant, policy-controlled access for eligible institutional integrations. _Exploring._

Release gate: Stable documented interfaces, security review, verified integration examples, clear eligibility requirements and honest availability reporting. No integration is announced before it is agreed and verified.

---

Users receive a Blink receipt (bTICKER, held as bvTICKER), redeemable 1:1, not a share and not a Robinhood token. Cross-chain messages use Chainlink CCIP as technology; Blink is not affiliated with Robinhood or Chainlink.

Shipped dates are UTC, from the commit history and the mainnet test records.

_Roadmap milestones are directional and subject to technical readiness, security review, issuer compatibility and network support. Shipped entries reflect completed work; future integrations and asset listings are not yet available unless explicitly marked Shipped._
