import { Ribbon } from "@/components/ribbon";
import { Waves } from "@/components/waves";
import { Blocks, Cursor, Magnetic, Parallax, Scramble, Section, Tilt, Words } from "@/components/fx";
import { Lab } from "@/components/lab";
import { ChainGrid } from "@/components/chain-grid";
import { ReservesTableLive } from "@/components/reserves-table";
import { CrossingDemo } from "@/components/crossing-demo";
import { POS } from "@/lib/assets.data";
import { isOpen } from "@/lib/assets.data";
import { IS_MAIN, NET } from "@/lib/net";
import { LIVE } from "@/lib/dests";

// Tickers with a two-way end-to-end pass on at least one chain (registry-driven, never hand-typed).
const liveList = LIVE.map((d) => d.name).join(LIVE.length > 2 ? ", " : " and ").replace(/, ([^,]*)$/, " and $1") + (LIVE.length > 1 ? " are" : " is");
const TICKERS_LIVE = new Set(LIVE.flatMap((d) => Object.entries(POS[d.key] ?? {}).filter(([t, p]) => isOpen(p, t)).map(([t]) => t))).size;
import { JourneyChart } from "@/components/journey";
import { Story } from "@/components/story";
import { ContractsList } from "@/components/contracts-list";
import { X_URL, XHeaderLink, XIcon } from "@/components/x-link";

const NAV = [
  { l: "How it works", h: "#how" },
  { l: "Chains", h: "#chains" },
  { l: "Borrow", h: "#borrow" },
  { l: "Reserves", h: "#reserves" },
  { l: "Docs", h: "/docs" },
];

function Logo() {
  return (
    <a href="#" className="flex items-center gap-2.5 text-cream" aria-label="Blink Protocol home">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/blink-mark.png" alt="" width={26} height={24} className="h-6 w-auto" />
      <span className="text-[15px] font-medium tracking-[0.2em]">BLINK</span>
    </a>
  );
}

function Nav() {
  return (
    <header className="sticky top-0 z-50 border-b border-rule bg-forest/90 backdrop-blur">
      <div className="flex h-16 items-stretch justify-between pl-6 lg:pl-[max(5rem,calc((100vw-1440px)/2+5rem))]">
        <div className="flex items-center"><Logo /></div>
        <nav className="hidden items-stretch md:flex">
          {NAV.map((n) => (
            <a key={n.l} href={n.h} className="flex items-center border-l border-rule px-6 text-sm font-medium text-cream-hi transition-colors hover:bg-forest-2">
              {n.l}
            </a>
          ))}
          <XHeaderLink />
          <a href="/app" className="flex items-center border-l border-rule bg-cream px-7 text-sm font-medium text-forest transition-colors hover:bg-copper">
            Launch app
          </a>
        </nav>
        <div className="flex items-stretch md:hidden">
          <XHeaderLink />
          <a href="/app" className="flex items-center bg-cream px-5 text-sm font-medium text-forest">Launch</a>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-rule">
      <Waves />
      <div className="relative mx-auto grid max-w-[1440px] gap-10 px-6 pb-16 pt-14 lg:grid-cols-[1fr_1.15fr] lg:px-20 lg:pb-24 lg:pt-16">
        <div className="max-w-xl">
          <h1 className="font-serif text-[52px] font-medium leading-[1.02] tracking-[-0.02em] text-cream-hi sm:text-[72px]">
            <Words text="Blink lets a stock token" accent="go to work on any chain" delay={0.2} />
          </h1>
          <p className="mt-8 max-w-md text-lg leading-relaxed text-cream">
            Sign once. Blink locks your official Robinhood Chain stock token, puts a clearly labelled receipt into a vault on the chain you choose, and lets you borrow USDC against it.
          </p>
          <div className="mt-9 flex flex-wrap gap-x-8 gap-y-3 text-[15px] font-medium text-cream-hi">
            <Magnetic><a href={IS_MAIN ? "/app" : "#borrow"} className="link-u">{IS_MAIN ? "Open the app ↗" : "Try it on testnet ↓"}</a></Magnetic>
            <Magnetic><a href="#how" className="link-u decoration-sage/60">See how one click works ↗</a></Magnetic>
          </div>
          <dl className="mt-14 grid max-w-md grid-cols-3 border-t border-rule pt-5 text-sm">
            <div><dt className="text-moss">Chains on the rail</dt><dd className="mt-1 font-serif text-3xl text-cream-hi"><Scramble text="11" duration={1200} /></dd></div>
            <div><dt className="text-moss">Tickers live</dt><dd className="mt-1 font-serif text-3xl text-cream-hi"><Scramble text={String(TICKERS_LIVE)} duration={1200} /></dd></div>
            <div><dt className="text-moss">Signatures</dt><dd className="mt-1 font-serif text-3xl text-copper"><Scramble text="1" duration={1600} /></dd></div>
          </dl>
        </div>
        <div className="relative -mr-6 min-h-[420px] overflow-hidden lg:-mr-20 lg:min-h-[600px]">
          <Parallax speed={0.3} className="h-full"><Ribbon /></Parallax>
        </div>
      </div>
    </section>
  );
}

