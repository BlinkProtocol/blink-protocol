"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { actions, useBlink } from "@/lib/store";

const TABS = [
  { l: "Deposit", h: "/app" },
  { l: "Portfolio", h: "/app/portfolio" },
  { l: "Borrow", h: "/app/borrow" },
  { l: "Reserves", h: "/app/reserves" },
  { l: "Docs", h: "/docs" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { wallet } = useBlink();
  return (
    <div className="min-h-screen overflow-x-clip">
      <header className="sticky top-0 z-50 border-b border-rule bg-forest/90 backdrop-blur">
        <div className="flex h-16 items-stretch justify-between pl-6 lg:pl-10">
          <Link href="/" className="flex items-center gap-2.5 text-cream" aria-label="Blink home">
            <svg width="20" height="20" viewBox="0 0 22 22" aria-hidden><path d="M11 1 L21 11 L11 21 L1 11 Z" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="M11 6 L16 11 L11 16 L6 11 Z" fill="var(--copper)" /></svg>
            <span className="text-[14px] font-medium tracking-[0.2em]">BLINK</span>
            <span className="ml-2 rounded-full border border-copper/50 px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-copper">Testnet preview</span>
          </Link>
          <nav className="flex items-stretch">
            <div className="hidden md:flex">
              {TABS.map((t) => {
                const on = t.h === "/app" ? path === "/app" : path.startsWith(t.h);
                return (
                  <Link key={t.h} href={t.h} className={`flex items-center border-l border-rule px-5 text-sm font-medium transition-colors ${on ? "bg-forest-2 text-copper" : "text-cream-hi hover:bg-forest-2"}`}>{t.l}</Link>
                );
              })}
            </div>
            <button onClick={wallet ? actions.disconnect : actions.connect} className="flex items-center gap-2 border-l border-rule bg-cream px-6 text-sm font-medium text-forest transition-colors hover:bg-copper">
              {wallet ? <><span className="h-2 w-2 rounded-full bg-[#4f9a6b]" />{wallet}</> : "Connect wallet"}
            </button>
          </nav>
        </div>
        <div className="flex overflow-x-auto border-t border-rule md:hidden">
          {TABS.map((t) => (
            <Link key={t.h} href={t.h} className={`shrink-0 px-4 py-2.5 text-sm ${path === t.h ? "text-copper" : "text-cream"}`}>{t.l}</Link>
          ))}
        </div>
      </header>
      <main className="mx-auto max-w-[1280px] px-6 py-12 lg:px-10 lg:py-16">{children}</main>
      <footer className="border-t border-rule px-6 py-6 font-mono text-[11px] uppercase tracking-widest text-moss lg:px-10">
        All figures are Example values · Testnet preview, no real assets · Not a bridge · Not an official Robinhood token
      </footer>
    </div>
  );
}

export function PageHead({ k, title, sub }: { k: string; title: string; sub?: string }) {
  return (
    <div className="mb-10 border-b border-rule pb-8">
      <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-copper">{k}</div>
      <h1 className="mt-3 font-serif text-[44px] font-medium leading-[1.05] tracking-[-0.02em] text-cream-hi sm:text-[56px]">{title}</h1>
      {sub && <p className="mt-4 max-w-2xl text-lg leading-relaxed text-sage">{sub}</p>}
    </div>
  );
}

export function NeedWallet() {
  return (
    <div className="border border-rule p-10 text-center">
      <p className="font-serif text-2xl text-cream-hi">Connect a wallet to continue.</p>
      <p className="mt-2 text-sage">This is a testnet preview. Nothing here touches real assets.</p>
      <button onClick={actions.connect} className="mt-6 bg-cream px-6 py-3 text-sm font-medium text-forest hover:bg-copper">Connect wallet</button>
    </div>
  );
}
