<div align="center">

<img src=".github/blink-mark.png" alt="Blink" width="88" />

# Blink Protocol

**Bridge official Robinhood stock tokens into multichain vaults, in one signature.**

[Website](https://blinkprotocol.tech) · [Deployment proof](https://blinkprotocol.tech/proof) · [Roadmap](ROADMAP.md) · [X](https://x.com/blinkprotocoll) · [Contracts](#mainnet-contracts) · [Quickstart](#quickstart)

![License: MIT](https://img.shields.io/badge/license-MIT-e9e6da?style=flat-square)
![Solidity 0.8.24](https://img.shields.io/badge/solidity-0.8.24-f08030?style=flat-square)
![Foundry](https://img.shields.io/badge/built%20with-Foundry-0e1913?style=flat-square)
![Next.js](https://img.shields.io/badge/web-Next.js-0e1913?style=flat-square)

</div>

## What it does

A holder signs once on Robinhood Chain. Blink locks the official stock token in `BlinkLockbox`, sends a Chainlink CCIP message, and on the chosen chain `BlinkAdapter` mints a 1:1 receipt (`bTICKER`) and deposits it into an ERC-4626 vault for the user (`bvTICKER`). The vault share can be posted as collateral in an isolated USDC market. Redeeming burns the receipt and releases the locked token back home.

| | |
|---|---|
| **One signature** | `BlinkSender.depositOneClick` locks and sends in a single transaction |
| **1:1 backing** | Every receipt is backed by a token held in `BlinkLockbox` on Robinhood Chain |
| **Isolated markets** | One USDC market per ticker per chain, no shared pool |
| **Safe failure path** | A delivery that fails on the destination is stored and refundable to the original sender |
| **Repay never blocked** | Repay stays open through pauses, closed sessions and stale prices |

Blink is not affiliated with Robinhood or Chainlink. `bTICKER` and `bvTICKER` are Blink receipts, not shares and not Robinhood tokens. CCIP is used as messaging technology.

## Reserve invariant

`BlinkLockbox` enforces, per token, on every lock and release:

```
locked  >=  outstanding + inFlight
```

| Counter | Moves when |
|---|---|
| `locked` | A deposit locks tokens (up), a redeem releases them (down) |
| `inFlight` | A deposit message is sent and not yet confirmed |
| `outstanding` | Receipts minted on destination chains |

`isSolvent(token)` exposes the check on-chain.

## Architecture

```
 Robinhood Chain                         Destination chain (Base, Ethereum, ...)
 ┌──────────────────┐   CCIP message    ┌──────────────────┐
 │ BlinkSender      │ ────────────────▶ │ BlinkAdapter     │── mint ──▶ bTICKER
 │  depositOneClick │                   │  ccipReceive     │            │ deposit
 │        │ lock    │ ◀──────────────── │  redeem (burn)   │            ▼
 │ BlinkLockbox     │   CCIP message    └──────────────────┘        BlinkVault (bvTICKER)
 │  release         │                                                   │ collateral
 └──────────────────┘                   BlinkPriceRelay ──▶ BlinkCreditMarket (USDC)
```

## Contracts

| Contract | Chain | Role |
|---|---|---|
| `BlinkSender` | Robinhood Chain | One-click entry: pulls the token, locks it, sends the CCIP message. Per-route daily rate limit |
| `BlinkLockbox` | Robinhood Chain | Custody of official tokens and the reserve counters |
| `BlinkAdapter` | Destination | CCIP receiver: mints receipts, deposits to the vault, handles redeem and refunds |
| `BlinkStockToken` | Destination | `bTICKER` receipt, mint/burn by the adapter only |
| `BlinkVault` | Destination | ERC-4626 vault over `bTICKER` (`bvTICKER`) |
| `BlinkPriceRelay` | Destination | Relayed price with staleness and market-session gates |
| `BlinkCreditMarket` | Destination | Isolated USDC market against `bvTICKER` |
| `BlinkTestStock` | Robinhood Chain testnet | Faucet token for testnet stand-ins only |

## Mainnet contracts

Robinhood Chain mainnet (chain id 4663). Full list per chain and ticker: [`contracts/deployments/mainnet`](contracts/deployments/mainnet).

| Chain | Contract | Address |
|---|---|---|
| Robinhood Chain | BlinkLockbox | [`0x58bb…7364`](https://robinhoodchain.blockscout.com/address/0x58bb4620cb7eab15754ace1528fe3de3770a7364) |
| Robinhood Chain | BlinkSender | [`0x4dd7…a604`](https://robinhoodchain.blockscout.com/address/0x4dd72ec8efe9a43dcb6d9541f217ec65baefa604) |
| Base | BlinkAdapter | [`0xf28f…1fd5`](https://basescan.org/address/0xf28f1207ac74924fc857ed9b8d9e55dc25cc1fd5) |
| Base | bTSLA receipt | [`0x4854…8479`](https://basescan.org/address/0x4854f35a8dd1c3e0b582d013b99682e2eb558479) |
| Base | bvTSLA vault | [`0x88a8…e0b1`](https://basescan.org/address/0x88a82cc170151bda35e51d9b8064cb6d6b9de0b1) |
| Base | BlinkPriceRelay (TSLA) | [`0x52d1…0ee7`](https://basescan.org/address/0x52d182e2c8a53e74e36760d3da0391fa4e4e0ee7) |
| Base | BlinkCreditMarket (bvTSLA / USDC) | [`0xcceb…67a0`](https://basescan.org/address/0xccebb599a233636158327d7338e81a8efd3267a0) |
| Ethereum | BlinkAdapter | [`0xf28f…1fd5`](https://etherscan.io/address/0xf28f1207ac74924fc857ed9b8d9e55dc25cc1fd5) |
| Ethereum | bTSLA receipt | [`0x4854…8479`](https://etherscan.io/address/0x4854f35a8dd1c3e0b582d013b99682e2eb558479) |
| Ethereum | bvTSLA vault | [`0x88a8…e0b1`](https://etherscan.io/address/0x88a82cc170151bda35e51d9b8064cb6d6b9de0b1) |
| Arbitrum One | BlinkAdapter | [`0xf28f…1fd5`](https://arbiscan.io/address/0xf28f1207ac74924fc857ed9b8d9e55dc25cc1fd5) |
| Avalanche C-Chain | BlinkAdapter | [`0xf28f…1fd5`](https://snowtrace.io/address/0xf28f1207ac74924fc857ed9b8d9e55dc25cc1fd5) |
| Monad | BlinkAdapter | [`0xf28f…1fd5`](https://monadscan.com/address/0xf28f1207ac74924fc857ed9b8d9e55dc25cc1fd5) |

Live destinations: Base, Ethereum, Arbitrum One, Avalanche C-Chain and Monad. The adapter, receipt and vault contracts sit at the same address on every chain.

| Ticker | Base | Arbitrum One | Avalanche C-Chain | Ethereum | Monad |
|---|---|---|---|---|---|
| TSLA | ✓ | ✓ | ✓ | ✓ | ✓ |
| AMZN, PLTR, NFLX, AMD | ✓ | ✓ | ✓ | | |
| ANT (deposit only, no price feed yet) | ✓ | ✓ | ✓ | | |

## Launch parameters

| Parameter | Value |
|---|---|
| Route cap | 50 tokens per ticker, per destination, per 24 h |
| Max LTV | 35% (Example) |
| Liquidation threshold | 50% (Example) |
| Liquidation bonus | 5% |
| Borrow rate | 5% APR |
| Price staleness limit | 30 min, borrowing closes after that |
| CCIP gas limit | 800,000 |

## Quickstart

### Contracts

```bash
git clone --recurse-submodules https://github.com/BlinkProtocol/blink-protocol.git
cd blink-protocol/contracts
forge build
forge test
```

Deploy scripts live in `contracts/script` (`deploy-rh.sh`, `deploy-chain.sh`, `add-asset.sh`, `e2e-chain.sh`). They read `contracts/.env`; copy `contracts/.env.example` first and never commit the real file. `NET=mainnet` switches them to the mainnet configs in `script/*.mainnet.json`.

### Web

```bash
cd web
npm install
npm run dev
```

The site serves mainnet by default. Set `NEXT_PUBLIC_BLINK_NET=testnet` to build the testnet app. The server-only `RH_RPC_UPSTREAM` sets the Robinhood Chain RPC used by the `/api/rpc/rh` proxy.

## Repository

```
contracts/
  src/rh/          BlinkSender, BlinkLockbox, BlinkTestStock
  src/dest/        BlinkAdapter, BlinkStockToken, BlinkVault, BlinkPriceRelay, BlinkCreditMarket
  src/ccip/        minimal CCIP client interfaces
  test/            unit, multi-asset and invariant tests
  script/          deploy, asset listing and end-to-end scripts
  deployments/     testnet and mainnet addresses
web/               Next.js site and app
docs/              contract address lists
```

## Roadmap

Launch is done; more routes are in progress, then credit and hardening. Full list with status per item: [ROADMAP.md](ROADMAP.md) (also at [blinkprotocol.tech/roadmap](https://blinkprotocol.tech/roadmap)).

## Security

Please report vulnerabilities privately, see [SECURITY.md](SECURITY.md). Internal review (Slither + manual): [docs/security-review-2026-12.md](docs/security-review-2026-12.md).

## License

[MIT](LICENSE)