function Crossing() {
  return (
    <section id="crossing" className="scroll-mt-16 border-b border-rule">
      <div className="mx-auto max-w-[1440px] px-6 py-24 lg:px-20">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 className="font-serif text-4xl font-medium tracking-tight text-cream-hi sm:text-5xl"><Words text="One crossing," accent="drawn out" /></h2>
          <p className="max-w-sm text-sage">The stock token stays locked on Robinhood Chain. What lands on the other side is a receipt, and it can always walk back home.</p>
        </div>
        <div className="mt-12"><CrossingDemo /></div>
      </div>
    </section>
  );
}

function Journey() {
  return (
    <section className="border-b border-rule">
      <div className="mx-auto max-w-[1440px] px-6 py-24 lg:px-20">
        <h2 className="font-serif text-4xl font-medium tracking-tight text-cream-hi sm:text-5xl"><Words text="From holding to working" /></h2>
        <p className="mt-4 max-w-xl text-cream">
          Tokenized stocks on Robinhood Chain are real and official — but today they mostly sit still. Blink takes them five steps further, and you only sign the first one.
        </p>
        <JourneyChart />
      </div>
    </section>
  );
}

function Product() {
  return (
    <section id="borrow" className="scroll-mt-16 border-b border-rule">
      <div className="mx-auto grid max-w-[1440px] gap-14 px-6 py-24 lg:grid-cols-2 lg:px-20">
        <div className="lg:col-span-2">
          <h2 className="font-serif text-4xl font-medium leading-tight tracking-tight text-cream-hi sm:text-5xl">
            <Words text="One click in." accent="A credit line out." />
          </h2>
          <p className="mt-5 max-w-md leading-relaxed text-cream">
            The whole trip — lock, carry, mint, deposit — is one signature and one tracker. When it finishes, your vault position can back a USDC loan in that ticker’s own isolated market.
          </p>
          </div>
        <Lab />
      </div>
    </section>
  );
}

function Chains() {
  return (
    <section id="chains" className="scroll-mt-16 border-b border-rule">
      <div className="mx-auto max-w-[1440px] px-6 py-24 lg:px-20">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 className="font-serif text-4xl font-medium tracking-tight text-cream-hi sm:text-5xl"><Words text="11 chains on the rail" /></h2>
          <p className="max-w-sm text-sage">Ten EVM chains in the first wave. {liveList} live on {NET}. Solana follows in wave two.</p>
        </div>
        <ChainGrid />
      </div>
    </section>
  );
}

function Reserves() {
  return (
    <section id="reserves" className="scroll-mt-16 border-b border-rule">
      <div className="mx-auto grid max-w-[1440px] gap-14 px-6 py-24 lg:grid-cols-2 lg:px-20">
        <div>
          <h2 className="font-serif text-4xl font-medium tracking-tight text-cream-hi sm:text-5xl"><Words text="Count it yourself" /></h2>
          <p className="mt-5 max-w-md leading-relaxed text-cream">
            Every receipt is backed by a token in the lockbox. The reserves page shows both sides per ticker, so anyone can check the rail is whole.
          </p>
          <p className="mt-10 font-serif text-3xl text-cream-hi sm:text-4xl">
            {/* invariant */}locked <span className="text-copper">≥</span> outstanding + in-flight
          </p>
        </div>
        <ReservesTableLive preview={6} />
      </div>
    </section>
  );
}

