// Landing-style header and footer, shared by the landing (/) and the branding pages (/roadmap).
import Link from "next/link";
import { X_URL, XHeaderLink, XIcon } from "@/components/x-link";
import { IS_MAIN } from "@/lib/net";

const NAV = [
  { l: "How it works", h: "/#how" },
  { l: "Chains", h: "/#chains" },
  { l: "Reserves", h: "/#reserves" },
  { l: "Roadmap", h: "/roadmap" },
  { l: "Docs", h: "/docs" },
];

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5 text-cream" aria-label="Blink Protocol home">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/blink-mark.png" alt="" width={26} height={24} className="h-6 w-auto" />
      <span className="text-[15px] font-medium tracking-[0.2em]">BLINK</span>
    </Link>
  );
}

export function SiteNav({ current }: { current?: string }) {
  return (
    <header className="sticky top-0 z-50 border-b border-rule bg-forest">
      <div className="flex h-16 items-stretch justify-between pl-6 lg:pl-[max(5rem,calc((100vw-1440px)/2+5rem))]">
        <div className="flex items-center"><Logo /></div>
        <nav className="hidden items-stretch md:flex" aria-label="Main">
          {NAV.map((n) => (
            <a
              key={n.l}
              href={n.h}
              aria-current={current === n.h ? "page" : undefined}
              className={`flex items-center border-l border-rule px-6 text-sm font-medium hover:bg-forest-2 ${current === n.h ? "bg-forest-2 text-copper" : "text-cream-hi"}`}
            >
              {n.l}
            </a>
          ))}
          <XHeaderLink />
          <a href="/app" className="flex items-center border-l border-rule bg-cream px-7 text-sm font-medium text-forest hover:bg-copper">
            Launch app
          </a>
        </nav>
        <div className="flex items-stretch md:hidden">
          <XHeaderLink />
          <a href="/app" className="flex items-center bg-cream px-5 text-sm font-medium text-forest">Launch app</a>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const links: [string, string][] = [["Launch app", "/app"], ["How it works", "/#how"], ["Reserves", "/#reserves"], ["Roadmap", "/roadmap"], ["Docs", "/docs"], ["Contracts", "/#contracts"], ["Deployment proof", "/proof"]];
  return (
    <footer className="relative overflow-hidden">
      <svg className="pointer-events-none absolute -right-20 bottom-0 h-[420px] w-[620px] max-w-full opacity-40" viewBox="0 0 620 420" aria-hidden>
        {Array.from({ length: 34 }).map((_, i) => (
          <path key={i} d={`M0 ${420 - i * 6} C 160 ${380 - i * 9}, 300 ${440 - i * 13}, 620 ${300 - i * 8}`} fill="none" stroke={i % 8 === 3 ? "#de9e76" : "#34483c"} />
        ))}
      </svg>
      <div className="relative mx-auto max-w-[1440px] px-6 py-16 lg:px-20">
        <div className="flex items-center justify-between gap-6">
          <Logo />
          <a href={X_URL} target="_blank" rel="noreferrer" aria-label="Blink on X" className="flex items-center gap-2 text-sm text-cream hover:text-copper">
            <XIcon /> @blinkprotocoll
          </a>
        </div>
        <ul className="mt-12 flex flex-wrap gap-x-8 gap-y-3 text-sm text-cream">
          {links.map(([l, h]) => <li key={l}><a href={h} className="hover:text-copper">{l}</a></li>)}
          <li><a href={X_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-copper"><XIcon className="h-3.5 w-3.5" /> X</a></li>
        </ul>
        <p className="mt-16 max-w-3xl text-xs leading-relaxed text-moss">
          Blink Protocol is a bridge into multichain vaults for official tokenized stocks on Robinhood Chain: the stock token is locked on Robinhood Chain and bTICKER and bvTICKER are Blink receipts, redeemable 1:1, not shares and not Robinhood tokens. Cross-chain messages use Chainlink CCIP as technology; Blink is not a Chainlink or Robinhood partnership. Figures marked &ldquo;Example&rdquo; are illustrative. {IS_MAIN ? "Smart contracts carry risk; use at your own risk." : "Testnet only."} Nothing here is an offer or investment advice.
        </p>
        <div className="mt-8 border-t border-rule pt-6 text-xs text-moss">&copy; 2026 Blink Protocol</div>
      </div>
    </footer>
  );
}
