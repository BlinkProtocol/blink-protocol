# Blink security review (Dec 2026)

Scope: `contracts/src` (Robinhood Chain: BlinkLockbox, BlinkSender; destination: BlinkAdapter, BlinkStockToken, BlinkVault, BlinkPriceRelay, BlinkCreditMarket). Not an audit.

Tools: Slither (`slither . --filter-paths "lib/|test/|script/" --exclude-informational --exclude-optimization`), forge test, manual read.

## Slither result: 0 High, 5 Medium, 27 Low

| Finding | Where | Verdict |
|---|---|---|
| reentrancy-no-eth: `pending[id]` deleted after the external `payOut` call | `BlinkLockbox._tryPay` | **Low, fix at next Lockbox version.** Only exploitable if the stock token calls back into the receiver during `transfer` (ERC-777/1363 style) while another release for the same token is queued; checked arithmetic reverts otherwise. The live TSLA token (beacon proxy `0xe10b…1b00` → impl `0xb354…5aE2`) has no `tokensReceived` / `onTransferReceived` hooks in its bytecode. The token is upgradeable by its issuer, so re-check if the issuer upgrades. Fix: delete `pending[id]` and update counters before the call, restore in `catch`. |
| unused-return: `approve` result ignored | `BlinkAdapter.process` | False positive: `BlinkStockToken` is our own OZ ERC20 and always returns true or reverts. |
| incorrect-equality (`d == 0`, `paid == d`, `dt == 0`) | `BlinkCreditMarket` | False positive: exact-zero checks on own accounting, not on balances an attacker can donate to. |
| reentrancy-benign / reentrancy-events (11) | Lockbox, Adapter | Benign: calls go to own contracts, CCIP router or the official token; only event order or self-call try/catch. |
| timestamp (15) | rate windows, price staleness, interest | Accepted: minute-to-day windows, validator drift (seconds) is irrelevant. |
| missing-zero-check `_srcToken` | `BlinkStockToken` constructor | Low: deploy script sets it from the registry; informational. |

## Manual checklist

| Area | Status |
|---|---|
| Admin keys | **Single EOA** (`0x8481…C199`) holds DEFAULT_ADMIN on every contract, all chains. Move to a Safe multisig before TVL grows. |
| Upgradeability | None: contracts are immutable; changes mean new deployments and migration. |
| Peer checks | CCIP sender verified per source selector on both sides (`peer[selector]`), router-only `ccipReceive`. |
| Reserve invariant | `lock` and `isSolvent` compare counters AND the real token balance (catches an issuer burn). |
| Rate limits | 50 tokens / 24 h per route on BlinkSender. |
| Failed delivery | Stored on destination, refundable to the original sender; release on RH fails closed (queued, retryable). |
| Price relay | Relayer EOA pushes prices; staleness 30 min closes borrowing. Single relayer is a trust point; relayer is currently OFF, markets hold 0 USDC, so borrowing is effectively closed. |
| Credit market | Repay is never blocked; liquidation only with a fresh price. No USDC supplied yet. |

## Recommended before more TVL
1. Safe multisig as admin on all chains (grant, then renounce from the EOA).
2. Next Lockbox version: CEI in `_tryPay` (above).
3. Second price relayer or a Chainlink Data Stream once available for these tickers.
4. External audit before the borrow side is funded.
