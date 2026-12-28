import { ReservesTableLive } from "@/components/reserves-table";
import { SiteFooter, SiteNav } from "@/components/site-chrome";
import { Section } from "@/components/fx";
import { Hero } from "@/components/landing/hero";
import { ActivityStrip } from "@/components/landing/activity";
import { Stations } from "@/components/landing/stations";
import { Coins, Network } from "@/components/landing/worlds";
import { BalanceScale, CapGate, ContractStack } from "@/components/landing/instruments";
import { CENSUS } from "@/components/landing/census";
import { Roadmap } from "@/components/roadmap/route";
import { ROADMAP_COUNTS } from "@/components/roadmap/counts";

function Reserves() {
  return (
    <section id="reserves" className="scroll-mt-16 border-b border-rule">
      <div className="mx-auto grid max-w-[1440px] gap-14 px-6 py-24 lg:grid-cols-[0.9fr_1.1fr] lg:px-20">
        <div>
          <h2 className="font-serif text-4xl font-medium tracking-tight text-cream-hi sm:text-5xl">Count it <span className="italic text-copper">yourself</span></h2>
          <p className="mt-5 max-w-md leading-relaxed text-cream">
            Every receipt is backed by a token in the Lockbox. The table reads both sides live, per ticker: Lockbox counters on Robinhood Chain against receipt supply on every live chain.
          </p>
          <div className="mt-10"><BalanceScale /></div>
          <p className="mt-4 font-serif text-2xl text-cream-hi sm:text-3xl">locked <span className="text-copper">&ge;</span> outstanding + in-flight</p>
        </div>
        <ReservesTableLive preview={6} />
      </div>
    </section>
  );
}

function Contracts() {
  return (
    <section id="contracts" className="scroll-mt-16 border-b border-rule">
      <div className="mx-auto grid max-w-[1440px] gap-12 px-6 py-24 lg:grid-cols-[0.9fr_1.1fr] lg:px-20">
        <div>
          <h2 className="font-serif text-4xl font-medium tracking-tight text-cream-hi sm:text-5xl">Most contracts share <span className="italic text-copper">one address</span> across every chain</h2>
          <p className="mt-5 max-w-md leading-relaxed text-cream">
            Same deployer, same deploy order, so most adapters, receipts, vaults and markets land on the same address on each network. Check every one against its explorer.
          </p>
          <dl className="mt-10 grid grid-cols-3 border-t border-rule pt-5">
            {([["Contracts", CENSUS.contracts], ["Unique addresses", CENSUS.unique], ["Networks", CENSUS.networks]] as const).map(([k, v]) => (
              <div key={k}><dt className="text-xs text-moss">{k}</dt><dd className="mt-1 font-serif text-4xl text-cream-hi">{v}</dd></div>
            ))}
          </dl>
          <a href="/proof" className="mt-10 inline-flex items-center gap-2 border-b border-copper pb-1 text-sm text-cream-hi hover:text-copper">Full deployment proof</a>
        </div>
        <div>
          <ContractStack slots={CENSUS.slots} unique={CENSUS.unique} />
          <p className="mt-3 font-mono text-[11px] text-moss">{CENSUS.contracts} tiles, one per deployed contract, folding onto {CENSUS.unique} addresses.</p>
        </div>
      </div>
    </section>
  );
}

