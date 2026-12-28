# Roadmap

Blink ships as a bridge route with four stations. Status labels: **Done**, **Now**, **Next**, **Later**.

| Phase | Station | Status |
|---|---|---|
| 01 | Launch | Done (Dec 2026) |
| 02 | More routes | Now |
| 03 | Credit | Next |
| 04 | Hardening | Later, ongoing |

Legend: `[x]` done, `[~]` in progress, `[ ]` planned.

## Phase 01 · Launch · Done (Dec 2026)

86 contracts on 27 unique addresses across 6 networks (counted from the deployment proof).

- [x] Lockbox and Sender live on Robinhood Chain
- [x] Receipts and vaults on Base, Ethereum, Arbitrum One, Avalanche C-Chain and Monad
- [x] 6 stock tokens: TSLA, AMZN, PLTR, NFLX, AMD and ANT
- [x] One-signature bridge, both ways: lock and send out, redeem home
- [x] Deployment proof page with live checks: [blinkprotocol.tech/proof](https://blinkprotocol.tech/proof)
- [x] Open-source contracts and web (this repository)

## Phase 02 · More routes · Now

- [~] More EVM destinations
- [~] 14 more stock tokens in line: NVDA (NVIDIA), AAPL (Apple), GOOGL (Alphabet), META (Meta Platforms), AVGO (Broadcom), COIN (Coinbase), SPCX (SpaceX), UBER (Uber), PYPL (PayPal), NET (Cloudflare), SHOP (Shopify), V (Visa), RBLX (Roblox), RDDT (Reddit)
- [ ] Per-route caps raised as volume grows (50 per route per day today)

## Phase 03 · Credit · Next

- [ ] Price relays live
- [ ] USDC liquidity in the isolated credit markets (19 already deployed, one per ticker per chain)
- [ ] Borrow USDC against bvTICKER
- [ ] Repay never blocked, through pauses and stale prices

## Phase 04 · Hardening · Later, ongoing

- [ ] Admin moved to a Safe multisig
- [ ] External audit before the borrow side is funded
- [ ] Lockbox v2 with the review fixes
- [ ] Public security review: [security-review-2026-12.md](https://github.com/BlinkProtocol/blink-protocol/blob/main/docs/security-review-2026-12.md)

Users receive a Blink receipt (bTICKER, held as bvTICKER), not a Robinhood token. CCIP is used as messaging technology; Blink is not affiliated with Robinhood or Chainlink. There is no protocol token and no airdrop.

_Roadmap items are plans, not promises. Order and scope can change._