function IsNot() {
  const is = ["A one-click vault rail for official stock tokens", "A way to borrow USDC against them, ticker by ticker", "Receipts that say exactly what they are"];
  const not = ["Not a bridge product", "Not an official Robinhood token on other chains", "Not a Chainlink or Robinhood partnership", "No protocol token, no airdrop, no promised yield"];
  return (
    <section className="border-b border-rule">
      <div className="mx-auto grid max-w-[1440px] px-6 lg:grid-cols-2 lg:px-20">
        <div className="border-rule py-20 lg:border-r lg:pr-14">
          <h3 className="font-serif text-3xl text-cream-hi">What Blink is</h3>
          <ul className="mt-6 space-y-4">{is.map((x) => <li key={x} className="border-t border-rule pt-4 text-cream transition-all duration-300 hover:translate-x-3 hover:text-cream-hi">{x}</li>)}</ul>
        </div>
        <div className="py-20 lg:pl-14">
          <h3 className="font-serif text-3xl text-copper">What Blink is not</h3>
          <ul className="mt-6 space-y-4">{not.map((x) => <li key={x} className="border-t border-rule pt-4 text-sage transition-all duration-300 hover:translate-x-3 hover:text-copper hover:line-through decoration-copper/60">{x}</li>)}</ul>
        </div>
      </div>
    </section>
  );
}

function Launch() {
  const cells = [
    IS_MAIN
      ? { t: "Open the app", d: "Deposit an official stock token and watch the tracker run end to end.", a: "Open app ↗" }
      : { t: "Open the testnet app", d: "Deposit test stock tokens and watch the tracker run end to end.", a: "Open app ↗" },
    { t: "Read the docs", d: "Contracts, receipt naming, risk parameters and the reserve invariant.", a: "Read docs ↗" },
    { t: "Watch the reserves", d: "Locked versus outstanding, per ticker, per chain.", a: "View reserves ↗" },
    IS_MAIN
      ? { t: "Safety first", d: "Conservative per-ticker caps, pause on every contract, and repay is never blocked. Start small.", a: "Safety notes ↗" }
      : { t: "Before mainnet", d: "Mainnet opens only after independent audits and legal review are complete.", a: "Safety notes ↗" },
  ];
  return (
    <section id="launch" className="scroll-mt-16 border-b border-rule">
      <span id="docs" />
      <div className="mx-auto max-w-[1440px] px-6 py-24 lg:px-20">
        <h2 className="font-serif text-4xl font-medium tracking-tight text-cream-hi sm:text-5xl"><Words text="Start with one blink" /></h2>
        <p className="mt-4 max-w-xl text-cream">{IS_MAIN ? "Blink is live on mainnet with conservative caps. Start with a small amount and watch it land." : "Blink is on testnet. Try the full one-click flow with test assets before anything touches mainnet."}</p>
        <Blocks className="mt-12 grid gap-x-14 sm:grid-cols-2">
          {cells.map((c) => (
            <Tilt key={c.t} max={5}><div className="h-full border-t border-rule px-4 py-7 transition-colors hover:bg-forest-2">
              <h3 className="text-lg font-medium text-cream-hi">{c.t}</h3>
              <p className="mt-2 text-sage">{c.d}</p>
              <a href="#" className="link-u mt-4 inline-block text-sm font-medium text-cream-hi">{c.a}</a>
            </div></Tilt>
          ))}
        </Blocks>
      </div>
    </section>
  );
}

const FAQ = [
  ["Is my stock token moved to another chain?", "No. The official token stays locked on Robinhood Chain. What you receive elsewhere is a Blink receipt (bTICKER), deposited into a Blink vault (bvTICKER)."],
  ["Is bTSLA the same as TSLA?", "No. It is a receipt redeemable through Blink for the locked token. It is not issued by Robinhood and is not presented as an official Robinhood token."],
  ["Where does the USDC come from?", "From BlinkCreditMarket — isolated, per-ticker markets run by Blink. Chains without native USDC can be vault-only."],
  ["Can I get my stock token back?", "Yes. Withdraw from the vault, burn the receipt, and the locked token is released back to you on Robinhood Chain."],
  ["Is there a Blink token?", "No. There is no protocol token and no airdrop."],
];

