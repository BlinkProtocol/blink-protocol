import { PageHead } from "@/components/app-shell";
import { LIVE } from "@/lib/dests";
import { IS_MAIN, NET } from "@/lib/net";

const SECTIONS = [
  { id: "overview", h: "Overview", p: ["Blink Protocol is the one-click equity vault rail. It lets a holder of an official Robinhood Chain stock token put that token to work on another chain in one signature.", "Blink is a bridge into vaults: you lock on Robinhood Chain and receive a 1:1 Blink receipt (bTICKER, held as bvTICKER) on the destination. It is not a way to get official Robinhood tokens on other chains, and not a Chainlink or Robinhood partnership."] },
  { id: "flow", h: "How one click works", p: ["1. Sign — the user signs once on Robinhood Chain.", "2. Lock — BlinkLockbox takes custody of the stock token. It never leaves Robinhood Chain.", "3. Carry — BlinkSender sends a message over Chainlink CCIP.", "4. Mint — BlinkAdapter on the destination mints bTICKER.", "5. Vault — bTICKER is deposited into BlinkVault (ERC-4626); the user receives bvTICKER."] },
  { id: "contracts", h: "Contracts", p: ["BlinkLockbox — custody and the reserve invariant on Robinhood Chain.", "BlinkSender — builds and sends CCIP messages.", "BlinkAdapter — receives messages and mints/burns bTICKER on the destination.", "BlinkVault — ERC-4626 vault issuing bvTICKER receipts.", "BlinkCreditMarket — isolated USDC lending per ticker.", "Every mainnet address, its deploy transaction and live checks are listed on the Deployment proof page (/proof)."] },
  { id: "invariant", h: "Reserve invariant", p: ["For every ticker: locked ≥ outstanding + inFlight. Messages that would break it are rejected before they leave Robinhood Chain."] },
  { id: "risk", h: "Risk parameters", p: ["Each borrowable ticker has its own max LTV and liquidation threshold. Markets are isolated: bad debt in one ticker cannot reach another.", "Parameters shown in this preview are Example values."] },
  { id: "chains", h: "Chains", p: [`11 chains on the rail. Live on ${NET}: ${LIVE.map((d) => d.name).join(", ").replace(/, ([^,]*)$/, " and $1")}, each passed a two-way end-to-end run. The rest of the EVM wave and Solana are marked Coming soon.`] },
  { id: "status", h: "Status", p: [IS_MAIN ? "Live on mainnet with conservative per-ticker caps. Every contract can be paused; repay is never blocked. There is no protocol token, no airdrop, and no advertised yield." : "Testnet preview. Public claims are pending the launch checklist and legal review. There is no protocol token, no airdrop, and no advertised yield."] },
];

export default function Docs() {
  return (
    <>
      <PageHead k="Docs" title="How Blink is built." />
      <div className="grid gap-12 lg:grid-cols-[220px_1fr]">
        <nav className="h-fit space-y-2 text-sm lg:sticky lg:top-24">
          {SECTIONS.map((s) => <a key={s.id} href={`#${s.id}`} className="block text-sage hover:text-copper">{s.h}</a>)}
        </nav>
        <article className="max-w-2xl space-y-14">
          {SECTIONS.map((s) => (
            <section key={s.id} id={s.id} className="scroll-mt-24 border-t border-rule pt-6">
              <h2 className="font-serif text-3xl text-cream-hi">{s.h}</h2>
              <div className="mt-4 space-y-3 leading-relaxed text-cream">{s.p.map((x) => <p key={x}>{x}</p>)}</div>
            </section>
          ))}
        </article>
      </div>
    </>
  );
}