function Safety() {
  const rows = [
    ["Failed deposits refund home", "If a deposit cannot complete on the destination, the adapter records it and anyone can send the tokens back to the original sender on Robinhood Chain. A release held up by an issuer pause is queued in the Lockbox and can be retried."],
    ["Known peers only", "Each side accepts CCIP messages only from the router, and only from the Blink contract registered for that source chain."],
    ["Pause switches", "New deposits (BlinkSender), destination deliveries and redeems (BlinkAdapter) and the credit markets can each be paused, and every route has a daily cap."],
  ];
  return (
    <section id="safety" className="scroll-mt-16 border-b border-rule">
      <div className="mx-auto grid max-w-[1440px] gap-14 px-6 py-24 lg:grid-cols-2 lg:px-20">
        <div>
          <h2 className="font-serif text-4xl font-medium tracking-tight text-cream-hi sm:text-5xl">Built to <span className="italic text-copper">start small</span></h2>
          <p className="mt-5 max-w-md leading-relaxed text-cream">Each route has a daily cap at launch, so a fault can only ever touch a bounded amount.</p>
          <div className="mt-10"><CapGate /></div>
        </div>
        <ul className="border-t border-rule lg:mt-2">
          {rows.map(([t, d]) => (
            <li key={t} className="border-b border-rule py-6">
              <h3 className="text-lg font-medium text-cream-hi">{t}</h3>
              <p className="mt-2 max-w-lg text-sage">{d}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function IsNot() {
  const is = ["A bridge that takes official stock tokens into vaults on other chains", "Credit markets deployed per ticker; borrowing opens later", "Receipts that say exactly what they are"];
  const not = ["Not a way to get official Robinhood tokens on other chains: you hold a Blink receipt", "Not a Chainlink or Robinhood partnership", "No protocol token, no airdrop, no promised yield"];
  return (
    <section className="border-b border-rule">
      <div className="mx-auto grid max-w-[1440px] px-6 lg:grid-cols-2 lg:px-20">
        <div className="border-rule py-20 lg:border-r lg:pr-14">
          <h3 className="font-serif text-3xl text-cream-hi">What Blink is</h3>
          <ul className="mt-6 space-y-4">{is.map((x) => <li key={x} className="border-t border-rule pt-4 text-cream hover:text-cream-hi">{x}</li>)}</ul>
        </div>
        <div className="py-20 lg:pl-14">
          <h3 className="font-serif text-3xl text-copper">What Blink is not</h3>
          <ul className="mt-6 space-y-4">{not.map((x) => <li key={x} className="border-t border-rule pt-4 text-sage hover:text-copper hover:line-through decoration-copper/60">{x}</li>)}</ul>
        </div>
      </div>
    </section>
  );
}

function RoadmapTeaser() {
  return (
    <section id="roadmap" className="scroll-mt-16 border-b border-rule">
      <div className="mx-auto max-w-[1440px] px-6 py-24 lg:px-20">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 className="font-serif text-4xl font-medium tracking-tight text-cream-hi sm:text-5xl">Where the route <span className="italic text-copper">goes next</span></h2>
          <a href="/roadmap" className="inline-flex items-center gap-2 border-b border-copper pb-1 text-sm text-cream-hi hover:text-copper">Full roadmap &rarr;</a>
        </div>
        <div className="mt-14"><Roadmap counts={ROADMAP_COUNTS} compact /></div>
      </div>
    </section>
  );
}

const FAQ = [
  ["Is my stock token moved to another chain?", "No. The official token stays locked on Robinhood Chain. What you receive elsewhere is a Blink receipt (bTICKER), deposited into a Blink vault (bvTICKER)."],
  ["Is bTSLA the same as TSLA?", "No. It is a receipt redeemable through Blink for the locked token. It is not issued by Robinhood and is not presented as an official Robinhood token."],
  ["Where does the USDC come from?", "From BlinkCreditMarket, isolated per-ticker markets run by Blink. The credit markets are deployed; borrowing opens later. Chains without native USDC can be vault-only."],
  ["Can I get my stock token back?", "Yes. Withdraw from the vault, burn the receipt, and the locked token is released back to you on Robinhood Chain."],
  ["Is there a Blink token?", "No. There is no protocol token and no airdrop."],
];

function Faq() {
  return (
    <section className="border-b border-rule">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-6 py-24 lg:grid-cols-[0.8fr_1.2fr] lg:px-20">
        <h2 className="font-serif text-4xl font-medium tracking-tight text-cream-hi sm:text-5xl">Questions</h2>
        <div>
          {FAQ.map(([q, a]) => (
            <details key={q} className="group border-t border-rule py-5 last:border-b">
              <summary className="flex cursor-pointer list-none items-center justify-between text-lg text-cream-hi">
                {q}<span className="ml-6 text-copper group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 max-w-2xl leading-relaxed text-sage">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <SiteNav />
      <main className="overflow-x-clip">
        <Hero />
        <ActivityStrip />
        <Stations />
        <Section><Network /></Section>
        <Section><Coins /></Section>
        <Section><Reserves /></Section>
        <Section><Contracts /></Section>
        <Section><Safety /></Section>
        <Section><IsNot /></Section>
        <Section><RoadmapTeaser /></Section>
        <Section><Faq /></Section>
      </main>
      <SiteFooter />
    </>
  );
}