function Faq() {
  return (
    <section className="border-b border-rule">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-6 py-24 lg:grid-cols-[0.8fr_1.2fr] lg:px-20">
        <h2 className="font-serif text-4xl font-medium tracking-tight text-cream-hi sm:text-5xl"><Words text="Questions" /></h2>
        <div>
          {FAQ.map(([q, a]) => (
            <details key={q} className="group border-t border-rule py-5 last:border-b">
              <summary className="flex cursor-pointer list-none items-center justify-between text-lg text-cream-hi">
                {q}<span className="ml-6 text-copper transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 max-w-2xl leading-relaxed text-sage">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function Contracts() {
  return (
    <section id="contracts" className="scroll-mt-16 border-b border-rule">
      <div className="mx-auto max-w-[1440px] px-6 py-24 lg:px-20">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 className="font-serif text-4xl font-medium tracking-tight text-cream-hi sm:text-5xl"><Words text="Contracts" /></h2>
          <p className="max-w-sm text-sage">Two on Robinhood Chain, five on each destination chain. Receipt, vault and credit market repeat for every ticker. Mainnet waits for audits and legal review.</p>
        </div>
        <ContractsList />
        <a href="/proof" className="mt-8 inline-flex items-center gap-2 border-b border-copper pb-1 text-sm text-cream-hi hover:text-copper">Full deployment proof →</a>
      </div>
    </section>
  );
}

function Footer() {
  const cols = [
    { h: "Product", l: ["Launch app", "Portfolio", "Borrow", "Reserves"] },
    { h: "Protocol", l: ["Docs", "Contracts", "Deployment proof", "Risk parameters", "Audits"] },
    { h: "Community", l: ["X", "GitHub", "Discord"] },
    { h: "Legal", l: ["Terms", "Privacy", "Risk disclosure"] },
  ];
  return (
    <footer className="relative overflow-hidden">
      <svg className="pointer-events-none absolute -right-20 bottom-0 h-[420px] w-[620px] opacity-40" viewBox="0 0 620 420" aria-hidden>
        {Array.from({ length: 34 }).map((_, i) => (
          <path key={i} d={`M0 ${420 - i * 6} C 160 ${380 - i * 9}, 300 ${440 - i * 13}, 620 ${300 - i * 8}`} fill="none" stroke={i % 8 === 3 ? "#de9e76" : "#34483c"} />
        ))}
      </svg>
      <div className="relative mx-auto max-w-[1440px] px-6 py-16 lg:px-20">
        <div className="flex items-center justify-between gap-6">
          <Logo />
          <a href={X_URL} target="_blank" rel="noreferrer" aria-label="Blink on X" className="flex items-center gap-2 text-sm text-cream transition-colors hover:text-copper">
            <XIcon /> @blinkprotocoll
          </a>
        </div>
        <div className="mt-12 grid grid-cols-2 gap-10 sm:grid-cols-4 lg:max-w-3xl">
          {cols.map((c) => (
            <div key={c.h}>
              <div className="text-xs text-moss">{c.h}</div>
              <ul className="mt-4 space-y-2.5 text-sm text-cream">{c.l.map((x) => (
                <li key={x}>
                  {x === "X" ? (
                    <a href={X_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-copper"><XIcon className="h-3.5 w-3.5" /> X ↗</a>
                  ) : (
                    <a href={x === "Contracts" ? "#contracts" : x === "Deployment proof" ? "/proof" : x === "Docs" ? "/docs" : "#"} className="hover:text-copper">{x}</a>
                  )}
                </li>
              ))}</ul>
            </div>
          ))}
        </div>
        <p className="mt-16 max-w-3xl text-xs leading-relaxed text-moss">
          Blink Protocol is the one-click equity vault rail for official tokenized stocks on Robinhood Chain. It is not a bridge product, not an official Robinhood token on other chains, and not a Chainlink or Robinhood partnership. bTICKER and bvTICKER are Blink receipts, not shares. Figures marked “Example” are illustrative. {IS_MAIN ? "Smart contracts carry risk; use at your own risk." : "Testnet only."} Nothing here is an offer or investment advice.
        </p>
        <div className="mt-8 border-t border-rule pt-6 text-xs text-moss">© 2026 Blink Protocol</div>
      </div>
    </footer>
  );
}

export default function Home() {
  return (
    <>
      <Cursor />
      <Nav />
      <main className="overflow-x-clip">
        <Section><Hero /></Section>
        <Section><Crossing /></Section>
        <Section><Journey /></Section>
        <Story />
        <Section><Product /></Section>
        <Section><Chains /></Section>
        <Section><Reserves /></Section>
        <Section><IsNot /></Section>
        <Section><Launch /></Section>
        <Section><Faq /></Section>
        <Section><Contracts /></Section>
      </main>
      <Section><Footer /></Section>
    </>
  );
}
